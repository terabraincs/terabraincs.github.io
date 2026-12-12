import { getStoryLiveStyle } from "./storyLiveStyle";
import { rasterSwordNativeText } from "./swordTrainingNativeTextRaster";
import { getStoryRelatedText, storyRelatedTextCatalog, storyRelatedTextRects, type StoryRelatedTextRole } from "./storyRelatedText";

const observers = new Set<() => void>();
let frame = 0;
const tick = () => {
  for (const update of observers) update();
  frame = observers.size ? requestAnimationFrame(tick) : 0;
};

/** STV-CHR-073: retain source-local glyphs and paint device-pixel tiles outside
 * transformed HTML groups, so resize/press does not resample finished text. */
export function mountStoryRelatedText(root: HTMLElement, role: StoryRelatedTextRole, value: string) {
  const sample = getStoryRelatedText(role, value);
  if (!sample) { root.dataset.storyRelatedTextStatus = "uncaptured"; return () => {}; }
  const host = root.closest<HTMLElement>("[data-story-chronicle-detail-surface], [data-story-seasonal-viewer]");
  if (!host || !root.parentElement) throw new Error("Related text owner missing");
  const parent = root.parentElement, source = storyRelatedTextRects[role];
  const xs = sample.meshes.flatMap(mesh => mesh.positions.filter((_, i) => i % 2 === 0));
  const ys = sample.meshes.flatMap(mesh => mesh.positions.filter((_, i) => i % 2 === 1));
  const minX = Math.min(0, ...xs), maxX = Math.max(source.width, ...xs);
  const minY = Math.min(-source.height * .5, ...ys), maxY = Math.max(source.height * .5, ...ys);
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true"); canvas.dataset.storyRelatedTextPixels = "STV-CHR-073";
  canvas.style.cssText = "position:fixed;left:0;top:0;z-index:6;transform-origin:0 0;pointer-events:none";
  host.append(canvas);
  let disposed = false, signature = "", generation = 0;
  const fail = (error: unknown) => {
    if (disposed) return;
    root.dataset.storyRelatedTextStatus = "error"; root.style.removeProperty("color");
    observers.delete(update); canvas.style.display = "none"; console.error("STV-CHR-073", error);
  };
  // STV-PERF-012: position/alpha can change while glyph raster inputs stay exact.
  let contentPose: readonly number[] | null = null;
  const update = () => {
    if (disposed) return;
    try {
      if (!root.isConnected || !root.getClientRects().length) { canvas.style.display = "none"; return; }
      const box = parent.getBoundingClientRect(), sx = box.width / 430, sy = box.height / source.parentHeight;
      if (!(sx > 0 && sy > 0)) { canvas.style.display = "none"; return; }
      const ratio = devicePixelRatio, left = box.x + source.left * sx, top = box.y + source.top * sy;
      const x = Math.floor((left + minX * sx) * ratio);
      const y = Math.floor((top + (source.height * .5 - maxY) * sy) * ratio);
      const w = Math.ceil((left + maxX * sx) * ratio) - x;
      const h = Math.ceil((top + (source.height * .5 - minY) * sy) * ratio) - y;
      let alpha = 1;
      for (let node: HTMLElement | null = root; node && node !== host; node = node.parentElement) alpha *= Number(getStoryLiveStyle(node).opacity);
      const next = [x, y, w, h, sx, sy, left, top, ratio, alpha].join();
      canvas.style.display = "block";
      if (next === signature) return;
      signature = next;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      canvas.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${x / ratio},${y / ratio})`;
      canvas.style.opacity = String(alpha);
      const viewport = root.closest<HTMLElement>('[role="list"]')?.getBoundingClientRect();
      canvas.style.clipPath = viewport ? `inset(${Math.max(0, viewport.top * ratio - y)}px ${Math.max(0, x + w - viewport.right * ratio)}px ${Math.max(0, y + h - viewport.bottom * ratio)}px ${Math.max(0, viewport.left * ratio - x)}px)` : "none";
      // Convert the integral framebuffer tile back into the source Y-up rect.
      // The HTML marker's 1/64px rounding does not choose glyph placement.
      const rect = [(x / ratio - left) / sx,
        source.height * .5 - ((y + h) / ratio - top) / sy, w / (sx * ratio), h / (sy * ratio)] as const;
      const nextContent = [w, h, ...rect];
      if (!contentPose || nextContent.some((value, index) => !Object.is(value, contentPose![index]))) {
        contentPose = nextContent;
        const current = ++generation;
        void rasterSwordNativeText(canvas, storyRelatedTextCatalog, sample.meshes, rect, w, h,
          () => !disposed && generation === current).then(() => {
          if (disposed || generation !== current) return;
          root.style.color = "transparent";
          root.dataset.storyRelatedTextStatus = "ready";
          root.dataset.storyRelatedTextFontSize = String(sample.fontSize);
          root.dataset.storyRelatedTextRect = JSON.stringify(rect);
          canvas.dataset.storyRelatedTextSample = sample.id;
        }).catch(fail);
      }
    } catch (error) { fail(error); }
  };
  root.dataset.storyRelatedTextStatus = "pending";
  observers.add(update); update(); if (!frame && observers.size) frame = requestAnimationFrame(tick);
  return () => {
    disposed = true; generation++; observers.delete(update); canvas.remove(); root.style.removeProperty("color");
    if (!observers.size && frame) { cancelAnimationFrame(frame); frame = 0; }
  };
}
