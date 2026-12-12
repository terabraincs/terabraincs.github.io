import { CharacterSpineSoundCompressor } from "./characterSpineSoundCompressor.ts";
import { nativeSoundGroupGain, nativeSoundSteadyGroupMultiplier } from "./characterSpineSoundGroupGain.ts";
import { CharacterSpineSoundSuspension } from "./characterSpineSoundSuspension.ts";
import { CharacterSpineSoundMixerClock } from "./characterSpineSoundMixerClock.ts";
import type { NativeSoundMixerUpdate } from "./characterSpineSoundMixerClock.ts";

export const nativeSoundMixerLeafNames = ["InBgm", "InSoundNormal", "InSoundVoice", "OutBgm", "OutSoundNormal", "OutSoundVoice"] as const;
export const nativeSoundMixerGroupNames = ["Master", "InGame", "InBgm", "InSound", "InSoundNormal", "InSoundVoice", "OutGame", "OutBgm", "OutSound", "OutSoundNormal", "OutSoundVoice"] as const;
export type NativeSoundMixerLeafName = typeof nativeSoundMixerLeafNames[number];
export type NativeSoundMixerGroupName = typeof nativeSoundMixerGroupNames[number];
export interface NativeSoundGraphSourceRoute { input: number; group: number }
export interface NativeSoundGraphUpdate extends NativeSoundMixerUpdate {
  /** The complete ordered connection list after this update; omitted keeps it unchanged. */
  sourceRoutes?: readonly NativeSoundGraphSourceRoute[];
}
export function validateNativeSoundGraphRoutes(inputCount: number, routes: readonly NativeSoundGraphSourceRoute[]): void {
  if (!Number.isSafeInteger(inputCount) || inputCount < 0) throw new Error("Invalid native mixer input capacity");
  const used = new Set<number>();
  for (const route of routes) {
    if (!Number.isInteger(route.input) || route.input < 0 || route.input >= inputCount ||
      !Number.isInteger(route.group) || route.group < 0 || route.group >= 6 || used.has(route.input)) throw new Error("Invalid native mixer source connection");
    used.add(route.input);
  }
}
const leafIndices = [2, 4, 5, 7, 9, 10] as const;
// Original ordered first-connection lists, read using FMOD 16CDD40/16CDD90.
const sums = [{ group: 3, children: [4, 5] }, { group: 1, children: [2, 3] },
  { group: 8, children: [9, 10] }, { group: 6, children: [7, 8] }, { group: 0, children: [1, 6] }] as const;
const f = Math.fround;

/** Original eleven-group/six-compressor graph, with one shared root suspension.
 * Inputs are prepared stereo sources, added in explicit native connection order. Direct parent-group
 * source routing and dynamic group gain ramps need their separate native paths. */
export class CharacterSpineSoundGraph {
  readonly suspension: CharacterSpineSoundSuspension;
  readonly compressors: readonly CharacterSpineSoundCompressor[];
  readonly gains: readonly number[];
  private readonly clock: CharacterSpineSoundMixerClock<NativeSoundGraphUpdate>;
  private inputCount: number;
  private routes: readonly NativeSoundGraphSourceRoute[];
  private readonly applyRouting = (update: NativeSoundGraphUpdate): void => { if (update.sourceRoutes) this.routes = update.sourceRoutes; };
  private readonly frames = nativeSoundMixerGroupNames.map(() => new Float32Array(2));
  private readonly enabled = new Float32Array(1);
  constructor(rate: number, volumes: Partial<Record<NativeSoundMixerGroupName, number>> = {}, firstFrame = 0,
    inputCount = 6, sourceRoutes: readonly NativeSoundGraphSourceRoute[] = nativeSoundMixerLeafNames.map((_, input) => ({ input, group: input }))) {
    validateNativeSoundGraphRoutes(inputCount, sourceRoutes);
    this.inputCount = inputCount; this.routes = sourceRoutes.map(route => ({ ...route }));
    this.suspension = new CharacterSpineSoundSuspension(rate);
    this.clock = new CharacterSpineSoundMixerClock<NativeSoundGraphUpdate>(firstFrame);
    this.compressors = nativeSoundMixerLeafNames.map(name => new CharacterSpineSoundCompressor(rate, {
      thresholdDb: name === "InSoundNormal" ? -10 : -.1, attackMs: 25, releaseMs: 50, makeupDb: 0,
    }));
    this.gains = nativeSoundMixerGroupNames.map(name => nativeSoundSteadyGroupMultiplier(nativeSoundGroupGain(
      volumes[name] ?? (name === "InSound" ? -.0024418719112873077 : 0))));
  }
  schedule(updates: readonly NativeSoundGraphUpdate[]): void {
    for (const update of updates) if (update.sourceRoutes) validateNativeSoundGraphRoutes(this.inputCount, update.sourceRoutes);
    this.clock.schedule(updates.map(update => ({ ...update, sourceRoutes: update.sourceRoutes?.map(route => ({ ...route })) })));
  }
  /** Synchronous backend uses the current native connection list at its explicit
   * main/DSP boundary; worklet callers can continue to schedule frame updates. */
  setSourceRoutes(routes: readonly NativeSoundGraphSourceRoute[]): void {
    validateNativeSoundGraphRoutes(this.inputCount, routes);
    this.routes = routes.map(route => ({ ...route }));
  }
  /** Source allocations supply capacity; do not impose the manager's 30-live
   * update cap on allocations or on a burst before that update occurs. */
  growInputCount(inputCount: number): void {
    validateNativeSoundGraphRoutes(inputCount, this.routes);
    if (inputCount < this.inputCount) throw new Error("Cannot shrink native mixer input identities");
    this.inputCount = inputCount;
  }
  process(inputs: readonly Float32Array[], output: Float32Array, firstFrame: number): void {
    if (inputs.length !== this.inputCount || output.length % 2 || inputs.some(input => input.length !== output.length))
      throw new Error("Invalid original mixer leaf buffers");
    this.clock.begin(firstFrame);
    for (let i = 0; i < output.length; i += 2) {
      this.clock.apply(firstFrame + i / 2, this.suspension, this.applyRouting);
      this.enabled[0] = this.suspension.isActive ? 1 : 0;
      for (const index of leafIndices) this.frames[index].fill(0);
      for (const route of this.routes) {
        const frame = this.frames[leafIndices[route.group]], input = inputs[route.input];
        frame[0] = f(frame[0] + input[i]); frame[1] = f(frame[1] + input[i + 1]);
      }
      // All six original leaf compressors run while the root is active, even without a voice on that leaf.
      for (let leaf = 0; leaf < 6; leaf++) {
        const index = leafIndices[leaf], frame = this.frames[index];
        this.compressors[leaf].process(frame, 2, frame, this.enabled);
        frame[0] = f(frame[0] * this.gains[index]); frame[1] = f(frame[1] * this.gains[index]);
      }
      for (const sum of sums) {
        const frame = this.frames[sum.group], left = this.frames[sum.children[0]], right = this.frames[sum.children[1]];
        frame[0] = f(f(left[0] + right[0]) * this.gains[sum.group]); frame[1] = f(f(left[1] + right[1]) * this.gains[sum.group]);
      }
      const frame = this.frames[0];
      this.suspension.process(frame, 2); output[i] = frame[0]; output[i + 1] = frame[1];
    }
    this.clock.end(output.length / 2);
  }
}
