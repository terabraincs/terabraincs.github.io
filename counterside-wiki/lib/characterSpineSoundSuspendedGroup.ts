import { CharacterSpineSoundCompressor } from "./characterSpineSoundCompressor.ts";
import type { NativeSoundCompressorParameters } from "./characterSpineSoundCompressor.ts";
import { CharacterSpineSoundSuspension } from "./characterSpineSoundSuspension.ts";
import { CharacterSpineSoundMixerClock } from "./characterSpineSoundMixerClock.ts";
import type { NativeSoundMixerUpdate } from "./characterSpineSoundMixerClock.ts";
export type { NativeSoundMixerUpdate } from "./characterSpineSoundMixerClock.ts";

/** A prepared leaf group feeding the root directly. Root suspension must be shared
 * across all branches when the full mixer graph is connected. Controls carry source
 * starts and mixer update ticks, never precomputed suspension decisions. */
export class CharacterSpineSoundSuspendedGroup {
  readonly suspension: CharacterSpineSoundSuspension;
  readonly compressor: CharacterSpineSoundCompressor;
  private readonly frame = new Float32Array(2);
  private readonly enabled = new Float32Array(1);
  private readonly clock: CharacterSpineSoundMixerClock;
  private readonly gain: number;
  constructor(rate: number, parameters: NativeSoundCompressorParameters, gain: number, firstFrame = 0) {
    if (!Number.isSafeInteger(firstFrame) || firstFrame < 0 || !Number.isFinite(Math.fround(gain))) throw new Error("Invalid native mixer origin or gain");
    this.clock = new CharacterSpineSoundMixerClock(firstFrame);
    this.suspension = new CharacterSpineSoundSuspension(rate);
    this.compressor = new CharacterSpineSoundCompressor(rate, parameters);
    this.gain = Math.fround(gain);
  }
  schedule(updates: readonly NativeSoundMixerUpdate[]): void {
    this.clock.schedule(updates);
  }
  process(input: Float32Array, output: Float32Array, firstFrame: number): void {
    if (input.length % 2 || output.length !== input.length) throw new Error("Invalid suspended group stereo buffers");
    const frames = input.length / 2;
    this.clock.begin(firstFrame);
    for (let i = 0; i < frames; i++) {
      this.clock.apply(firstFrame + i, this.suspension);
      this.frame[0] = input[i * 2]; this.frame[1] = input[i * 2 + 1];
      this.enabled[0] = this.suspension.isActive ? 1 : 0;
      this.compressor.process(this.frame, 2, this.frame, this.enabled);
      this.frame[0] = Math.fround(this.frame[0] * this.gain); this.frame[1] = Math.fround(this.frame[1] * this.gain);
      this.suspension.process(this.frame, 2);
      output[i * 2] = this.frame[0]; output[i * 2 + 1] = this.frame[1];
    }
    this.clock.end(frames);
  }
}
