import { CharacterSpineSoundFrameQueue } from "./characterSpineSoundFrameQueue.ts";
import { CharacterSpineSoundPlayback, type NativeSoundPlaybackControl } from "./characterSpineSoundPlayback.ts";

export type NativeSoundPlaybackUpdate = { readonly frame: number } & (
  { readonly kind: "control"; readonly command: NativeSoundPlaybackControl }
  | { readonly kind: "main-update" }
  | { readonly kind: "volume"; readonly volume: number }
);
export type NativeSoundPlaybackState = CharacterSpineSoundPlayback["state"];
export interface NativeSoundPlaybackObservation {
  readonly frame: number;
  readonly update: NativeSoundPlaybackUpdate;
  readonly before: NativeSoundPlaybackState;
  readonly after: NativeSoundPlaybackState;
}
const controls = new Set<NativeSoundPlaybackControl>(["play", "stop", "pause", "unpause", "close", "open", "listener-pause", "listener-unpause"]);

/** Explicit game-thread control updates on an independent output sample clock.
 * Ordered same-frame commands and main updates are preserved, including frames
 * where the native capture renderer produced no DSP samples. */
export class CharacterSpineSoundPlaybackStream {
  readonly source: CharacterSpineSoundPlayback;
  private readonly clock: CharacterSpineSoundFrameQueue<NativeSoundPlaybackUpdate>;
  private readonly onUpdate?: (observation: NativeSoundPlaybackObservation) => void;
  constructor(pcm: Float32Array, sourceRate: number, outputRate: number, loop: boolean, volume: number,
    firstFrame = 0, onUpdate?: (observation: NativeSoundPlaybackObservation) => void) {
    this.source = new CharacterSpineSoundPlayback(pcm, sourceRate, outputRate, loop, volume);
    this.clock = new CharacterSpineSoundFrameQueue(firstFrame); this.onUpdate = onUpdate;
  }
  schedule(updates: readonly NativeSoundPlaybackUpdate[]): void {
    for (const update of updates) {
      if (update.kind === "control") { if (!controls.has(update.command)) throw new Error("Invalid original source control"); }
      else if (update.kind === "volume") { if (!Number.isFinite(Math.fround(update.volume))) throw new Error("Invalid original source volume"); }
      else if (update.kind !== "main-update") throw new Error("Invalid original source update");
    }
    this.clock.schedule(updates);
  }
  private apply = (update: NativeSoundPlaybackUpdate): void => {
    const before = this.onUpdate ? this.source.state : undefined;
    if (update.kind === "control") this.source.control(update.command);
    else if (update.kind === "volume") this.source.setVolume(update.volume);
    else this.source.mainUpdate();
    if (this.onUpdate && before) this.onUpdate({ frame: update.frame, update, before, after: this.source.state });
  };
  process(output: Float32Array, firstFrame: number): void {
    if (output.length % 2) throw new Error("Original source stream requires stereo output");
    this.clock.begin(firstFrame);
    const end = firstFrame + output.length / 2;
    this.clock.drain(firstFrame, this.apply);
    for (let cursor = firstFrame; cursor < end;) {
      const next = Math.min(end, this.clock.nextScheduledFrame ?? end);
      this.source.process(output.subarray((cursor - firstFrame) * 2, (next - firstFrame) * 2));
      cursor = next;
      if (cursor < end) this.clock.drain(cursor, this.apply);
    }
    this.clock.end(output.length / 2);
  }
}
