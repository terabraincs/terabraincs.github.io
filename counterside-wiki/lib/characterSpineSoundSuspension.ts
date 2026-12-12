import { nativeSoundMixerPower } from "./characterSpineSoundGroupGain.ts";

const f = Math.fround;
/** Original AudioMixer root meter and suspend/wake policy (BE4800/BE7D70/BE80C0).
 * Game updates and audio blocks have separate clocks. Call wake for a source start,
 * update at each original mixer update, and process on the final root PCM output. */
export class CharacterSpineSoundSuspension {
  readonly coefficient: number;
  private active = false;
  private energy = 0;
  private countdown = -1;
  readonly rate: number;
  readonly thresholdDb: number;
  readonly enableSuspend: boolean;
  constructor(rate: number, thresholdDb = -80, enableSuspend = true) {
    if (!Number.isInteger(rate) || rate <= 0 || !Number.isFinite(f(thresholdDb))) throw new Error("Invalid mixer suspension configuration");
    this.rate = rate; this.thresholdDb = thresholdDb; this.enableSuspend = enableSuspend;
    // BC0730(.99, rate*.3): 1 - fastPow(float32(1-.99), float32(1/(rate*.3))).
    this.coefficient = f(1 - nativeSoundMixerPower(f(1 - f(.99)), f(1 / f(f(rate) * f(.3)))));
  }
  get state(): { active: boolean; energy: number; countdown: number } {
    return { active: this.active, energy: this.energy, countdown: this.countdown };
  }
  get isActive(): boolean { return this.active; }
  wake(): void {
    // BE80C0 resets the countdown only if the head was already active.
    if (this.active) this.countdown = this.rate;
    this.active = true;
  }
  update(hasPlayingSource: boolean): void {
    if (hasPlayingSource) { this.wake(); return; }
    const threshold = this.enableSuspend ? nativeSoundMixerPower(10, f(f(this.thresholdDb) * f(.1))) : 0;
    if (threshold > this.energy && this.countdown === 0) {
      this.countdown = -1;
      this.active = false;
    }
  }
  process(output: Float32Array, channels: number): void {
    if (!Number.isInteger(channels) || channels < 1 || output.length % channels) throw new Error("Invalid root mixer channel layout");
    if (!this.active) return;
    for (let offset = 0; offset < output.length; offset += channels) {
      let peak = 0;
      for (let channel = 0; channel < channels; channel++) peak = Math.max(peak, Math.abs(output[offset + channel]));
      this.energy = f(this.energy + f(f(f(f(peak * peak) - this.energy) * this.coefficient) + f(1e-16)));
    }
    if (this.countdown > 0) this.countdown = Math.max(0, this.countdown - output.length / channels);
  }
}
