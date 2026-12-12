// STV-MAP-090: NKCUIFadeInOut.Update(float), for the story UI transitions.
// Cutscene commands and other viewers have separate playback owners.
export type StoryUiFadeDirection = "in" | "out";
export type StoryUiFadeState = {
  elapsed: number; total: number; fadeIn: boolean; fadeOut: boolean;
  alpha: number; visible: boolean;
};
const f = Math.fround;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const STORY_UI_FADE_MAX_DELTA = f(0.04);

export function createStoryUiFade(direction: StoryUiFadeDirection, seconds: number): StoryUiFadeState {
  return { elapsed: 0, total: f(seconds), fadeIn: direction === "in", fadeOut: direction === "out",
    alpha: direction === "in" ? 1 : 0, visible: true };
}

export function stepStoryUiFade(before: StoryUiFadeState, deltaTime: number) {
  const state = { ...before }, delta = Math.min(f(deltaTime), STORY_UI_FADE_MAX_DELTA);
  let callbackState: StoryUiFadeState | null = null;
  if (state.fadeIn) {
    // Strict >, and completion/callback BEFORE this frame's alpha and add.
    if (state.elapsed > state.total) {
      state.fadeIn = false; state.visible = false;
      callbackState = { ...state };
    }
    // The source Mono evaluation stack retains the subtraction intermediate;
    // round when assigning the resulting Image alpha, not between sub/div.
    state.alpha = clamp(f((state.total - state.elapsed) / state.total));
    state.elapsed = f(state.elapsed + delta);
  } else if (state.fadeOut) {
    // FadeOut instead adds time and paints alpha BEFORE its completion.
    state.elapsed = f(state.elapsed + delta);
    state.alpha = clamp(f(state.elapsed / state.total));
    if (state.elapsed > state.total) {
      state.fadeOut = false;
      // Source leaves the black GraphicRaycaster visible after completion.
      callbackState = { ...state };
    }
  }
  return { state, delta, callbackState };
}
