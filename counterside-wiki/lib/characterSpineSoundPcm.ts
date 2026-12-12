const f = Math.fround;

/** Compressed mono clip playback at pitch1, measured against the original player
 * with 99 clips / 93 source rates, output44100/48000 and loop seams at both rates.
 * This is a runtime-verified interpolation model, not a claim about native layout.
 * Input is original-rate decoded PCM; browser decoding/resampling is not involved. */
export class CharacterSpineSoundPcm {
  private readonly pcm: Float32Array;
  private readonly step: number;
  private readonly loop: boolean;
  private position = 0;
  constructor(pcm: Float32Array, sourceRate: number, outputRate: number, loop: boolean) {
    if (!(pcm instanceof Float32Array) || !pcm.length || pcm.some(value => !Number.isFinite(value)))
      throw new Error("Invalid original mono PCM");
    if (!Number.isSafeInteger(sourceRate) || sourceRate < 3642 || sourceRate > 48000 ||
        (outputRate !== 44100 && outputRate !== 48000) || typeof loop !== "boolean")
      throw new Error("Unverified original PCM playback format");
    this.pcm = pcm.slice(); this.step = f(sourceRate / outputRate); this.loop = loop;
  }
  /** PCM exhaustion only; NKCSoundManager's observed isPlaying is a separate clock. */
  get ended(): boolean { return !this.loop && this.position >= this.pcm.length; }
  get sourcePosition(): number { return this.position; }
  restart(): void { this.position = 0; }
  process(output: Float32Array): void {
    for (let frame = 0; frame < output.length; frame++) {
      if (this.ended) { output.fill(0, frame); return; }
      const index = Math.floor(this.position), fraction = f(this.position - index);
      const next = index + 1 === this.pcm.length ? (this.loop ? this.pcm[0] : 0) : this.pcm[index + 1];
      // Separate f32 weights/products/addition are observable in native PCM.
      output[frame] = f(f(this.pcm[index] * f(1 - fraction)) + f(next * fraction));
      this.position += this.step;
      if (this.loop && this.position >= this.pcm.length) this.position %= this.pcm.length;
    }
  }
}
