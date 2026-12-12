import { CharacterSpineSoundPcm } from "./characterSpineSoundPcm.ts";
import { CharacterSpineSoundSourceStream, type NativeSourceVolumeUpdate } from "./characterSpineSoundSourceStream.ts";

/** Original-rate mono PCM and source matrix, on an explicit output sample clock. */
export class CharacterSpineSoundPcmStream {
  readonly reader: CharacterSpineSoundPcm;
  readonly source: CharacterSpineSoundSourceStream;
  private readonly startFrame: number;
  private nextFrame: number;
  private input = new Float32Array(0);
  constructor(pcm: Float32Array, sourceRate: number, outputRate: number, loop: boolean,
    volume: number, startFrame: number, firstFrame = 0) {
    this.reader = new CharacterSpineSoundPcm(pcm, sourceRate, outputRate, loop);
    this.source = new CharacterSpineSoundSourceStream(1, volume, startFrame, firstFrame);
    this.startFrame = startFrame; this.nextFrame = firstFrame;
  }
  schedule(updates: readonly NativeSourceVolumeUpdate[]): void { this.source.schedule(updates); }
  process(output: Float32Array, firstFrame: number): void {
    if (output.length % 2 || firstFrame !== this.nextFrame)
      throw new Error("PCM playback requires contiguous stereo output frames");
    const frames = output.length / 2;
    if (this.input.length !== frames) this.input = new Float32Array(frames);
    const offset = Math.min(frames, Math.max(0, this.startFrame - firstFrame));
    this.input.fill(0, 0, offset);
    if (offset < frames) this.reader.process(this.input.subarray(offset));
    this.source.process(this.input, output, firstFrame);
    this.nextFrame += frames;
  }
}
