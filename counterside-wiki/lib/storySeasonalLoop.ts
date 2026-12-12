// STV-CHR-067. Original SUB_03 LoopScrollRect: a persistent physical pool,
// centered/padded materialized Content, and one relocation per position write.
const f = Math.fround;
export const SEASONAL_LOOP_STRIDE = 150;
export const SEASONAL_LOOP_VIEW_DELTA = f(-601.482177734375);
export type SeasonalLoopState = {
  total: number; preparedViewHeight: number; poolSize: number;
  initialStartIndex: number; viewHeight: number; startIndex: number;
  activeSlots: number; anchoredY: number; previousY: number;
  dragStartY: number; velocity: number; dragging: boolean;
  poolOrder: number[]; cachedPool: number[]; active: boolean; repopulateNeeded: boolean;
};
export type SeasonalLoopPreparation = {
  viewHeight: number; firstPoolIndex: number; dragging: boolean; dragStartY: number;
  poolOrder?: number[]; cachedPool?: number[];
};

export function seasonalLoopPreparation(state: SeasonalLoopState): SeasonalLoopPreparation {
  return { viewHeight:state.preparedViewHeight,
    firstPoolIndex:state.poolOrder[0], poolOrder:[...state.poolOrder], cachedPool:[...state.cachedPool],
    dragging:state.dragging,dragStartY:state.dragStartY };
}

export function reopenSeasonalLoop(state: SeasonalLoopState, viewHeight: number) {
  const opened=prepareSeasonalLoop(viewHeight,state.total,state.preparedViewHeight);
  // SetIndexPosition/RefreshCells rebind current sibling order. They do not
  // recreate slots or re-register the existing ToggleGroup's physical pool.
  Object.assign(state,{viewHeight:opened.viewHeight,startIndex:opened.startIndex,
    initialStartIndex:opened.startIndex-state.poolOrder[0],
    activeSlots:Math.min(state.poolSize,state.total-opened.startIndex),
    active:true,anchoredY:0,previousY:0,velocity:0});
}

export function seasonalContentHeight(count: number) {
  return count > 0 ? 200 + count * 100 + (count - 1) * 50 : 0;
}

export function prepareSeasonalLoop(viewHeight: number, total: number,
  preparedViewHeight = viewHeight): SeasonalLoopState {
  viewHeight = f(viewHeight); preparedViewHeight = f(preparedViewHeight);
  // InitUI prepares with TotalCount=-1, UseHack=true, fillSizeOffset=100.
  // Open later sets TotalCount and uses CalculateRowCount's truncation.
  const poolSize = Math.ceil(f(preparedViewHeight + 100) / 150) + 1;
  const rows = Math.trunc(f(viewHeight / 150));
  const initialStartIndex = Math.max(0, rows ? total - rows : total - 1);
  return { total, preparedViewHeight, poolSize, initialStartIndex, viewHeight,
    startIndex: initialStartIndex, activeSlots: Math.min(poolSize, total - initialStartIndex),
    anchoredY: 0, previousY: 0, dragStartY: 0, velocity: 0, dragging: false,
    poolOrder:Array.from({length:poolSize},(_,i)=>i), cachedPool:[], active:true, repopulateNeeded:false };
}

export function resizeSeasonalLoop(state: SeasonalLoopState, viewHeight: number) {
  // OnRectTransformDimensionsChange -> SetDirty -> Rebuild(UpdateBounds false).
  // It never prepares/rebinds cells, clamps position, or clears velocity.
  state.viewHeight = f(viewHeight);
  state.previousY = state.anchoredY;
}

export function hideSeasonalLoop(state: SeasonalLoopState) {
  state.active=false;state.velocity=0;
}

export function unhideSeasonalLoop(state: SeasonalLoopState) {
  state.active=true;state.previousY=state.anchoredY;
}

export function requestSeasonalLoopRepopulate(state: SeasonalLoopState) {
  // UIManager.Update -> UIBase.OnScreenResolutionChanged (including inactive).
  // Active callers run the yield-null coroutine; OnEnable consumes hidden work.
  if (!state.active) state.repopulateNeeded=true;
}

export function repopulateSeasonalLoop(state: SeasonalLoopState) {
  // Seasonal.ReturnObject pushes/deactivates without detaching. RefreshCells
  // subsequently rebinds ALL Content children, including still-cached children.
  // Preserve that original behavior rather than shrinking/deduplicating the pool.
  state.cachedPool=[...state.poolOrder,...state.cachedPool];
  const wanted=Math.ceil(f(state.viewHeight+100)/150)+1;
  for(let i=0;i<wanted;i++) {
    if(state.cachedPool.length) state.cachedPool.shift();
    else state.poolOrder.push(state.poolSize++);
  }
  state.preparedViewHeight=state.viewHeight;
  state.startIndex=0;state.initialStartIndex=-state.poolOrder[0];
  state.activeSlots=Math.min(state.poolSize,state.total);
  state.anchoredY=0;state.velocity=0;state.repopulateNeeded=false;
  // PrepareCells leaves both drag start and previous position alone; LateUpdate
  // can therefore measure a real drag velocity across the reset.
}

export function seasonalLoopPoolIndexes(state: Pick<SeasonalLoopState, 'startIndex' | 'activeSlots'> & {poolOrder?:number[]},
  total: number, poolSize: number, initialStartIndex: number) {
  const result: Array<number | null> = Array.from({length:poolSize},()=>null);
  const first = ((state.startIndex-initialStartIndex)%poolSize+poolSize)%poolSize;
  for(let n=0;n<state.activeSlots && state.startIndex+n<total;n++) result[state.poolOrder?.[n] ?? (first+n)%poolSize]=state.startIndex+n;
  return result;
}

export function seasonalLoopBounds(state: SeasonalLoopState) {
  const height = seasonalContentHeight(state.activeSlots);
  const half = f(Math.max(height, state.viewHeight) / 2);
  return { min: f(state.anchoredY - half), max: f(state.anchoredY + half),
    viewMin: f(-state.viewHeight / 2), viewMax: f(state.viewHeight / 2), viewSize: state.viewHeight };
}

export function seasonalLoopOffset(state: SeasonalLoopState, delta = 0) {
  const b = seasonalLoopBounds(state);
  const min = f(b.min + f(delta)), max = f(b.max + f(delta));
  return max < b.viewMax ? f(b.viewMax - max) : min > b.viewMin ? f(b.viewMin - min) : 0;
}

function rubber(offset: number, size: number) {
  return f((1 - 1 / (Math.abs(f(offset)) * f(.55) / f(size) + 1))
    * f(size) * (offset >= 0 ? 1 : -1));
}

export function setSeasonalLoopPosition(state: SeasonalLoopState, position: number) {
  position = f(position);
  if (f(f(position - state.anchoredY) ** 2) < f(9.99999944e-11)) return;
  state.anchoredY = position;
  // UpdateItems tests the unexpanded generated Content bounds, and returns
  // from its first branch even if the last data index prevents relocation.
  const half = f(seasonalContentHeight(state.activeSlots) / 2);
  let shift = 0;
  if (f(-state.viewHeight / 2) < f(position - half)) {
    if (state.startIndex + state.activeSlots < state.total) {
      state.startIndex++;
      state.poolOrder.push(state.poolOrder.shift()!);
      shift = -150;
    }
  } else if (f(state.viewHeight / 2) > f(position + half) && state.startIndex > 0) {
    state.startIndex--;
    state.poolOrder.unshift(state.poolOrder.pop()!);
    if (state.activeSlots < state.poolSize) state.activeSlots++;
    shift = 150;
  }
  state.anchoredY = f(state.anchoredY + shift);
  state.previousY = f(state.previousY + shift);
  state.dragStartY = f(state.dragStartY + shift);
}

export function wheelSeasonalLoop(state: SeasonalLoopState, ticks: number) {
  let position = f(state.anchoredY + f(f(ticks) * 150));
  const offset = seasonalLoopOffset(state, f(position - state.anchoredY));
  position = f(position + offset);
  if (offset !== 0) position = f(position - rubber(offset, state.viewHeight) * .5);
  state.dragging = true;
  setSeasonalLoopPosition(state, position);
}

export function moveSeasonalLoop(state: SeasonalLoopState, delta = 0) {
  state.dragging = false;
  setSeasonalLoopPosition(state, f(state.anchoredY + f(delta)));
}

export function beginSeasonalLoopDrag(state: SeasonalLoopState) {
  state.dragStartY = state.anchoredY; state.dragging = true;
}

export function dragSeasonalLoop(state: SeasonalLoopState, cursorDelta: number) {
  let position = f(state.dragStartY + f(cursorDelta));
  const offset = seasonalLoopOffset(state, f(position - state.anchoredY));
  position = f(position + offset);
  if (offset !== 0) position = f(position - rubber(offset, state.viewHeight));
  setSeasonalLoopPosition(state, position);
}

function smoothDamp(current: number, target: number, velocity: number, delta: number) {
  const omega = f(2 / f(.1)), x = f(omega * delta);
  const exponential = f(1 / f(f(f(1 + x) + f(f(f(.48) * x) * x))
    + f(f(f(f(.235) * x) * x) * x)));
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

export function stepSeasonalLoop(state: SeasonalLoopState, deltaTime: number) {
  if (!state.active) return;
  const delta = f(deltaTime), offset = seasonalLoopOffset(state);
  if (!state.dragging && (offset !== 0 || state.velocity !== 0)) {
    let position = state.anchoredY;
    if (offset !== 0) {
      const result = smoothDamp(position, f(position + offset), state.velocity, delta);
      position = result.position; state.velocity = result.velocity;
    } else {
      state.velocity = f(state.velocity * f(Math.pow(f(.135), delta)));
      if (Math.abs(state.velocity) < 1) state.velocity = 0;
      position = f(position + f(state.velocity * delta));
    }
    if (f(state.velocity * state.velocity) >= f(9.99999944e-11)) setSeasonalLoopPosition(state, position);
  }
  if (state.dragging && delta > 0) {
    const instantaneous = f(f(state.anchoredY - state.previousY) / delta);
    const weight = f(Math.min(1, Math.max(0, f(delta * 10))));
    state.velocity = f(state.velocity + (instantaneous - state.velocity) * weight);
  }
  state.previousY = state.anchoredY;
}
