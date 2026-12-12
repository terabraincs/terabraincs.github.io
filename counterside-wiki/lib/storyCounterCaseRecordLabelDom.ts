import { setCloudflareImageSource } from "@/lib/cloudflareCatalogImages";
import { getStoryLiveStyle } from "./storyLiveStyle";
// STV-MAP-089: four original glyph quads sampled once into final device pixels.
// A CSS/SVG intermediate image can snap/resample the native fractional phase.
import type { getCounterCaseRecordLabel } from "./storyCounterCaseRecordLabel.ts";

type Layout = ReturnType<typeof getCounterCaseRecordLabel>;
const images = new Map<string, Promise<HTMLImageElement>>();
function atlas(href: string) {
  let pending = images.get(href);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Original record label image unavailable: ${href}`));
      void setCloudflareImageSource(image, href);
    });
    images.set(href, pending);
  }
  return pending;
}

export function mountCounterCaseRecordLabel(
  element: HTMLElement, canvas: HTMLCanvasElement, portal: HTMLElement, layout: Layout,
) {
  let stopped = false, frame = 0, image: HTMLImageElement | null = null, lastKey = "";
  canvas.style.display = "none";
  canvas.dataset.storyCountercaseLabelRasterReady = "false";
  if (layout.sample) {
    void atlas(layout.sample.image.href).then(value => { image = value; }).catch(error => {
      if (!stopped) canvas.dataset.storyCountercaseLabelRasterError = String(error);
    });
  }
  const update = () => {
    if (stopped) return;
    frame = requestAnimationFrame(update);
    if (!element.isConnected || !portal.isConnected || !element.getClientRects().length) {
      canvas.style.display = "none"; return;
    }
    if (!layout.sample) {
      canvas.style.display = "none";
      canvas.dataset.storyCountercaseLabelRasterReady = "true"; return;
    }
    if (!image) return;
    const rectangle = element.getBoundingClientRect();
    if (rectangle.width <= 0 || rectangle.height <= 0) { canvas.style.display = "none"; return; }
    const dpr = window.devicePixelRatio || 1;
    const unit = Number.parseFloat(getStoryLiveStyle(element).fontSize) / 36;
    let sx = 1, sy = 1, opacity = 1, visible = true, belowPortal = true;
    const clip = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    for (let node: HTMLElement | null = element; node; node = node.parentElement) {
      const style = getStoryLiveStyle(node);
      // MAP-093 paints each record background before that record's foreground.
      // Keep this existing viewport portal in the same source sibling layer.
      if (node.hasAttribute("data-story-countercase-stage-index") && style.zIndex !== "auto") {
        canvas.style.zIndex = style.zIndex;
      }
      if (node === portal) belowPortal = false;
      // Common portal ancestors already apply their opacity in the browser.
      // Apply only the record/button branch, per original glyph draw.
      if (belowPortal) opacity *= Number(style.opacity);
      if (style.display === "none" || style.visibility === "hidden") visible = false;
      if (style.transform !== "none") {
        const matrix = new DOMMatrix(style.transform);
        if (Math.abs(matrix.b) > 1e-6 || Math.abs(matrix.c) > 1e-6 || matrix.a <= 0 || matrix.d <= 0) {
          canvas.dataset.storyCountercaseLabelRasterError = "outside-source-axis-aligned-transform";
          visible = false;
        }
        sx *= matrix.a; sy *= matrix.d;
      }
      const clipX = /(hidden|clip|auto|scroll)/u.test(style.overflowX);
      const clipY = /(hidden|clip|auto|scroll)/u.test(style.overflowY);
      // Unclipped ancestors contribute transform/opacity but never use bounds.
      // Avoid their layout reads without changing either clipping calculation.
      if (!clipX && !clipY) continue;
      const bounds = node.getBoundingClientRect();
      if (clipX) {
        clip.left = Math.max(clip.left, bounds.left); clip.right = Math.min(clip.right, bounds.right);
      }
      if (clipY) {
        clip.top = Math.max(clip.top, bounds.top); clip.bottom = Math.min(clip.bottom, bounds.bottom);
      }
    }
    if (!visible || clip.right <= clip.left || clip.bottom <= clip.top) { canvas.style.display = "none"; return; }
    const cx = rectangle.left + rectangle.width / 2, cy = rectangle.top + rectangle.height / 2;
    const quads = layout.glyphs.map(glyph => ({ character: glyph.character,
      left: cx + glyph.left * unit * sx, top: cy + glyph.top * unit * sy,
      right: cx + (glyph.left + glyph.width) * unit * sx,
      bottom: cy + (glyph.top + glyph.height) * unit * sy, sourceRect: glyph.sourceRect }));
    const left = Math.floor(Math.min(...quads.map(glyph => glyph.left)) * dpr);
    const top = Math.floor(Math.min(...quads.map(glyph => glyph.top)) * dpr);
    const right = Math.ceil(Math.max(...quads.map(glyph => glyph.right)) * dpr);
    const bottom = Math.ceil(Math.max(...quads.map(glyph => glyph.bottom)) * dpr);
    const key = JSON.stringify([layout.pixels, dpr, quads, opacity, clip]);
    canvas.style.display = "block";
    if (key === lastKey) return;
    lastKey = key;
    canvas.width = Math.max(1, right - left); canvas.height = Math.max(1, bottom - top);
    const context = canvas.getContext("2d");
    if (!context) { canvas.dataset.storyCountercaseLabelRasterError = "canvas-unavailable"; return; }
    context.imageSmoothingEnabled = true;
    context.globalAlpha = Math.max(0, Math.min(1, opacity));
    for (const glyph of quads) {
      const [x, y, width, height] = glyph.sourceRect;
      context.drawImage(image, x, y, width, height,
        glyph.left * dpr - left, glyph.top * dpr - top,
        (glyph.right - glyph.left) * dpr, (glyph.bottom - glyph.top) * dpr);
    }
    // Integer CSS dimensions plus a compositor transform preserve the bitmap's
    // device-pixel origin even at fractional display density.
    Object.assign(canvas.style, { width: `${canvas.width}px`, height: `${canvas.height}px`,
      transform: `translate(${left / dpr}px, ${top / dpr}px) scale(${1 / dpr})`,
      clipPath: `inset(${Math.max(0, clip.top * dpr - top)}px ${Math.max(0, right - clip.right * dpr)}px ${Math.max(0, bottom - clip.bottom * dpr)}px ${Math.max(0, clip.left * dpr - left)}px)` });
    canvas.dataset.storyCountercaseLabelRasterReady = "true";
    canvas.dataset.storyCountercaseLabelRaster = JSON.stringify({ pixels: layout.pixels, scale: layout.scale,
      dpr, opacity, clip, quads, framebuffer: { left, top, right, bottom } });
  };
  frame = requestAnimationFrame(update);
  return () => { stopped = true; cancelAnimationFrame(frame); };
}
