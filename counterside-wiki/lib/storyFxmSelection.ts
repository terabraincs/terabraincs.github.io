import type { StoryFxmTransformEvaluator } from "./storyPlayback";

// STV-PERF-009: select the same entry without building/sorting three lists
// for every transform kind on every frame. Source indices break equal ends.
export function pickStoryFxmTransformEvaluator(
  evaluators: readonly StoryFxmTransformEvaluator[],
  kind: "position" | "scale" | "rotation",
  playerTime: number,
) {
  let active = -1, completed = -1, completedEnd = 0;
  for (let index = 0; index < evaluators.length; index++) {
    const evaluator = evaluators[index];
    if (evaluator.kind !== kind) continue;
    const end = evaluator.startTime + evaluator.duration;
    if (playerTime >= evaluator.startTime && playerTime <= end) active = index;
    if (playerTime > end && (completed < 0 || (end - completedEnd || index - completed) > 0)) {
      completed = index; completedEnd = end;
    }
  }
  const evaluatorIndex = active >= 0 ? active : completed;
  return evaluatorIndex < 0 ? null : { evaluator: evaluators[evaluatorIndex], evaluatorIndex };
}

// STV-PERF-014: same stable latest-start selection, without filtered/sorted lists.
export function pickStoryFxmShakers<T extends { startTime: number; duration: number }>(
  shakers: readonly T[], playerTime: number,
) {
  let shaker: T | undefined, completedShaker: T | undefined;
  for (const candidate of shakers) {
    const localTime = playerTime - candidate.startTime;
    if (localTime > 0 && localTime <= candidate.duration &&
        (!shaker || candidate.startTime >= shaker.startTime)) shaker = candidate;
    if (playerTime > candidate.startTime + candidate.duration &&
        (!completedShaker || candidate.startTime >= completedShaker.startTime)) completedShaker = candidate;
  }
  return { shaker, completedShaker };
}
