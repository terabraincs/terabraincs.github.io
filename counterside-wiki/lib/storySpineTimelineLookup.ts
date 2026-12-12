type TimelineAnimation = { timelines: readonly { getPropertyId(): number }[] };

/** Story-only lookup acceleration for immutable, parsed Spine 3.7 animations.
 * Keep AnimationState's mixing/pose/event algorithms and update calls intact. */
export function installStorySpineTimelineLookup<Entry extends { animation: TimelineAnimation }>(
  state: { hasTimeline(entry: Entry, id: number): boolean },
) {
  const original = state.hasTimeline;
  const indexes = new WeakMap<TimelineAnimation, { timelines: TimelineAnimation["timelines"]; length: number; ids: Set<number> }>();
  state.hasTimeline = function (entry, id) {
    // The original comparison is ==. Preserve its behavior for unexpected IDs;
    // native timelines use numeric property IDs (including possible collisions).
    if (typeof id !== "number" || Number.isNaN(id)) return original.call(this, entry, id);
    const animation = entry.animation, timelines = animation.timelines;
    let index = indexes.get(animation);
    if (!index || index.timelines !== timelines || index.length !== timelines.length) {
      index = { timelines, length: timelines.length, ids: new Set(timelines.map(timeline => timeline.getPropertyId())) };
      indexes.set(animation, index);
    }
    return index.ids.has(id);
  };
}
