// STV-GO-004: draw the current visual state before copying a transient WebGL
// buffer. Preparation must not update animation, particles or their clocks.
export const STORY_PREPARE_GRABPASS_EVENT = "story-prepare-grabpass";

export function registerStoryGrabPassSource(canvas: HTMLCanvasElement, prepare: () => void) {
  canvas.addEventListener(STORY_PREPARE_GRABPASS_EVENT, prepare);
  return () => canvas.removeEventListener(STORY_PREPARE_GRABPASS_EVENT, prepare);
}
