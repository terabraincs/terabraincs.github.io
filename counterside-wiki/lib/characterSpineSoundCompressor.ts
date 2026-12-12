const f = Math.fround;
export interface NativeSoundCompressorParameters {
  readonly thresholdDb: number;
  readonly attackMs: number;
  readonly releaseMs: number;
  readonly makeupDb: number;
}
/** Original UnityPlayer FMOD Compressor (type16), full-channel mono/stereo path.
 * Every scalar SSE arithmetic instruction rounds to float32. */
export class CharacterSpineSoundCompressor {
  readonly coefficients: { peakDecay: number; attack: number; release: number; threshold: number; makeup: number };
  private envelope = 1;
  private peak = 0;
  constructor(rate: number, parameters: NativeSoundCompressorParameters) {
    if (!Number.isInteger(rate) || rate <= 0) throw new Error("Invalid compressor sample rate");
    if (![parameters.thresholdDb, parameters.attackMs, parameters.releaseMs, parameters.makeupDb].every(value => Number.isFinite(f(value))) || parameters.attackMs <= 0 || parameters.releaseMs <= 0)
      throw new Error("Invalid compressor parameters");
    this.coefficients = {
      peakDecay: f(10 / f(rate)),
      attack: f(Math.exp(f(-1000 / f(f(rate) * f(parameters.attackMs))))),
      release: f(Math.exp(f(-1000 / f(f(rate) * f(parameters.releaseMs))))),
      threshold: f(Math.pow(10, f(f(parameters.thresholdDb) * f(0.05)))),
      makeup: f(Math.pow(10, f(f(parameters.makeupDb) * f(0.05)))),
    };
  }
  get state(): { envelope: number; peak: number } { return { envelope: this.envelope, peak: this.peak }; }
  /** The graph supplies processingEnabled when the original mixer is suspended.
   * Suspended frames output silence and retain state; deciding when to suspend is separate. */
  process(input: Float32Array, channels: 1 | 2, output = new Float32Array(input.length), processingEnabled?: Float32Array): Float32Array {
    if ((channels !== 1 && channels !== 2) || input.length % channels) throw new Error("Invalid compressor channel layout");
    if (output.length !== input.length) throw new Error("Compressor input/output sizes differ");
    if (processingEnabled && processingEnabled.length !== 1 && processingEnabled.length !== input.length / channels)
      throw new Error("Invalid compressor processing control length");
    const { peakDecay, threshold, makeup, attack, release } = this.coefficients;
    const inverseThreshold = f(1 / threshold);
    for (let offset = 0; offset < input.length; offset += channels) {
      if (processingEnabled && processingEnabled[processingEnabled.length === 1 ? 0 : offset / channels] === 0) {
        for (let channel = 0; channel < channels; channel++) output[offset + channel] = 0;
        continue;
      }
      this.peak = f(this.peak - peakDecay);
      for (let channel = 0; channel < channels; channel++) this.peak = Math.max(this.peak, Math.abs(input[offset + channel]));
      const level = f(this.peak * inverseThreshold);
      const coefficient = level > 1 ? attack : release;
      this.envelope = f(f(f(this.envelope - level) * coefficient) + level);
      const gain = this.envelope > 1 ? f(makeup / this.envelope) : makeup;
      for (let channel = 0; channel < channels; channel++) output[offset + channel] = f(input[offset + channel] * gain);
    }
    return output;
  }
}
