import { createStoryUiFade, stepStoryUiFade, type StoryUiFadeDirection, type StoryUiFadeState } from "./storyUiFade.ts";

// STV-RDR-013: same original NKCUIFadeInOut calculation as the UI fades;
// the cutscene owns its lifetime, Finish snapshot, and IsCutFinished gate.
export function mountStoryCutsceneFade(element: HTMLElement, options: {
  direction: StoryUiFadeDirection; durationMs: number; onComplete: () => void;
}) {
  let state = createStoryUiFade(options.direction, options.durationMs / 1000);
  const timelineTime = document.timeline.currentTime;
  let lastTime = typeof timelineTime === "number" ? timelineTime : performance.now();
  let stopped = false, frame = 0, count = 0;
  delete element.dataset.storyCutsceneFadeStep;
  const paint = (value: StoryUiFadeState) => {
    element.style.opacity = String(value.alpha);
    element.style.display = value.visible ? "block" : "none";
    Object.assign(element.dataset, { storyCutsceneFade: "STV-RDR-013",
      storyCutsceneFadeActive: String(value.fadeIn || value.fadeOut),
      storyCutsceneFadeFrame: String(count), storyCutsceneFadeState: JSON.stringify(value) });
  };
  const update = (now: number) => {
    if (stopped) return;
    const deltaTime = Math.max(0, (now - lastTime) / 1000); lastTime = now; count++;
    const before = state, result = stepStoryUiFade(before, deltaTime);
    element.dataset.storyCutsceneFadeStep = JSON.stringify({ frame: count, deltaTime,
      delta: result.delta, before, after: result.state, callbackState: result.callbackState });
    if (result.callbackState) {
      // Native FadeIn calls back with the prior alpha; FadeOut paints first.
      paint(result.callbackState);
      options.onComplete();
    }
    state = result.state;
    if (stopped) return;
    paint(state);
    if (state.fadeIn || state.fadeOut) frame = requestAnimationFrame(update);
  };
  paint(state); frame = requestAnimationFrame(update);
  return () => { stopped = true; cancelAnimationFrame(frame); };
}
