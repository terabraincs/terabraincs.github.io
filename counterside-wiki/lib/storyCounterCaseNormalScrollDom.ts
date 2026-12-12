// STV-MAP-098: keep normal ScrollRect's float position separate from the DOM
// scrollTop backing store. LoopScrollRect and other viewers use native DOM IO.
const entries = new WeakMap<HTMLElement, NormalEntry>();
type NormalEntry = {
  node: HTMLElement; active: boolean; scale: number; logical: number;
  position: number; rubber: number; backing: number; top: number;
};

export function getCounterCaseScrollPosition(node: HTMLElement) {
  return entries.get(node)?.position ?? node.scrollTop;
}

function paint(entry: NormalEntry) {
  if (!entry.active) return;
  entry.node.scrollTop = entry.position;
  entry.backing = entry.node.scrollTop;
  entry.node.style.setProperty("--story-countercase-scroll-pixel-y",
    `${entry.backing - entry.position}px`);
}

export function setCounterCaseScrollPosition(node: HTMLElement, position: number) {
  const entry = entries.get(node);
  if (!entry) { node.scrollTop = position; return; }
  if (!entry.active) return;
  entry.position = position;
  entry.logical = Math.fround((position - entry.rubber) / entry.scale);
  paint(entry);
}

export function recordCounterCaseScrollRubber(node: HTMLElement, rubber: number) {
  const entry = entries.get(node);
  if (!entry || !entry.active) return;
  entry.rubber = rubber;
  entry.logical = Math.fround((entry.position - rubber) / entry.scale);
}

export function getCounterCaseScrollVisualPosition(node: HTMLElement, rubber = 0) {
  const entry = entries.get(node);
  return entry ? entry.logical * entry.scale : node.scrollTop - rubber;
}

export function getCounterCaseNormalScrollMaximum(node: HTMLElement) {
  const content = node.firstElementChild as HTMLElement | null;
  return Math.max(0, (content?.getBoundingClientRect().height ?? node.scrollHeight)
    - node.getBoundingClientRect().height);
}

export type CounterCaseNormalGeometryChange = {
  node: HTMLElement; position: number; rubber: number; scaleRatio: number;
  previousFrameTime: number; external: boolean;
  previousViewTop: number; viewTop: number;
};

export function mountCounterCaseNormalScrollGeometry(
  getScale: (node: HTMLElement) => number,
  changed: (change: CounterCaseNormalGeometryChange) => void,
) {
  let entry: NormalEntry | null = null, observer: ResizeObserver | null = null;
  let previousFrameTime = performance.now(), frame = 0;
  let dimensions = "", savedPixel = "";
  const measure = () => {
    if (!entry?.active) return "";
    const view = entry.node.getBoundingClientRect();
    const content = entry.node.firstElementChild?.getBoundingClientRect();
    return `${view.x}/${view.y}/${view.width}/${view.height}/${content?.width}/${content?.height}`;
  };
  const renderLogical = () => {
    if (!entry?.active) return;
    const visual = entry.logical * entry.scale;
    entry.position = Math.min(getCounterCaseNormalScrollMaximum(entry.node), Math.max(0, visual));
    entry.rubber = entry.position - visual;
    paint(entry);
  };
  const geometry = () => {
    if (!entry) return;
    const scale = getScale(entry.node);
    if (!entry.active) { entry.scale = scale; return; }
    const next = measure();
    if (next === dimensions && scale === entry.scale) return;
    const ratio = scale / entry.scale;
    const previousViewTop = entry.top;
    entry.top = entry.node.getBoundingClientRect().top;
    entry.scale = scale; dimensions = next; renderLogical();
    changed({ node: entry.node, position: entry.position, rubber: entry.rubber,
      scaleRatio: ratio, previousFrameTime, external: false, previousViewTop, viewTop: entry.top });
  };
  const onScroll = () => {
    if (!entry?.active) return;
    if (measure() !== dimensions || getScale(entry.node) !== entry.scale) {
      geometry(); return;
    }
    const backing = entry.node.scrollTop;
    if (backing === entry.backing) return;
    // Browser focus/scroll APIs can change the backing store without passing
    // through the Reader's wheel/drag/hotkey handlers. Keep that input real.
    entry.position = backing; entry.backing = backing;
    entry.logical = Math.fround((backing - entry.rubber) / entry.scale);
    paint(entry);
    changed({ node: entry.node, position: entry.position, rubber: entry.rubber,
      scaleRatio: 1, previousFrameTime, external: true, previousViewTop: entry.top, viewTop: entry.top });
  };
  const clock = (time: number) => {
    previousFrameTime = time;
    frame = requestAnimationFrame(clock);
  };
  const detach = () => {
    if (!entry) return;
    observer?.disconnect(); observer = null;
    window.removeEventListener("resize", geometry);
    entry.node.removeEventListener("scroll", onScroll);
    entry.node.style.setProperty("--story-countercase-scroll-pixel-y", savedPixel);
    entries.delete(entry.node); entry = null;
    cancelAnimationFrame(frame); frame = 0;
  };
  return {
    sync(node: HTMLElement | null, active: boolean) {
      if (entry?.node !== node) {
        detach();
        if (node) {
          entry = { node, active, scale: getScale(node), logical: 0,
            position: 0, rubber: 0, backing: node.scrollTop, top: node.getBoundingClientRect().top };
          entries.set(node, entry);
          savedPixel = node.style.getPropertyValue("--story-countercase-scroll-pixel-y");
          observer = new ResizeObserver(geometry);
          observer.observe(node); if (node.firstElementChild) observer.observe(node.firstElementChild);
          node.addEventListener("scroll", onScroll);
          window.addEventListener("resize", geometry);
          previousFrameTime = performance.now(); frame = requestAnimationFrame(clock);
          dimensions = measure(); renderLogical();
        }
      }
      if (!entry) return;
      if (active !== entry.active) {
        entry.active = active; entry.scale = getScale(entry.node);
        if (active) { entry.top = entry.node.getBoundingClientRect().top; dimensions = measure(); renderLogical(); }
      } else geometry();
    },
    previousFrameTime: () => previousFrameTime,
    dispose: detach,
  };
}
