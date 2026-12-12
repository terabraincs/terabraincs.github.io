import type { Spine, TrackEntry } from "@pixi-spine/runtime-3.7";

export type SpineSdPlaybackRules = {
  schemaVersion: 1;
  defaultAnimationEnum: number;
  animations: Record<string, { enumName: string; animation: string }>;
  stringUsesHalfUpdate: boolean;
  fullUpdateAnimationEnum: number;
  returnDefault: { loop: boolean; delay: number; track: number };
};

type Graphic = Pick<Spine, "state" | "skeleton" | "update">;
type PlayOptions = { track?: number; forceRestart?: boolean; startTime?: number; returnDefault?: boolean };

// SkeletonGraphic.ForceUpdateAnimation calls UpdateMesh, without updating or
// applying AnimationState or recomputing world transforms. Pixi combines those
// operations, so mask only its three state/pose calls during this synchronous
// mesh refresh, restoring the exact property ownership even when it throws.
export function refreshSpineSdMesh(graphic: Graphic) {
  const masked: [object, string, PropertyDescriptor | undefined][] = [];
  function mask(target: object, key: string, value: () => unknown) {
    const previous = Object.getOwnPropertyDescriptor(target, key);
    Object.defineProperty(target, key, { value, configurable: true, writable: true });
    masked.push([target, key, previous]);
  }
  try {
    mask(graphic.state, "update", () => {});
    mask(graphic.state, "apply", () => false);
    mask(graphic.skeleton, "updateWorldTransform", () => {});
    graphic.update(0);
  } finally {
    for (const [target, key, previous] of masked.reverse()) {
      if (previous) Object.defineProperty(target, key, previous);
      else Reflect.deleteProperty(target, key);
    }
  }
}

// Command semantics from NKCASUISpineIllust. The existing Spine state owns queue
// delay/mix/loop transitions; no completion timer or guessed clip duration.
export function createSpineSdPlayback(graphic: Graphic, rules: SpineSdPlaybackRules, {
  refreshMesh = () => refreshSpineSdMesh(graphic),
  rebindEvents,
  onStart,
}: { refreshMesh?: () => void; rebindEvents?: (reset: boolean) => void; onStart?: (entry: TrackEntry) => void } = {}) {
  if (rules.schemaVersion !== 1) throw new Error("Unsupported original SD playback rules");
  let disposed = false, useHalfUpdate = false;
  const defaultName = rules.animations[String(rules.defaultAnimationEnum)]?.animation;
  if (!defaultName) throw new Error("Original SD default animation is unavailable");
  const listener = { start(entry: TrackEntry) { if (!disposed && entry.trackIndex === 0) onStart?.(entry); } };
  graphic.state.addListener(listener);
  function playString(name: string, loop: boolean, {
    track = 0, forceRestart = true, startTime = 0, returnDefault = true,
  }: PlayOptions = {}) {
    if (disposed) throw new Error("Original SD playback lifetime ended");
    // The original returns before changing the half-update flag or pose.
    if (!graphic.skeleton.data.findAnimation(name)) return null;
    useHalfUpdate = rules.stringUsesHalfUpdate;
    let entry = graphic.state.getCurrent(track);
    if (forceRestart) rebindEvents?.(true);
    if (forceRestart || !entry || entry.animation.name !== name) {
      graphic.skeleton.setToSetupPose();
      entry = graphic.state.setAnimation(track, name, loop);
      const start = Math.fround(startTime);
      if (start > 0) entry.trackTime = start;
    }
    refreshMesh();
    if (!loop && returnDefault) {
      const next = rules.returnDefault;
      graphic.state.addAnimation(next.track, defaultName, next.loop, next.delay);
    }
    return entry;
  }
  function playEnum(value: number, loop: boolean, options?: PlayOptions) {
    const name = rules.animations[String(value)]?.animation;
    if (!name) throw new Error("Unsupported original SD animation enum");
    const entry = playString(name, loop, options);
    // The enum overload does this even when the string overload found no clip.
    useHalfUpdate = value !== rules.fullUpdateAnimationEnum;
    return entry;
  }
  return {
    playString, playEnum,
    initialize() {
      playEnum(rules.defaultAnimationEnum, true, { forceRestart: false });
      return playEnum(rules.defaultAnimationEnum, true, { forceRestart: true });
    },
    refreshMesh,
    snapshot: () => ({ defaultAnimationEnum: rules.defaultAnimationEnum, useHalfUpdate }),
    dispose() { if (!disposed) { disposed = true; graphic.state.removeListener(listener); } },
  };
}
