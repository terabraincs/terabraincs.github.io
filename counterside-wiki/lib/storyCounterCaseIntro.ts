// STV-MAP-084: original DOTween local From(true), OutCubic and float vector plugin.
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";
const f = Math.fround;
export const counterCaseIntroSource = {
  duration: f(0.35), offsetX: -500, offsetY: 150,
  anchorX: 0.12572917342185974, anchorY: 0.5, anchoredX: 72,
  anchoredY: -58.79998779296875,
} as const;

export type CounterCaseIntroTween = {
  startX: number; startY: number; endX: number; endY: number;
  changeX: number; changeY: number; elapsed: number;
};
export type CounterCaseIntroState = {
  x: number; y: number; anchorX: number; anchorY: number;
  baseX: number; baseY: number; tweens: CounterCaseIntroTween[];
};
export function counterCaseIntroReference(width: number, height: number) {
  const scale = getStoryFrontCanvasScale(width, height);
  const logicalWidth = f(width / scale), logicalHeight = f(height / scale);
  const anchorX = f(f(-f(logicalWidth * 0.5)) + f(logicalWidth * counterCaseIntroSource.anchorX));
  const anchorY = f(f(-f(logicalHeight * 0.5)) + f(logicalHeight * counterCaseIntroSource.anchorY));
  return { anchorX, anchorY, baseX: f(anchorX + counterCaseIntroSource.anchoredX),
    baseY: f(anchorY + counterCaseIntroSource.anchoredY) };
}
export function createCounterCaseIntro(width: number, height: number): CounterCaseIntroState {
  const reference = counterCaseIntroReference(width, height);
  return { ...reference, x: reference.baseX, y: reference.baseY, tweens: [] };
}
export function resizeCounterCaseIntro(state: CounterCaseIntroState, width: number, height: number) {
  const reference = counterCaseIntroReference(width, height);
  if (reference.anchorX !== state.anchorX || reference.anchorY !== state.anchorY) {
    // RectTransform preserves anchoredPosition; existing tweens keep absolute local targets.
    state.x = f(reference.anchorX + f(state.x - state.anchorX));
    state.y = f(reference.anchorY + f(state.y - state.anchorY));
  }
  Object.assign(state, reference);
}
export function openCounterCaseIntro(state: CounterCaseIntroState) {
  const endX = state.x, endY = state.y;
  state.x = f(endX + counterCaseIntroSource.offsetX);
  state.y = f(endY + counterCaseIntroSource.offsetY);
  const tween: CounterCaseIntroTween = { startX: state.x, startY: state.y, endX, endY,
    changeX: f(endX - state.x), changeY: f(endY - state.y), elapsed: 0 };
  state.tweens.push(tween);
  return tween;
}
export function evaluateCounterCaseIntro(tween: CounterCaseIntroTween, elapsed: number) {
  // IL dup/starg keeps the unrounded stack value while storing the float argument.
  // The two subsequent ldarg operands use that stored float; variable native times
  // distinguish this expression from rounding every operation or all three operands.
  const raw = f(elapsed) / counterCaseIntroSource.duration - 1;
  const stored = f(raw);
  const ratio = f(raw * stored * stored + 1);
  return { x: f(tween.startX + tween.changeX * ratio),
    y: f(tween.startY + tween.changeY * ratio) };
}
export function advanceCounterCaseIntro(state: CounterCaseIntroState, delta: number) {
  for (const tween of state.tweens) {
    tween.elapsed = Math.min(counterCaseIntroSource.duration, f(tween.elapsed + f(delta)));
    Object.assign(state, evaluateCounterCaseIntro(tween, tween.elapsed));
  }
  // The latest tween writes last, including while the original GameObject is inactive.
  state.tweens = state.tweens.filter(tween => tween.elapsed < counterCaseIntroSource.duration);
}
