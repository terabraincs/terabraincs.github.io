import type { Spine } from "@pixi-spine/runtime-3.7";
import sourceRules from "./data/character-spine-sd-clock.json" with { type: "json" };
import { refreshSpineSdMesh } from "./characterSpineSdPlayback.ts";

type Graphic = Pick<Spine, "state" | "skeleton" | "update">;
export type SpineSdGameOptions = { GameFrameLimit: number; AnimationQuality: number };
type Frame = { deltaTime: number; unscaledDeltaTime: number };
type Ports = {
  useHalfUpdate: () => boolean;
  freeze?: () => boolean;
  unscaledTime?: () => boolean;
  timeScale?: () => number;
  isValid?: () => boolean;
  refreshMesh?: () => void;
  updateLocal?: (graphic: Graphic) => void;
  updateWorld?: (graphic: Graphic) => void;
  updateComplete?: (graphic: Graphic) => void;
};

export const spineSdInitialGameOptions: Readonly<SpineSdGameOptions> = Object.freeze({ ...sourceRules.gameOptions.initial });

export function spineSdUsesHalfUpdate(options: SpineSdGameOptions) {
  const rule = sourceRules.gameOptions.halfUpdateWhen;
  return options.GameFrameLimit === rule.GameFrameLimit && options.AnimationQuality !== rule.AnimationQualityNot;
}

export function spineSdFrameRate(options: SpineSdGameOptions) {
  const rates = sourceRules.gameOptions.frameRates;
  return options.GameFrameLimit === 0 ? rates.zero : rates.nonzero;
}

// SkeletonGraphic.Update and LateUpdate are deliberately separate. A start/event
// delegate can change half-update or freeze during Update, before LateUpdate
// checks the flags again. Mesh-only commands do not enter this clock.
export function createSpineSdClock(graphic: Graphic, ports: Ports) {
  if (sourceRules.schemaVersion !== 1) throw new Error("Unsupported original SD clock rules");
  let globalUseHalfUpdate = sourceRules.initial.globalUseHalfUpdate;
  let updateThisFrame = sourceRules.initial.updateThisFrame;
  let updateDeltaTime = sourceRules.initial.updateDeltaTime;
  const frozen = () => ports.freeze?.() ?? sourceRules.initial.freeze;
  const half = () => ports.useHalfUpdate() && globalUseHalfUpdate;
  const valid = () => ports.isValid?.() ?? !!graphic.skeleton;
  const mesh = ports.refreshMesh ?? (() => { if (valid()) refreshSpineSdMesh(graphic); });

  function updateAnimation(delta: number) {
    if (!valid()) return;
    const scaled = Math.fround(delta * Math.fround(ports.timeScale?.() ?? sourceRules.initial.timeScale));
    // Pixi's Spine.update never calls Skeleton.update; the original does. The
    // Skeleton clock is a Single and also supplies Slot attachment elapsed time.
    graphic.skeleton.update(scaled);
    graphic.skeleton.time = Math.fround(graphic.skeleton.time);
    graphic.state.update(scaled);
    graphic.state.apply(graphic.skeleton);
    ports.updateLocal?.(graphic);
    graphic.skeleton.updateWorldTransform();
    if (ports.updateWorld) {
      ports.updateWorld(graphic);
      graphic.skeleton.updateWorldTransform();
    }
    ports.updateComplete?.(graphic);
  }

  return {
    applyGameOptions(options: SpineSdGameOptions) {
      globalUseHalfUpdate = spineSdUsesHalfUpdate(options);
    },
    update(frame: Frame) {
      if (frozen()) return;
      const delta = Math.fround((ports.unscaledTime?.() ?? sourceRules.initial.unscaledTime)
        ? frame.unscaledDeltaTime : frame.deltaTime);
      if (half()) {
        updateDeltaTime = Math.fround(updateDeltaTime + delta);
        updateThisFrame = !updateThisFrame;
        if (updateThisFrame) {
          updateAnimation(updateDeltaTime);
          // Keep this AFTER the callback, including its exception behavior.
          updateDeltaTime = 0;
        }
      } else {
        // Disabling half-update does not clear its pending delta or toggle.
        updateAnimation(delta);
      }
    },
    lateUpdate() {
      if (frozen() || (half() && !updateThisFrame)) return;
      mesh();
    },
    snapshot: () => ({ globalUseHalfUpdate, updateThisFrame, updateDeltaTime }),
  };
}

type Ticker = {
  readonly deltaMS: number;
  readonly elapsedMS: number;
  maxFPS: number;
  add: (callback: () => void, context?: unknown, priority?: number) => unknown;
  remove: (callback: () => void) => unknown;
};

// This viewer has its own Pixi app/ticker. Own only this listener and restore its
// previous settings when replacing the SD model or unmounting the viewer.
export function attachSpineSdTicker(
  graphic: Graphic & Pick<Spine, "autoUpdate" | "destroyed">,
  playback: { snapshot: () => { useHalfUpdate: boolean } },
  ticker: Ticker,
  getControls: () => { playing: boolean; speed: number },
  priority: number,
  options: SpineSdGameOptions,
) {
  const previous = { autoUpdate: graphic.autoUpdate, stateTimeScale: graphic.state.timeScale, maxFPS: ticker.maxFPS };
  let disposed = false;
  const clock = createSpineSdClock(graphic, {
    useHalfUpdate: () => playback.snapshot().useHalfUpdate,
    freeze: () => !getControls().playing,
    timeScale: () => getControls().speed,
  });
  clock.applyGameOptions(options);
  graphic.autoUpdate = false;
  graphic.state.timeScale = 1;
  ticker.maxFPS = spineSdFrameRate(options);
  const tick = () => {
    if (disposed || graphic.destroyed) return;
    clock.update({ deltaTime: ticker.deltaMS / 1000, unscaledDeltaTime: ticker.elapsedMS / 1000 });
    clock.lateUpdate();
  };
  ticker.add(tick, undefined, priority);
  return {
    clock,
    dispose() {
      if (disposed) return;
      disposed = true;
      ticker.remove(tick);
      ticker.maxFPS = previous.maxFPS;
      if (!graphic.destroyed) {
        graphic.autoUpdate = previous.autoUpdate;
        graphic.state.timeScale = previous.stateTimeScale;
      }
    },
  };
}
