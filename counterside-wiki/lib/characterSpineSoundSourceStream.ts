import { CharacterSpineSoundSourceRamp } from "./characterSpineSoundSource.ts";
import { CharacterSpineSoundFrameQueue } from "./characterSpineSoundFrameQueue.ts";

export interface NativeSourceVolumeUpdate { frame: number; volume: number }
/** Sample transport around the verified source model; no game timing is inferred. */
export class CharacterSpineSoundSourceStream {
  readonly ramp: CharacterSpineSoundSourceRamp;
  private readonly clock: CharacterSpineSoundFrameQueue<NativeSourceVolumeUpdate>;
  private readonly channels: 1 | 2;
  private readonly startFrame: number;
  private started = false;
  private readonly inputFrame: Float32Array;
  private readonly outputFrame = new Float32Array(2);
  private readonly changeVolume = (update: NativeSourceVolumeUpdate): void => this.ramp.setVolume(update.volume);
  constructor(channels: 1 | 2, volume: number, startFrame: number, firstFrame = 0) {
    if (!Number.isSafeInteger(startFrame) || startFrame < firstFrame) throw new Error("Invalid or late native source start");
    this.channels = channels; this.startFrame = startFrame;
    this.ramp = new CharacterSpineSoundSourceRamp(channels, volume);
    this.clock = new CharacterSpineSoundFrameQueue(firstFrame);
    this.inputFrame = new Float32Array(channels);
  }
  schedule(updates: readonly NativeSourceVolumeUpdate[]): void {
    for (const update of updates) if (update.frame < this.startFrame || !Number.isFinite(Math.fround(update.volume)))
      throw new Error("Invalid native source volume update");
    this.clock.schedule(updates);
  }
  process(input: Float32Array, output: Float32Array, firstFrame: number): void {
    if (input.length % this.channels || output.length !== input.length / this.channels * 2)
      throw new Error("Invalid native source stream buffers");
    this.clock.begin(firstFrame);
    if (!this.started && firstFrame > this.startFrame) throw new Error("Native source missed its start frame");
    for (let i = 0; i < output.length / 2; i++) {
      const frame = firstFrame + i;
      this.clock.drain(frame, this.changeVolume);
      if (frame < this.startFrame) { output[i * 2] = 0; output[i * 2 + 1] = 0; continue; }
      this.started = true;
      this.inputFrame[0] = input[i * this.channels];
      if (this.channels === 2) this.inputFrame[1] = input[i * 2 + 1];
      this.ramp.process(this.inputFrame, this.outputFrame);
      output[i * 2] = this.outputFrame[0]; output[i * 2 + 1] = this.outputFrame[1];
    }
    this.clock.end(output.length / 2);
  }
}
