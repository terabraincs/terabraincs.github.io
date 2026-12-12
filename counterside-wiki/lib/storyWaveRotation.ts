import serialized from "./storyWaveRotationData.json" with { type: "json" };
import type { StoryWaveDistortionEffect } from "./storyPlayback";

const f = Math.fround;
export type StoryWaveQuaternion = readonly [number, number, number, number];
const identity: StoryWaveQuaternion = [0, 0, 0, 1];

/** STV-GO-009: the original mesh-local, Self-space ROTATE evaluator. */
export class StoryWaveRotation {
  readonly quaternion: [number, number, number, number] = [0, 0, 0, 1];
  readonly profile: typeof serialized.profiles[number];
  completed = false;
  stopped = false;
  playerTime = 0;
  delta = 0;
  frame = 0;
  private readonly listeners = new Set<() => void>();

  constructor(effect: StoryWaveDistortionEffect) {
    const rotating = effect.layers.filter(layer => layer.rotationSpeed !== 0);
    const profile = serialized.profiles.find(candidate => candidate.path === rotating[0]?.path);
    if (!profile || rotating.length !== 1 || rotating[0].rotationSpeed !== profile.speed ||
        f(rotating[0].startTime) !== profile.startTime || f(rotating[0].duration) !== profile.duration ||
        rotating[0].transformChain.at(-1)?.rotation !== 0) {
      throw new Error("Unsupported original WAVE rotation contract");
    }
    this.profile = profile;
  }

  forPath(path: string): StoryWaveQuaternion {
    return path === this.profile.path ? this.quaternion : identity;
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener); listener();
    return () => { this.listeners.delete(listener); };
  }

  step(playerTime: number, delta: number, stopped = false) {
    this.playerTime = f(playerTime); this.delta = f(delta); this.stopped = stopped; this.frame++;
    const local = f(this.playerTime - this.profile.startTime);
    if (stopped) {
      this.completed = false;
      this.quaternion.splice(0, 4, 0, 0, 0, 1);
    } else if (!this.completed && this.playerTime >= this.profile.startTime) {
      if (local >= this.profile.duration) {
        // OnComplete/ResetMode0 resets localEulerAngles in the same frame.
        this.completed = true;
        this.quaternion.splice(0, 4, 0, 0, 0, 1);
      } else if (local > 0) {
        // GetValue stores delta*Speed, then Transform.Rotate(Euler, Self).
        // Unity normalizes the accumulated quaternion. Mono keeps the two
        // multiply/add intermediates until assignment; nested fround differs.
        const half = f(f(this.delta * this.profile.speed) * f(Math.PI / 180) * .5);
        const dz = f(Math.sin(half)), dw = f(Math.cos(half));
        const z = this.quaternion[2], w = this.quaternion[3];
        const nextZ = f(z * dw + w * dz), nextW = f(w * dw - z * dz);
        const length = f(Math.sqrt(f(f(nextZ * nextZ) + f(nextW * nextW))));
        this.quaternion[2] = f(nextZ / length);
        this.quaternion[3] = f(nextW / length);
      } else {
        // Unlike MATERIAL, exact StartTime equality does not rotate.
        this.quaternion.splice(0, 4, 0, 0, 0, 1);
      }
    }
    for (const listener of this.listeners) listener();
  }
}
