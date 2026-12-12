// STV-MAP-091: one LateUpdate owner for the episode50 employee Loop only.
import {
  prepareCounterCaseLoop, counterCaseLoopAbsolute, counterCaseLoopWheel,
  counterCaseLoopMove, counterCaseLoopBeginDrag, counterCaseLoopDrag,
  counterCaseLoopBounds, counterCaseLoopOffset, stepCounterCaseLoop,
  type CounterCaseLoopState,
} from "./storyCounterCaseLoopScroll.ts";
import type { getCounterCaseActGrid } from "./storyCounterCaseActGrid.ts";

type Grid = ReturnType<typeof getCounterCaseActGrid> & { revision: number };
type Entry = { node: HTMLElement; grid: Grid; state: CounterCaseLoopState;
  position: number; rubber: number; backing: number; frame: number; time: number;
  generated: string; pointer: boolean };
const entries = new WeakMap<HTMLElement, Entry>();
export const readCounterCaseLoopVisual = (node: HTMLElement) => {
  const entry = entries.get(node);
  return entry ? counterCaseLoopAbsolute(entry.state) * entry.grid.scale : undefined;
};
export const readCounterCaseLoopPosition = (node: HTMLElement) => entries.get(node)?.position;
const now = () => Number(document.timeline.currentTime ?? performance.now());

export function mountCounterCaseLoopScroll(changed: (node: HTMLElement, detail: {
  rubber: number; velocity: number; dragging: boolean;
}) => void) {
  let entry: Entry | null = null;
  const snapshot = () => entry ? { ...entry.state,
    absolute: counterCaseLoopAbsolute(entry.state), scale: entry.grid.scale } : null;
  const publish = (kind: string, before: ReturnType<typeof snapshot>, input?: number) => {
    if (!entry) return;
    const { node, state, grid } = entry;
    const visual = counterCaseLoopAbsolute(state) * grid.scale;
    const maximum = Math.max(0, grid.contentHeight * grid.scale - node.getBoundingClientRect().height);
    entry.position = Math.min(maximum, Math.max(0, visual));
    entry.rubber = entry.position - visual;
    if (state.active) {
      node.scrollTop = entry.position; entry.backing = node.scrollTop;
      node.style.setProperty("--story-countercase-scroll-rubber-y", `${entry.rubber}px`);
      node.style.setProperty("--story-countercase-scroll-pixel-y", `${entry.backing - entry.position}px`);
      const generated = `${state.start}/${state.end}`;
      if (generated !== entry.generated) {
        entry.generated = generated;
        for (const card of node.querySelectorAll<HTMLElement>("[data-story-countercase-grid-index]")) {
          const index = Number(card.dataset.storyCountercaseGridIndex);
          card.style.visibility = index >= state.start && index < state.end ? "" : "hidden";
        }
      }
    }
    const offset = counterCaseLoopOffset(counterCaseLoopBounds(state));
    Object.assign(node.dataset, {
      storyCountercaseLoop: "STV-MAP-091", storyCountercaseLoopStart: String(state.start),
      storyCountercaseLoopEnd: String(state.end), storyCountercaseLoopLocal: String(state.position),
      storyCountercaseLoopAbsolute: String(counterCaseLoopAbsolute(state)),
      storyCountercaseScrollRubberY: String(entry.rubber),
      storyCountercaseScrollVelocity: String(state.velocity * grid.scale),
      storyCountercaseScrollMotion: !state.active ? "inactive" : state.dragging
        ? entry.pointer ? "drag" : "wheel-dragging"
        : offset !== 0 ? "spring" : state.velocity !== 0 ? "inertia" : "idle",
    });
    changed(node, { rubber: entry.rubber, velocity: state.velocity * grid.scale, dragging: state.dragging });
    node.dispatchEvent(new CustomEvent("story-countercase-loop-scroll-snapshot", {
      bubbles: true, detail: { kind, before, after: snapshot(), input },
    }));
  };
  const update = (time: number) => {
    if (!entry?.state.active) return;
    const before = snapshot(), delta = Math.max(0, (time - entry.time) / 1000);
    entry.time = time;
    stepCounterCaseLoop(entry.state, delta);
    publish("frame", before, delta);
    entry.frame = requestAnimationFrame(update);
  };
  const schedule = () => {
    if (entry?.state.active && !entry.frame) {
      entry.time = now(); entry.frame = requestAnimationFrame(update);
    }
  };
  const setActive = (active: boolean) => {
    if (!entry || entry.state.active === active) return;
    const before = snapshot(); entry.state.active = active;
    if (!active) {
      cancelAnimationFrame(entry.frame); entry.frame = 0;
      entry.state.velocity = 0; entry.pointer = false;
    }
    publish(active ? "unhide" : "hide", before); schedule();
  };
  const sync = (node: HTMLElement | null, grid: Grid, active: boolean) => {
    if (!node) { setActive(false); return; }
    if (!entry || entry.node !== node) {
      if (entry) { setActive(false); entries.delete(entry.node); }
      entry = { node, grid, state: prepareCounterCaseLoop({ columns: grid.columns, total: grid.count,
        viewHeight: Math.fround(grid.logicalHeight - Math.fround(240.4)), cellHeight: grid.cellHeight, spacing: grid.spacingY }),
        position: 0, rubber: 0, backing: 0, frame: 0, time: now(), generated: "", pointer: false };
      entry.state.active = active; entries.set(node, entry); publish("prepare", null); schedule();
    } else if (entry.grid.revision !== grid.revision || entry.grid.columns !== grid.columns
      || entry.grid.logicalHeight !== grid.logicalHeight || entry.grid.count !== grid.count) {
      const before = snapshot(), old = entry.state;
      entry.grid = grid;
      entry.state = { ...prepareCounterCaseLoop({ columns: grid.columns, total: grid.count,
        viewHeight: Math.fround(grid.logicalHeight - Math.fround(240.4)), cellHeight: grid.cellHeight, spacing: grid.spacingY }),
        previous: old.previous, dragStart: old.dragStart, dragging: old.dragging, active: old.active };
      entry.generated = "";
      node.dataset.storyCountercaseGridRepopulate = String(grid.revision);
      publish("repopulate", before);
    } else entry.grid = grid;
    setActive(active);
  };
  const act = (kind: string, input: number | undefined, run: (state: CounterCaseLoopState) => void) => {
    if (!entry?.state.active) return;
    const before = snapshot(); run(entry.state); publish(kind, before, input); schedule();
  };
  return {
    sync, owns: (node: HTMLElement) => entry?.node === node,
    wheel: (ticks: number) => act("wheel", ticks, state => counterCaseLoopWheel(state, ticks)),
    move: (delta: number) => act("move", delta, state => counterCaseLoopMove(state, delta)),
    initializeDrag: () => act("initialize", undefined, state => { state.velocity = 0; }),
    beginDrag: () => { if (entry) entry.pointer = true; act("begin", undefined, counterCaseLoopBeginDrag); },
    drag: (delta: number) => act("drag", delta, state => counterCaseLoopDrag(state, delta)),
    endDrag: () => { if (entry) entry.pointer = false; act("end", undefined, state => { state.dragging = false; }); },
    snapshot,
    dispose: () => {
      if (!entry) return;
      setActive(false); entries.delete(entry.node); entry = null;
    },
  };
}
