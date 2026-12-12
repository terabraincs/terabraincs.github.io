const skeletons = new WeakMap<object, Map<string, unknown>>();

// STV-PERF-017: native bone identities do not change when animation/skin poses
// change. Cache membership only; callers still read every current world value.
export function getStoryTrackedBone<T>(skeleton: { findBone(name: string): T | null }, name: string): T | null {
  let bones = skeletons.get(skeleton);
  if (!bones) { bones = new Map(); skeletons.set(skeleton, bones); }
  if (bones.has(name)) return bones.get(name) as T | null;
  const bone = skeleton.findBone(name);
  bones.set(name, bone);
  return bone;
}
