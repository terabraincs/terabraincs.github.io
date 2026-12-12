import { createStoryUiFade, stepStoryUiFade } from "./storyUiFade.ts";

/** STV-RDR-018: FlashBang is the original white FadeIn with no cut-blocking
 * callback. Its frame owner survives ordinary command/LOG/UI-hide changes. */
export function mountStoryFlashBang(element: HTMLElement, options: {
  durationMs: number; onComplete: () => void;
}) {
  let state = createStoryUiFade("in", options.durationMs / 1000);
  const timeline = document.timeline.currentTime;
  let lastTime = typeof timeline === "number" ? timeline : performance.now();
  let stopped = false, frame = 0, count = 0;
  delete element.dataset.storyFlashBangStep;
  const paint = () => {
    element.style.opacity = String(state.alpha);
    element.style.display = state.visible ? "block" : "none";
    Object.assign(element.dataset, { storyFlashBang: "STV-RDR-018",
      storyFlashBangFrame: String(count), storyFlashBangState: JSON.stringify(state) });
  };
  const update = (now: number) => {
    if (stopped) return;
    const deltaTime = Math.max(0, (now - lastTime) / 1000); lastTime = now; count++;
    const before = state, result = stepStoryUiFade(before, deltaTime);
    state = result.state;
    element.dataset.storyFlashBangStep = JSON.stringify({ frame: count, deltaTime,
      delta: result.delta, before, after: state });
    paint();
    if (state.fadeIn) frame = requestAnimationFrame(update);
    else options.onComplete();
  };
  paint(); frame = requestAnimationFrame(update);
  return () => { stopped = true; cancelAnimationFrame(frame); };
}
