// STV-MAP-098: normal Counter Case ScrollRect only; source float operations.
const f = Math.fround;
const offsetEpsilon = f(0.001);

export type CounterCaseNormalScrollState = {
  position: number;
  velocity: number;
};

export function counterCaseNormalScrollOffset(position: number, maximum: number) {
  maximum = f(Math.max(0, maximum));
  return position < -offsetEpsilon
    ? f(-position)
    : position > f(maximum + offsetEpsilon)
      ? f(maximum - position)
      : 0;
}

function sourceSmoothDamp(
  current: number, target: number, velocity: number, smoothTime: number, delta: number,
) {
  smoothTime = f(Math.max(f(0.0001), f(smoothTime)));
  const omega = f(2 / smoothTime), x = f(omega * delta);
  const exponential = f(1 / f(
    f(f(1 + x) + f(f(f(0.48) * x) * x)) + f(f(f(f(0.235) * x) * x) * x),
  ));
  const change = f(current - target), originalTarget = target;
  target = f(current - change);
  const temporary = f(f(velocity + f(omega * change)) * delta);
  velocity = f(f(velocity - f(omega * temporary)) * exponential);
  let position = f(target + f(f(change + temporary) * exponential));
  if ((f(originalTarget - current) > 0) === (position > originalTarget)) {
    position = originalTarget;
    velocity = f(f(position - originalTarget) / delta);
  }
  return { position, velocity };
}

export function stepCounterCaseNormalScroll({
  position, velocity, maximum, deltaTime, active = true, wheel = false,
}: CounterCaseNormalScrollState & {
  maximum: number; deltaTime: number; active?: boolean; wheel?: boolean;
}) {
  position = f(position); velocity = f(velocity); deltaTime = f(deltaTime);
  maximum = f(Math.max(0, maximum));
  if (!active) return { position, velocity, motion: "inactive" as const };
  const offset = counterCaseNormalScrollOffset(position, maximum);
  let next = position;
  if (offset !== 0) {
    const result = sourceSmoothDamp(position, f(position + offset), velocity,
      wheel ? f(f(0.1) * 3) : f(0.1), deltaTime);
    next = result.position;
    velocity = Math.abs(result.velocity) < 1 ? 0 : result.velocity;
  } else if (velocity !== 0) {
    velocity = f(velocity * f(Math.pow(f(0.135), deltaTime)));
    if (Math.abs(velocity) < 1) velocity = 0;
    next = f(next + f(velocity * deltaTime));
  }
  // ScrollRect.SetContentAnchoredPosition uses Vector2's equality threshold.
  const difference = f(next - position);
  if (f(difference * difference) < f(9.99999944e-11)) next = position;
  return { position: next, velocity,
    motion: offset !== 0 ? "elastic" as const : velocity !== 0 ? "inertia" as const : "idle" as const };
}
