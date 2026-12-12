import serialized from "./storyWaveFxmPlayerData.json" with { type: "json" };
import { StoryWaveMaterialTime } from "./storyWaveMaterialTime.ts";
import { StoryWaveRotation } from "./storyWaveRotation.ts";
import type { StoryFxmCurveKey, StoryFxmTransformNode, StoryGameObjectEffect, StoryWaveFxmPlayer } from "./storyPlayback";

export const STORY_WAVE_FXM_CLOCK_MARKER = "STV-GO-003";
export const STORY_WAVE_FXM_MAX_DELTA = serialized.maximumParticleDeltaTime;
const players = serialized.players as Record<string, StoryWaveFxmPlayer>;
let waveClockInstance = 0;

export function getStoryWaveFxmPlayer(effect: StoryGameObjectEffect): StoryWaveFxmPlayer {
  const root = (effect.waveAura?.path ?? effect.spriteLayers?.[0]?.path ?? "").split("/")[0];
  const original = players[root];
  if (effect.kind !== "wave-sprite-fxm" || !original) throw new Error(`Unknown original WAVE player: ${root}`);
  // Older read-only manifests omit this field. Use the separately extracted
  // original contract; generation now also preserves it in the manifest.
  return effect.wavePlayer ?? original;
}

/** One original NKC_FXM_PLAYER clock shared by all three WAVE consumers. */
export class StoryWaveFxmClock {
  readonly instanceId = String(++waveClockInstance);
  time = 0;
  stopped = false;
  delta = 0;
  inputDelta = 0;
  readonly player: StoryWaveFxmPlayer;
  readonly auraMaterial?: StoryWaveMaterialTime;
  readonly distortionRotation?: StoryWaveRotation;
  private previousTimestamp: number | undefined;

  constructor(player: StoryWaveFxmPlayer, aura?: StoryGameObjectEffect["waveAura"], distortion?: StoryGameObjectEffect["waveDistortion"]) {
    this.player = player;
    if (player.loop || player.timeMode !== 0 || !player.autoStart || player.autoDisable) {
      throw new Error("Unsupported WAVE player contract");
    }
    this.auraMaterial = aura ? new StoryWaveMaterialTime(aura) : undefined;
    this.distortionRotation = distortion ? new StoryWaveRotation(distortion) : undefined;
  }

  // This is the original explicit Update(float) entry point. The automatic
  // Unity Update cap belongs in advance(), before either scale multiplication.
  step(deltaSeconds: number, paused = false, externalScale = 1) {
    this.delta = 0;
    if (this.stopped || paused) return this.time;
    const f = Math.fround;
    this.inputDelta = f(deltaSeconds);
    this.delta = f(f(f(deltaSeconds) * f(this.player.timeScale)) * f(externalScale));
    this.time = f(Math.min(Math.max(f(this.time + this.delta), 0), this.player.duration));
    if (this.time >= this.player.duration) {
      // Non-loop completion calls Stop(), which resets PlaybackTime to zero.
      // Consumers must clear and stop drawing rather than replay that zero.
      this.time = 0;
      this.stopped = true;
    }
    this.auraMaterial?.step(this.time, this.delta, this.stopped);
    this.distortionRotation?.step(this.time, this.delta, this.stopped);
    return this.time;
  }

  advance(timestamp: number, paused = false) {
    const previous = this.previousTimestamp;
    this.previousTimestamp = timestamp;
    if (previous === undefined || previous === timestamp) return this.time;
    return this.step(Math.min(Math.max((timestamp - previous) / 1000, 0), STORY_WAVE_FXM_MAX_DELTA), paused);
  }
}

export function getStoryWaveScale(node: StoryFxmTransformNode, playerTime: number, fallback = 1) {
  let scaleX = node.scaleX, scaleY = node.scaleY;
  const evaluator = node.evaluator;
  if (evaluator?.kind === "scale" && playerTime >= evaluator.startTime) {
    const progress = evaluator.duration > 0
      ? Math.min(Math.max((playerTime - evaluator.startTime) / evaluator.duration, 0), 1) : 1;
    scaleX = sampleStoryWaveCurve(evaluator.curveX, progress, fallback) * evaluator.factorX;
    scaleY = evaluator.separateAxes ? sampleStoryWaveCurve(evaluator.curveY, progress, fallback) * evaluator.factorY : scaleX;
  }
  return [scaleX, scaleY] as const;
}

export function sampleStoryWaveGradientChannel(keys: Array<{ time: number; value: number }>, progress: number) {
  if (!keys.length) return 1;
  if (progress <= keys[0].time) return keys[0].value;
  for (let index = 1; index < keys.length; index += 1) {
    const next = keys[index];
    const previous = keys[index - 1];
    if (progress <= next.time) {
      const range = next.time - previous.time;
      const amount = range > 0 ? (progress - previous.time) / range : 1;
      return previous.value + (next.value - previous.value) * amount;
    }
  }
  return keys.at(-1)?.value ?? 1;
}

export function sampleStoryWaveGradientColor(
  keys: Array<{ time: number; value: [number, number, number] }>,
  progress: number,
) {
  return [0, 1, 2].map((channel) => sampleStoryWaveGradientChannel(
    keys.map((key) => ({ time: key.time, value: key.value[channel] })),
    progress,
  )) as [number, number, number];
}

export function sampleStoryWaveCurve(keys: StoryFxmCurveKey[], time: number, fallback = 1) {
  if (!keys.length) return fallback;
  if (time <= keys[0].time) return keys[0].value;
  for (let index = 1; index < keys.length; index += 1) {
    const right = keys[index];
    if (time > right.time) continue;
    const left = keys[index - 1];
    const duration = right.time - left.time;
    if (duration <= 0) return right.value;
    const progress = (time - left.time) / duration;
    const squared = progress * progress;
    const cubed = squared * progress;
    const leftSlope = Number(left.outSlope ?? 0);
    const rightSlope = Number(right.inSlope ?? 0);
    if (!Number.isFinite(leftSlope) || !Number.isFinite(rightSlope)) {
      return time < right.time ? left.value : right.value;
    }
    return (
      (2 * cubed - 3 * squared + 1) * left.value +
      (cubed - 2 * squared + progress) * leftSlope * duration +
      (-2 * cubed + 3 * squared) * right.value +
      (cubed - squared) * rightSlope * duration
    );
  }
  return keys.at(-1)?.value ?? fallback;
}

