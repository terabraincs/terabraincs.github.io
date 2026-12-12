// STV-MAP-084: the Counter Case normal UI keeps its Tween alive while hidden.
import { advanceCounterCaseIntro, createCounterCaseIntro, openCounterCaseIntro,
  resizeCounterCaseIntro, type CounterCaseIntroState } from "./storyCounterCaseIntro.ts";
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";

type Entry = { node: HTMLElement; state: CounterCaseIntroState; act: number;
  width: number; height: number; saved: { transform: string; animation: string } };
let nextIntroInstance = 1;
export function mountCounterCaseIntro() {
  let entry: Entry | null = null;
  let previous = performance.now(), frame = 0, stopped = false;
  const publish = (action: string, delta = 0) => {
    if (!entry) return;
    const { node, state } = entry;
    Object.assign(node.dataset, { storyCountercaseIntro: "STV-MAP-084",
      storyCountercaseIntroAction: action, storyCountercaseIntroDelta: String(delta),
      storyCountercaseIntroAct: String(entry.act), storyCountercaseIntroX: String(state.x),
      storyCountercaseIntroY: String(state.y), storyCountercaseIntroBaseX: String(state.baseX),
      storyCountercaseIntroBaseY: String(state.baseY), storyCountercaseIntroAnchorX: String(state.anchorX),
      storyCountercaseIntroAnchorY: String(state.anchorY),
      storyCountercaseIntroTweens: JSON.stringify(state.tweens),
      storyCountercaseIntroWidth: String(entry.width), storyCountercaseIntroHeight: String(entry.height) });
    document.dispatchEvent(new CustomEvent("story-countercase-intro-snapshot", { detail: node }));
  };
  const paint = () => {
    if (!entry) return;
    // STV-MAP-088: use source Canvas scale, including hidden roots and the
    // narrow aspect branch; a rounded CSS child width is not the Canvas scale.
    const scale = getStoryFrontCanvasScale(entry.width, entry.height);
    const x = Math.fround(entry.state.x - entry.state.baseX) * scale;
    const y = -Math.fround(entry.state.y - entry.state.baseY) * scale;
    entry.node.style.transform = `translate(${x}px, calc(-50% + ${y}px))`;
    entry.node.dataset.storyCountercaseIntroScale = String(scale);
  };
  const resize = () => {
    if (!entry || (entry.width === window.innerWidth && entry.height === window.innerHeight)) return;
    entry.width = window.innerWidth; entry.height = window.innerHeight;
    resizeCounterCaseIntro(entry.state, entry.width, entry.height);
    paint(); publish("resize");
  };
  const detach = () => {
    if (!entry) return;
    publish("destroy"); Object.assign(entry.node.style, entry.saved); entry = null;
  };
  const update = (time: number) => {
    if (stopped) return;
    const delta = Math.fround(Math.min(1, Math.max(0, (time - previous) / 1000)));
    previous = time;
    if (entry && !entry.node.isConnected) detach();
    resize();
    if (entry?.state.tweens.length) {
      advanceCounterCaseIntro(entry.state, delta); paint(); publish("frame", delta);
    }
    frame = requestAnimationFrame(update);
  };
  frame = requestAnimationFrame(update);
  return {
    sync(node: HTMLElement | null, act: number) {
      if (node !== entry?.node) {
        detach();
        if (node) {
          const width = window.innerWidth, height = window.innerHeight;
          entry = { node, state: createCounterCaseIntro(width, height), act: 0, width, height,
            saved: { transform: node.style.transform, animation: node.style.animation } };
          node.dataset.storyCountercaseIntroInstance = String(nextIntroInstance++);
          node.style.animation = "none"; paint(); publish("initial");
        }
      }
      if (!entry) return;
      resize();
      if (entry.act === act) return;
      entry.act = act;
      if (act > 0) {
        const tween = openCounterCaseIntro(entry.state);
        // Preserve the existing explicit reduced-motion policy from MAP006.
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) {
          entry.state.x = tween.endX; entry.state.y = tween.endY; entry.state.tweens = [];
        }
        paint(); publish(reduced ? "reduced-open" : "open");
      } else publish("hide");
    },
    dispose() { stopped = true; cancelAnimationFrame(frame); detach(); },
  };
}
