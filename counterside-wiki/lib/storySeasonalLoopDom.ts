// STV-CHR-067. The episode list owns this source LoopScroll instance. Related
// lists and every other viewer retain their existing input/physics owners.
import { storySessionStorage as sessionStorage } from "./storySessionStorage.ts";
import {
  prepareSeasonalLoop, resizeSeasonalLoop, seasonalContentHeight,
  seasonalLoopOffset, wheelSeasonalLoop, beginSeasonalLoopDrag,
  dragSeasonalLoop, stepSeasonalLoop, type SeasonalLoopState, type SeasonalLoopPreparation,
  repopulateSeasonalLoop,
} from './storySeasonalLoop.ts';

export type SeasonalLoopScreen = {width:number;height:number;orientation:number};
export const seasonalLoopScreen = (): SeasonalLoopScreen => ({width:innerWidth,height:innerHeight,
  orientation:window.screen.orientation?.angle ?? 0});
const sameScreen=(a:SeasonalLoopScreen,b:SeasonalLoopScreen)=>a.width===b.width&&a.height===b.height&&a.orientation===b.orientation;
export type SeasonalLoopRestore = {
  episodeLoopStartIndex: number; episodeLoopActiveSlots: number;
  episodeLoopAnchoredY: number; episodeScrollRubberY: number;
  episodeLoopPreparedViewHeight?: number; episodeLoopInitialStartIndex?: number;
  episodeLoopDragging?: boolean;
  episodeLoopDragStartY?: number;
  episodeLoopPoolOrder?: number[]; episodeLoopCachedPool?: number[];
  episodeLoopScreen?: SeasonalLoopScreen; episodeLoopRepopulateNeeded?: boolean;
};
export type SeasonalLoopSnapshot = {
  state: SeasonalLoopState; scrollTop: number; kind: string; screen: SeasonalLoopScreen;
};
const mounted = new WeakMap<HTMLElement, () => SeasonalLoopSnapshot>();
export const readSeasonalLoop = (node: HTMLElement) => mounted.get(node)?.();

// Reader represents a hidden Seasonal UI that remains in UIManager's stack.
// Record every resolution event, even if the user restores the original size.
export function watchSeasonalLoopHiddenResize(storageKey: string) {
  const update=()=>{
    const raw=sessionStorage.getItem(storageKey);if(!raw)return;
    try {
      const saved=JSON.parse(raw) as SeasonalLoopRestore;
      if(saved.episodeLoopScreen&&!sameScreen(saved.episodeLoopScreen,seasonalLoopScreen())) {
        saved.episodeLoopRepopulateNeeded=true;
        sessionStorage.setItem(storageKey,JSON.stringify(saved));
      }
    } catch { /* The existing return parser owns malformed/stale payloads. */ }
  };
  update();window.addEventListener('resize',update);window.addEventListener('orientationchange',update);
  return ()=>{window.removeEventListener('resize',update);window.removeEventListener('orientationchange',update);};
}

export function mountSeasonalLoop(node: HTMLElement, viewHeight: number,
  total: number, restore?: SeasonalLoopRestore | null, prepared?: SeasonalLoopPreparation) {
  const state = prepareSeasonalLoop(viewHeight, total, restore?.episodeLoopPreparedViewHeight ?? prepared?.viewHeight);
  let screen=seasonalLoopScreen();
  const savedOrder=restore?.episodeLoopPoolOrder ?? prepared?.poolOrder;
  if(savedOrder){state.poolOrder=[...savedOrder];state.poolSize=savedOrder.length;}
  state.cachedPool=[...(restore?.episodeLoopCachedPool ?? prepared?.cachedPool ?? [])];
  state.activeSlots=Math.min(state.poolSize,total-state.startIndex);
  if (!restore && prepared) {
    state.initialStartIndex=state.startIndex-prepared.firstPoolIndex;
    state.dragging=prepared.dragging;state.dragStartY=prepared.dragStartY;
  }
  if (restore) {
    state.initialStartIndex = restore.episodeLoopInitialStartIndex ?? state.initialStartIndex;
    state.startIndex = restore.episodeLoopStartIndex;
    state.activeSlots = Math.min(state.poolSize, restore.episodeLoopActiveSlots, total - state.startIndex);
    state.anchoredY = Math.fround(restore.episodeLoopAnchoredY -
      (restore.episodeLoopPreparedViewHeight === undefined ? restore.episodeScrollRubberY : 0));
    state.previousY = state.anchoredY; state.dragStartY = restore.episodeLoopDragStartY ?? state.anchoredY;
    // LoopScrollRect.OnDisable clears velocity; UnHide does not reposition it.
    state.dragging = restore.episodeLoopDragging ?? false;
    state.repopulateNeeded=Boolean(restore.episodeLoopRepopulateNeeded ||
      (restore.episodeLoopScreen&&!sameScreen(restore.episodeLoopScreen,screen)));
    if(!savedOrder){const first=((state.startIndex-state.initialStartIndex)%state.poolSize+state.poolSize)%state.poolSize;
      state.poolOrder=Array.from({length:state.poolSize},(_,i)=>(first+i)%state.poolSize);}
  }
  let repopulates=state.repopulateNeeded?[1]:[];
  let disposed = false, frame = 0, time = performance.now(), lastPose = '';
  let pointer: {id:number; x:number; y:number; beginY:number; dragging:boolean} | null = null;
  let suppressClick = false, clickTimer = 0;
  const copy=():SeasonalLoopState=>({...state,poolOrder:[...state.poolOrder],cachedPool:[...state.cachedPool]});
  const snapshot = (kind = 'read'): SeasonalLoopSnapshot => ({state:copy(),scrollTop:node.scrollTop,kind,screen:{...screen}});
  const localY = (clientY: number) => {
    const box = node.getBoundingClientRect();
    return ((box.top + box.bottom) / 2 - clientY) * state.viewHeight / box.height;
  };
  const publish = (kind: string, before: SeasonalLoopState | null, input?: number) => {
    if (disposed) return;
    const visual = (seasonalContentHeight(state.activeSlots) - state.viewHeight) / 2
      + state.startIndex * 150 + state.anchoredY;
    node.scrollTop = Math.min(Math.max(0, node.scrollHeight - node.clientHeight), Math.max(0, visual));
    // Native anchoredY already contains elastic displacement. Applying the old
    // CSS rubber transform as well would move the same Content twice.
    node.style.setProperty('--story-seasonal-rubber-y', '0px');
    const offset = seasonalLoopOffset(state);
    Object.assign(node.dataset, {
      storySeasonalNativeLoop:'STV-CHR-067', storySeasonalLoopStart:String(state.startIndex),
      storySeasonalLoopActive:String(state.activeSlots), storySeasonalLoopAnchoredY:String(state.anchoredY),
      storySeasonalLoopPreparedViewHeight:String(state.preparedViewHeight),
      storySeasonalLoopPhysicalPool:String(state.poolSize), storySeasonalScrollRubberY:String(offset),
      storySeasonalLoopPoolOrder:state.poolOrder.join(','),
      storySeasonalLoopCache:state.cachedPool.join(','),storySeasonalLoopRepopulateNeeded:String(state.repopulateNeeded),
      storyUnityScrollrectVelocity:String(state.velocity),
      storyUnityScrollrectPointerPhase:pointer?.dragging ? 'dragging' : pointer ? 'pending' : 'idle',
      storySeasonalScrollMotion:state.dragging ? pointer?.dragging ? 'dragging' : 'wheel-dragging'
        : offset ? 'elastic' : state.velocity ? 'inertia' : 'idle',
    });
    const pose = [state.viewHeight,state.startIndex,state.activeSlots,state.anchoredY,
      node.scrollTop,state.poolSize,state.initialStartIndex,state.poolOrder.join(',')].join('/');
    if (pose !== lastPose || kind !== 'frame') {
      lastPose = pose;
      node.dispatchEvent(new CustomEvent('story-seasonal-loop-pose', {detail:snapshot(kind)}));
    }
    node.dispatchEvent(new CustomEvent('story-seasonal-loop-trace', {
      detail:{kind,before,after:copy(),input,scrollTop:node.scrollTop},
    }));
  };
  const update = (now: number) => {
    if (disposed) return;
    const pending=repopulates;repopulates=[];
    for(const delay of pending){
      if(delay>0)repopulates.push(delay-1);
      else{const before=copy();repopulateSeasonalLoop(state);publish('repopulate',before);}
    }
    const before = copy(), delta = Math.max(0,(now-time)/1000); time = now;
    stepSeasonalLoop(state,delta); publish('frame',before,delta);
    frame = requestAnimationFrame(update);
  };
  const wheel = (event: WheelEvent) => {
    event.preventDefault(); const before = copy();
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    const ticks = (horizontal ? event.deltaX : event.deltaY) / (event.deltaMode === 0 ? 120 : 1);
    wheelSeasonalLoop(state,ticks);
    node.dataset.storySeasonalScrollWheelAxis = horizontal ? 'horizontal' : 'vertical';
    node.dataset.storySeasonalScrollWheelDelta = String(ticks);
    publish('wheel',before,ticks);
  };
  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (clickTimer) { clearTimeout(clickTimer); clickTimer = 0; }
    suppressClick = false; const before = copy(); state.velocity = 0;
    pointer = {id:event.pointerId,x:event.clientX,y:event.clientY,beginY:0,dragging:false};
    publish('initialize',before);
  };
  const move = (event: PointerEvent) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const before = copy();
    if (!pointer.dragging) {
      if (Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y) < 50) return;
      pointer.dragging = true; pointer.beginY = localY(event.clientY);
      beginSeasonalLoopDrag(state); suppressClick = true;
      try { node.setPointerCapture(event.pointerId); } catch { /* Pointer already released. */ }
      node.dataset.storyUnityScrollrectLastBeginDistance = String(Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y));
      publish('begin',before); event.preventDefault(); return;
    }
    event.preventDefault(); const delta = localY(event.clientY) - pointer.beginY;
    dragSeasonalLoop(state,delta); publish('drag',before,delta);
  };
  const finish = (event: PointerEvent) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    const before = copy(), dragged = pointer.dragging; pointer = null;
    try { if (node.hasPointerCapture(event.pointerId)) node.releasePointerCapture(event.pointerId); } catch { /* Detached pointer. */ }
    if (dragged) {
      state.dragging = false;
      node.dataset.storyUnityScrollrectLastPointer = 'dragged';
      clickTimer = window.setTimeout(() => {suppressClick=false;clickTimer=0;},0);
    } else node.dataset.storyUnityScrollrectLastPointer = 'click';
    publish('end',before);
  };
  const click = (event: MouseEvent) => {
    if (!suppressClick) return;
    suppressClick=false; event.preventDefault(); event.stopPropagation();
    node.dataset.storyUnityScrollrectClick='drag-suppressed';
  };
  const dragStart = (event: DragEvent) => event.preventDefault();
  mounted.set(node,snapshot);
  node.addEventListener('wheel',wheel,{passive:false});
  node.addEventListener('pointerdown',down);
  node.addEventListener('click',click,true); node.addEventListener('dragstart',dragStart);
  window.addEventListener('pointermove',move,{capture:true,passive:false});
  window.addEventListener('pointerup',finish,true); window.addEventListener('pointercancel',finish,true);
  publish(restore?'unhide':'prepare',null); frame=requestAnimationFrame(update);
  return {
    snapshot,
    resize(next: number, nextScreen=seasonalLoopScreen()) {
      if (state.viewHeight === Math.fround(next)&&sameScreen(screen,nextScreen)) return;
      const before=copy();resizeSeasonalLoop(state,next);screen={...nextScreen};repopulates.push(1);
      publish('resize',before);
    },
    dispose() {
      disposed=true;state.velocity=0;cancelAnimationFrame(frame);if(clickTimer)clearTimeout(clickTimer);
      if(pointer&&node.hasPointerCapture(pointer.id))try{node.releasePointerCapture(pointer.id);}catch{/* Detached pointer. */}
      mounted.delete(node);node.removeEventListener('wheel',wheel);node.removeEventListener('pointerdown',down);
      node.removeEventListener('click',click,true);node.removeEventListener('dragstart',dragStart);
      window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',finish,true);window.removeEventListener('pointercancel',finish,true);
    },
  };
}
