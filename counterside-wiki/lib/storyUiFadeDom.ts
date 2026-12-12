import { createStoryUiFade, stepStoryUiFade, type StoryUiFadeDirection, type StoryUiFadeState } from "./storyUiFade.ts";

type Options = { direction: StoryUiFadeDirection; durationMs: number;
  onActiveChange?: (active: boolean) => void; onComplete?: () => void };

// STV-MAP-090: a single frame state owns opacity, raycast lifetime and callback.
// No wall-clock timeout or CSS animation completes a transition independently.
export function mountStoryUiFade(element: HTMLElement, options: Options) {
  let state = createStoryUiFade(options.direction, options.durationMs / 1000);
  // rAF's timestamp and DocumentTimeline share the frame clock. A mount-time
  // performance.now() can be later than the first delivered frame timestamp.
  const timelineTime = document.timeline.currentTime;
  let stopped = false, frame = 0;
  let lastTime = typeof timelineTime === "number" ? timelineTime : performance.now(), count = 0;
  let wasActive: boolean | undefined;
  delete element.dataset.storyUiFadeStep;
  const paint = (value: StoryUiFadeState) => {
    const active = value.fadeIn || value.fadeOut;
    Object.assign(element.style, { opacity: String(value.alpha),
      display: value.visible ? "block" : "none", pointerEvents: value.visible ? "auto" : "none" });
    Object.assign(element.dataset, { storyUiFade: "STV-MAP-090", storyUiFadeDirection: options.direction,
      storyUiFadeActive: String(active), storyUiFadeVisible: String(value.visible),
      storyUiFadeFrame: String(count), storyUiFadeState: JSON.stringify(value) });
    if (wasActive !== active) { wasActive = active; options.onActiveChange?.(active); }
  };
  const update = (now: number) => {
    if (stopped) return;
    const deltaTime = Math.max(0, (now - lastTime) / 1000); lastTime = now; count++;
    const before = state, result = stepStoryUiFade(before, deltaTime);
    element.dataset.storyUiFadeStep = JSON.stringify({ frame: count, deltaTime, delta: result.delta,
      before, after: result.state, callbackState: result.callbackState });
    // In the source FadeIn disables its surface and calls back while alpha
    // still has the preceding value; FadeOut calls back after painting black.
    if (result.callbackState) {
      paint(result.callbackState);
      options.onComplete?.();
    }
    state = result.state;
    if (stopped) return;
    paint(state);
    if (state.fadeIn || state.fadeOut) frame = requestAnimationFrame(update);
  };
  paint(state);frame = requestAnimationFrame(update);
  return () => { stopped = true; cancelAnimationFrame(frame); };
}
