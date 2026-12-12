// STV-MAP-091: the employee LoopScrollRect's generated window, independent of
// the complete DOM data set and the normal record ScrollRect.
const f = Math.fround;
export type CounterCaseLoopBounds = { min: number; max: number; viewMin: number; viewMax: number; viewSize: number };
export type CounterCaseLoopState = {
  columns: number; total: number; poolRows: number; cellHeight: number;
  spacing: number; stride: number; viewHeight: number;
  start: number; end: number; position: number; previous: number;
  velocity: number; dragStart: number; dragging: boolean; active: boolean;
};

export function prepareCounterCaseLoop({ columns, total, viewHeight, cellHeight = 500, spacing = f(10.3) }: {
  columns: number; total: number; viewHeight: number; cellHeight?: number; spacing?: number;
}): CounterCaseLoopState {
  viewHeight = f(viewHeight); cellHeight = f(cellHeight); spacing = f(spacing);
  const stride = f(cellHeight + spacing);
  // Serialized UseHack=true, fillSizeOffset=100, NoMakeSlotTwo=false:
  // PrepareCells fills view+100, then NewLineAtEnd allocates one extra row.
  let filled = 0, rows = 0;
  while (filled < f(viewHeight + 100) && rows * columns < total) {
    filled = f(filled + stride); rows++;
  }
  if (rows * columns < total) rows++;
  return { columns, total, poolRows: rows, cellHeight, spacing, stride, viewHeight,
    start: 0, end: Math.min(total, rows * columns), position: 0, previous: 0,
    velocity: 0, dragStart: 0, dragging: false, active: true };
}

export function counterCaseLoopAbsolute(state: CounterCaseLoopState) {
  return f(f(state.start / state.columns * state.stride) + state.position);
}

export function counterCaseLoopBounds(state: CounterCaseLoopState): CounterCaseLoopBounds {
  const rows = Math.ceil((state.end - state.start) / state.columns);
  const height = rows ? f(state.cellHeight * rows + state.spacing * (rows - 1)) : 0;
  const size = f(Math.max(height, state.viewHeight));
  return { min: f(state.position - size), max: state.position,
    viewMin: f(-state.viewHeight), viewMax: 0, viewSize: state.viewHeight };
}

export function counterCaseLoopOffset(bounds: CounterCaseLoopBounds, delta = 0) {
  const min = f(bounds.min + f(delta)), max = f(bounds.max + f(delta));
  // LoopScrollRect has no standard ScrollRect's 0.001 epsilon.
  return max < bounds.viewMax ? f(bounds.viewMax - max)
    : min > bounds.viewMin ? f(bounds.viewMin - min) : 0;
}

export function counterCaseLoopRubber(offset: number, viewSize: number) {
  return f((1 - 1 / (Math.abs(f(offset)) * f(0.55) / f(viewSize) + 1))
    * f(viewSize) * (offset >= 0 ? 1 : -1));
}

export function counterCaseLoopSetPosition(state: CounterCaseLoopState, position: number) {
  position = f(position);
  const difference = f(position - state.position);
  if (f(difference * difference) < f(9.99999944e-11)) return;
  state.position = position;
  const bounds = counterCaseLoopBounds(state);
  let shift = 0;
  if (bounds.viewMin < bounds.min && state.end < state.total) {
    state.start += state.columns;
    state.end = Math.min(state.total, state.start + state.poolRows * state.columns);
    shift = state.stride;
  } else if (bounds.viewMax > bounds.max && state.start >= state.columns) {
    state.start -= state.columns;
    state.end = Math.min(state.total, state.start + state.poolRows * state.columns);
    shift = -state.stride;
  }
  // UpdateItems moves exactly one row per SetContentAnchoredPosition call.
  // Its local relocation also adjusts the previous and pointer-start values.
  state.position = f(state.position - shift);
  state.previous = f(state.previous - shift);
  state.dragStart = f(state.dragStart - shift);
}

export function counterCaseLoopWheel(state: CounterCaseLoopState, ticks: number,
  bounds = counterCaseLoopBounds(state)) {
  if (!state.active) return;
  let next = f(state.position + f(f(ticks) * 150));
  const offset = counterCaseLoopOffset(bounds, f(next - state.position));
  next = f(next + offset);
  if (offset !== 0) next = f(next - counterCaseLoopRubber(offset, bounds.viewSize) * 0.5);
  state.dragging = true;
  counterCaseLoopSetPosition(state, next);
}

export function counterCaseLoopMove(state: CounterCaseLoopState, delta: number) {
  if (!state.active) return;
  state.dragging = false;
  counterCaseLoopSetPosition(state, f(state.position + f(delta)));
}

export function counterCaseLoopBeginDrag(state: CounterCaseLoopState) {
  state.dragStart = state.position; state.dragging = true;
}

export function counterCaseLoopDrag(state: CounterCaseLoopState, cursorDelta: number,
  bounds = counterCaseLoopBounds(state)) {
  if (!state.active) return;
  let next = f(state.dragStart + f(cursorDelta));
  const offset = counterCaseLoopOffset(bounds, f(next - state.position));
  next = f(next + offset);
  if (offset !== 0) next = f(next - counterCaseLoopRubber(offset, bounds.viewSize));
  counterCaseLoopSetPosition(state, next);
}

function smoothDamp(current: number, target: number, velocity: number, delta: number) {
  const omega = f(2 / f(0.1)), x = f(omega * delta);
  const exponential = f(1 / f(f(f(1 + x) + f(f(f(0.48) * x) * x))
    + f(f(f(f(0.235) * x) * x) * x)));
  const change = f(current - target), originalTarget = target;
  target = f(current - change);
  const temporary = f(f(velocity + f(omega * change)) * delta);
  velocity = f(f(velocity - f(omega * temporary)) * exponential);
  let position = f(target + f(f(change + temporary) * exponential));
  if ((f(originalTarget - current) > 0) === (position > originalTarget)) {
    position = originalTarget; velocity = f(f(position - originalTarget) / delta);
  }
  return { position, velocity };
}

export function stepCounterCaseLoop(state: CounterCaseLoopState, deltaTime: number,
  bounds = counterCaseLoopBounds(state)) {
  if (!state.active) return;
  const delta = f(deltaTime), offset = counterCaseLoopOffset(bounds);
  if (!state.dragging && (offset !== 0 || state.velocity !== 0)) {
    let next = state.position;
    if (offset !== 0) {
      const result = smoothDamp(state.position, f(state.position + offset), state.velocity, delta);
      next = result.position; state.velocity = result.velocity;
    } else {
      state.velocity = f(state.velocity * f(Math.pow(f(0.135), delta)));
      if (Math.abs(state.velocity) < 1) state.velocity = 0;
      next = f(next + f(state.velocity * delta));
    }
    if (f(state.velocity * state.velocity) >= f(9.99999944e-11)) counterCaseLoopSetPosition(state, next);
  }
  if (state.dragging && delta > 0) {
    const instantaneous = f(f(state.position - state.previous) / delta);
    const weight = f(Math.min(1, Math.max(0, f(delta * 10))));
    state.velocity = f(state.velocity + (instantaneous - state.velocity) * weight);
  }
  state.previous = state.position;
}
