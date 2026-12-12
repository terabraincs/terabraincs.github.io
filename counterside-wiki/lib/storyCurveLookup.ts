const sortedKeys = new WeakMap<readonly { time: number }[], boolean>();

// STV-PERF-010: source curve keys are immutable. Find the original first right
// endpoint; all interpolation, integration steps and tangent handling stay put.
export function getStoryCurveUpperKey(keys: readonly { time: number }[], time: number) {
  let sorted = sortedKeys.get(keys);
  if (sorted === undefined) {
    sorted = keys.every((key, index) => Number.isFinite(key.time) &&
      (index === 0 || key.time >= keys[index - 1].time));
    sortedKeys.set(keys, sorted);
  }
  if (!sorted) return 1;
  let left = 1, right = keys.length;
  while (left < right) {
    const middle = left + ((right - left) >>> 1);
    if (time <= keys[middle].time) right = middle;
    else left = middle + 1;
  }
  return left;
}

type FxmCurveKey = { time: number; value: number; inSlope?: number | "Infinity" | "-Infinity"; outSlope?: number | "Infinity" | "-Infinity" };
type FxmCurveSegment = { duration: number; leftSlope: number; rightSlope: number; leftTangent: number; rightTangent: number };
const segments = new WeakMap<readonly FxmCurveKey[], Array<FxmCurveSegment | undefined>>();
// STV-PERF-015: only immutable endpoint constants; retain the original arithmetic
// expression for each progress and every original Simpson integration sample.
export function getStoryFxmCurveSegment(keys: readonly FxmCurveKey[], index: number) {
  let values = segments.get(keys);
  if (!values) { values = []; segments.set(keys, values); }
  let segment = values[index];
  if (!segment) {
    const left = keys[index - 1], right = keys[index], duration = right.time - left.time;
    const leftSlope = duration <= 0 ? 0 : Number(left.outSlope ?? 0);
    const rightSlope = duration <= 0 ? 0 : Number(right.inSlope ?? 0);
    const finite = Number.isFinite(leftSlope) && Number.isFinite(rightSlope);
    segment = { duration, leftSlope, rightSlope,
      leftTangent: finite ? leftSlope * duration : 0,
      rightTangent: finite ? rightSlope * duration : 0 };
    values[index] = segment;
  }
  return segment;
}

export function sampleStoryLongFxmCurve(keys: readonly FxmCurveKey[], time: number) {
  if (time <= keys[0].time) {
    return keys[0].value;
  }

  for (let index = keys.length < 8 ? 1 : getStoryCurveUpperKey(keys, time); index < keys.length; index += 1) {
    const right = keys[index];

    if (time <= right.time) {
      const left = keys[index - 1];
      const segment = getStoryFxmCurveSegment(keys, index);
      const duration = segment.duration;

      if (duration <= 0) {
        return right.value;
      }

      // Unity AnimationCurve는 무한 탄젠트를 계단형 키로 취급한다.
      const leftSlope = segment.leftSlope;
      const rightSlope = segment.rightSlope;
      if (!Number.isFinite(leftSlope) || !Number.isFinite(rightSlope)) {
        return time < right.time ? left.value : right.value;
      }

      const progress = (time - left.time) / duration;
      const progressSquared = progress * progress;
      const progressCubed = progressSquared * progress;
      const leftTangent = segment.leftTangent;
      const rightTangent = segment.rightTangent;

      return (
        (2 * progressCubed - 3 * progressSquared + 1) * left.value +
        (progressCubed - 2 * progressSquared + progress) * leftTangent +
        (-2 * progressCubed + 3 * progressSquared) * right.value +
        (progressCubed - progressSquared) * rightTangent
      );
    }
  }

  return keys.at(-1)?.value ?? 0;
}

