import serialized from "./storyWaveMaterialTimeData.json" with { type: "json" };
import type { StoryWaveAuraEffect } from "./storyPlayback";

const f = Math.fround;
const factor = f(.1);

/** STV-GO-005: original MATERIAL Mode17, owned before renderer assets load. */
export class StoryWaveMaterialTime {
  readonly mainOffset: [number, number] = [0, 0];
  readonly mainDsOffset: [number, number] = [0, 0];
  active = false;
  completed = false;
  stopped = false;
  playerTime = 0;
  delta = 0;
  frame = 0;
  private readonly profile: typeof serialized.profiles[number];
  private readonly listeners = new Set<() => void>();

  constructor(effect: StoryWaveAuraEffect) {
    const profile = serialized.profiles.find(candidate => candidate.path === effect.path);
    if (!profile || profile.resetMode !== 0 || f(effect.startTime) !== profile.startTime || f(effect.duration) !== profile.duration) {
      throw new Error(`Unsupported original WAVE material evaluator: ${effect.path}`);
    }
    for (const [rates, scroll] of [[profile.mainTime, effect.material.mainScroll], [profile.mainDsTime, effect.material.mainDsScroll]]) {
      if (rates.some((rate, axis) => f(rate * factor) !== f(scroll[axis]))) throw new Error("WAVE material TimeVectorZW contract changed");
    }
    this.profile = profile;
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener); listener();
    return () => { this.listeners.delete(listener); };
  }

  step(playerTime: number, delta: number, stopped = false) {
    this.playerTime = f(playerTime); this.delta = f(delta); this.stopped = stopped; this.frame++;
    if (stopped) {
      // Player.Stop resets all evaluators and their properties after the final update.
      this.completed = this.active = false;
      this.mainOffset.fill(0); this.mainDsOffset.fill(0);
    } else if (!this.completed && this.playerTime > 0 && this.playerTime >= this.profile.startTime) {
      this.active = true;
      for (const [offset, rates] of [[this.mainOffset, this.profile.mainTime], [this.mainDsOffset, this.profile.mainDsTime]]) {
        for (let axis = 0; axis < 2; axis++) {
          // Original Unity Mono AnimateTime retains intermediate precision until
          // the property assignment. Rounding each multiply disagrees with the
          // native variable-delta captures (notably rate5); retain that order.
          let value = f(offset[axis] + this.delta * factor * rates[axis]);
          if (value > 10) value = f(value - 10);
          else if (value < -10) value = f(value + 10);
          offset[axis] = rates[axis] === 0 ? 0 : value;
        }
      }
      if (f(this.playerTime - this.profile.startTime) >= this.profile.duration) {
        // OnExecute(true) is immediately followed by OnComplete/ResetMode0 in
        // this same native frame; no final active frame is rendered at the end.
        this.completed = true; this.active = false;
        this.mainOffset.fill(0); this.mainDsOffset.fill(0);
      }
    }
    for (const listener of this.listeners) listener();
  }
}
