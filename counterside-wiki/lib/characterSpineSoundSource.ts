const f = Math.fround;
function sourceVolume(channels: 1 | 2, volume: number): number {
  if (channels !== 1 && channels !== 2) throw new Error("Unverified source channel layout");
  const value = Math.fround(volume);
  if (!Number.isFinite(value)) throw new Error("Source volume must be finite");
  return Math.max(0, Math.min(1, value));
}

function targetGain(channels: 1 | 2, volume: number): number {
  return f(volume * (channels === 1 ? f(Math.SQRT1_2) : 1));
}
function startsMatrixRamp(step: number): boolean {
  // Original 16EEBC0/16EEFDD sums both nonzero entries in the 2x8 matrix.
  // Each row contains one gain at panStereo0/spatialBlend0, including stereo.
  return f(Math.abs(step) + Math.abs(step)) >= f(.00001);
}

/** Settled startup matrix gain, after the original 64-sample transition.
 * 16EEBC0 leaves the zero current matrix unchanged when summed steps are too small.
 * Use CharacterSpineSoundSourceRamp when PCM includes the startup transition. */
export function nativeSoundSourceGain(channels: 1 | 2, volume: number): number {
  const gain = targetGain(channels, sourceVolume(channels, volume));
  return startsMatrixRamp(f(gain * .015625)) ? gain : 0;
}

/** Original source-direct connection for panStereo0/spatialBlend0 and mono/stereo.
 * Matrix base/current/step are at +50/+D0/+150; +1E0 counts remaining ramp samples.
 * The untouched native mixer consumes current gain before adding its step and snaps
 * to base*volume when the 64-sample ramp ends (16EEABA / 16EEB80). */
export class CharacterSpineSoundSourceRamp {
  private readonly channels: 1 | 2;
  private volume: number;
  private currentGain = 0;
  private step: number;
  private rampRemaining: number;
  constructor(channels: 1 | 2, volume: number) {
    this.channels = channels;
    this.volume = sourceVolume(channels, volume);
    this.step = f(targetGain(channels, this.volume) * .015625);
    this.rampRemaining = startsMatrixRamp(this.step) ? 64 : 0;
  }
  get state(): { volume: number; currentGain: number; step: number; rampRemaining: number } {
    return { volume: this.volume, currentGain: this.currentGain, step: this.step, rampRemaining: this.rampRemaining };
  }
  setVolume(volume: number): void {
    const next = sourceVolume(this.channels, volume);
    // Original connection setter 16EF450 skips an unchanged gain.
    if (next === this.volume) return;
    this.volume = next;
    this.step = f(f(targetGain(this.channels, next) - this.currentGain) * .015625);
    // A small change preserves an existing ramp counter; it does not cancel it.
    if (startsMatrixRamp(this.step)) this.rampRemaining = 64;
  }
  process(input: Float32Array, output: Float32Array): void {
    if (input.length % this.channels || output.length !== input.length / this.channels * 2)
      throw new Error("Invalid original source ramp buffers");
    for (let frame = 0; frame < output.length / 2; frame++) {
      output[frame * 2] = f(f(input[frame * this.channels] * this.currentGain) + 0);
      output[frame * 2 + 1] = f(f(input[frame * this.channels + (this.channels === 2 ? 1 : 0)] * this.currentGain) + 0);
      if (this.rampRemaining > 0) {
        this.currentGain = f(this.currentGain + this.step);
        if (--this.rampRemaining === 0) this.currentGain = targetGain(this.channels, this.volume);
      }
    }
  }
}

/** Settled startup matrix/volume only. The 64-sample transition, resampling, source
 * scheduling and summation order are separate from this verified stage. */
export function createCharacterSpineSoundSourceGain(
  context: BaseAudioContext, channels: 1 | 2, initialVolume: number,
): GainNode {
  const node = context.createGain();
  node.channelCount = channels;
  node.channelCountMode = "explicit";
  node.channelInterpretation = "speakers";
  node.gain.value = nativeSoundSourceGain(channels, initialVolume);
  return node;
}
