// STV-MAP-083: original NKMTrackingFloat, TDT_SLOWER (enum 3).
export type StoryButtonTracking = {
  now: number;
  before: number;
  start: number;
  target: number;
  duration: number;
  elapsed: number;
  lastFrame: boolean;
};
const f32 = Math.fround;

export function createStoryButtonTracking(): StoryButtonTracking {
  return { now: 1, before: 0, start: 0, target: 1, duration: 0, elapsed: 0, lastFrame: false };
}

export function setStoryButtonValue(state: StoryButtonTracking, value: number) {
  state.now = state.target = f32(value);
  state.elapsed = state.duration;
}

export function trackStoryButtonScale(state: StoryButtonTracking, target: number, duration: number) {
  state.start = state.now;
  state.target = f32(target);
  state.duration = f32(duration);
  state.elapsed = 0;
}

export function stopStoryButtonTracking(state: StoryButtonTracking) {
  state.elapsed = state.duration;
}

export function isStoryButtonTracking(state: StoryButtonTracking) {
  return state.elapsed < state.duration || state.lastFrame;
}

export function stepStoryButtonTracking(state: StoryButtonTracking, deltaTime: number) {
  if (state.elapsed < state.duration) {
    state.elapsed = f32(state.elapsed + f32(deltaTime));
    const fraction = f32(state.elapsed / state.duration);
    const ratio = f32(1 - f32(Math.pow(f32(1 - fraction), 3)));
    state.before = state.now;
    state.now = f32(state.start + f32(f32(state.target - state.start) * ratio));
    if (state.elapsed >= state.duration) {
      state.elapsed = state.duration;
      state.now = state.before = state.target;
      state.lastFrame = true;
    }
  } else {
    state.lastFrame = false;
  }
}
