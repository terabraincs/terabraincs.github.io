type CurveKey = {
  time: number;
  value: number;
  inSlope?: number | "Infinity" | "-Infinity";
  outSlope?: number | "Infinity" | "-Infinity";
};

const samplers = new WeakMap<readonly CurveKey[], (time: number) => number>();

// STV-PERF-023: prepare immutable curve endpoints outside the particle replay
// loop. Preserve every original Hermite expression, boundary and sample time.
export function prepareStoryParticleLimitCurve(keys: readonly CurveKey[]) {
  let sample = samplers.get(keys);
  if (sample) return sample;

  const segments = keys.slice(1).map((right, index) => {
    const left = keys[index];
    const duration = right.time - left.time;
    const leftSlope = duration <= 0 ? 0 : Number(left.outSlope ?? 0);
    const rightSlope = duration <= 0 ? 0 : Number(right.inSlope ?? 0);
    return {
      leftTime: left.time, rightTime: right.time,
      leftValue: left.value, rightValue: right.value, duration,
      finite: Number.isFinite(leftSlope) && Number.isFinite(rightSlope),
      leftTangent: leftSlope * duration, rightTangent: rightSlope * duration,
    };
  });

  sample = (time: number) => {
    if (time <= keys[0].time) return keys[0].value;
    for (let index = 0; index < segments.length; index += 1) {
      const segment = segments[index];
      if (time <= segment.rightTime) {
        if (segment.duration <= 0) return segment.rightValue;
        if (!segment.finite) return time < segment.rightTime ? segment.leftValue : segment.rightValue;
        const progress = (time - segment.leftTime) / segment.duration;
        const progressSquared = progress * progress;
        const progressCubed = progressSquared * progress;
        return (
          (2 * progressCubed - 3 * progressSquared + 1) * segment.leftValue +
          (progressCubed - 2 * progressSquared + progress) * segment.leftTangent +
          (-2 * progressCubed + 3 * progressSquared) * segment.rightValue +
          (progressCubed - progressSquared) * segment.rightTangent
        );
      }
    }
    return keys.at(-1)?.value ?? 0;
  };
  samplers.set(keys, sample);
  return sample;
}
