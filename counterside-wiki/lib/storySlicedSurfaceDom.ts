import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import { getStoryLiveStyle } from "./storyLiveStyle";
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";
import type { StorySlicedSprite } from "./storySlicedImage.ts";
import { paintStorySlicedSurface } from "./storySlicedSurface.ts";

// One retained frame observer for these story backgrounds, independent of all
// gameplay clocks. Read transforms each frame so intro/scroll/resize stays sharp.
const observers = new Set<() => void>();
let frame = 0;
const tick = () => {
  for (const update of observers) update();
  frame = observers.size ? requestAnimationFrame(tick) : 0;
};
const bitmaps = new Map<string, Promise<ImageBitmap>>();
let nextCanvas = 0;
function loadBitmap(src: string, black: boolean) {
  const key = `${src}/${black}`;
  let promise = bitmaps.get(key);
  if (!promise) {
    promise = (async () => {
      const response = await fetchCloudflareCatalogAsset(src);
      if (!response.ok) throw new Error(`Story slice HTTP ${response.status}: ${src}`);
      const image = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
      if (black) for (let i = 0; i < image.rgba.length; i += 4) {
        image.rgba[i] = image.rgba[i + 1] = image.rgba[i + 2] = 0;
      }
      return createImageBitmap(new ImageData(image.rgba, image.width, image.height),
        { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    })();
    bitmaps.set(key, promise);
    void promise.catch(() => bitmaps.delete(key));
  }
  return promise;
}

export type StorySlicePlane = {
  host?: HTMLElement;
  before?: Element | null;
  clip?: HTMLElement;
  zIndex?: number;
  black?: boolean;
};

export function getStorySlicedSurfaceCanvas(root: HTMLElement) {
  return root.ownerDocument.getElementById(root.dataset.storySlicedCanvasId ?? "") as HTMLCanvasElement | null;
}

export function mountStorySlicedSurface(
  root: HTMLElement, src: string, sprite: StorySlicedSprite, unit?: number,
  plane: StorySlicePlane = {},
) {
  const svg = root.querySelector("svg")!, host = plane.host ?? root.ownerDocument.body;
  const canvas = root.ownerDocument.createElement("canvas");
  canvas.id = `story-sliced-canvas-${++nextCanvas}`;
  canvas.dataset.storySlicedPixels = "STV-MAP-093";
  canvas.style.cssText = "position:fixed;left:0;top:0;transform-origin:0 0;pointer-events:none";
  if (plane.zIndex !== undefined) canvas.style.zIndex = String(plane.zIndex);
  host.insertBefore(canvas, plane.before ?? null);
  root.dataset.storySlicedCanvasId = canvas.id;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Story slice Canvas2D unavailable");
  let disposed = false, bitmap: ImageBitmap | null = null, signature = "";
  const fail = (error: unknown) => {
    if (disposed) return;
    root.dataset.storySlicedStatus = "error";
    observers.delete(update);
    console.error("STV-MAP-093", error);
  };
  const update = () => {
    if (!bitmap || disposed) return;
    try {
      const matrix = svg.getScreenCTM(), w = svg.width.baseVal.value, h = svg.height.baseVal.value;
      if (!matrix || !w || !h || !root.getClientRects().length) { canvas.style.display = "none"; return; }
      if (Math.abs(matrix.b) > 1e-8 || Math.abs(matrix.c) > 1e-8) {
        throw new Error("Unexpected rotation in MAP-093 background");
      }
      const scale = unit ?? getStoryFrontCanvasScale(innerWidth, innerHeight);
      const a = matrix.a / w, d = matrix.d / h, ratio = devicePixelRatio;
      if (!a || !d || !(scale > 0)) return;
      // Keep the marker in the original hierarchy, but paint the image outside
      // intermediate transform/opacity textures. Unity's CanvasGroup multiplies
      // each Graphic; HTML group rasterization resamples the finished pixels.
      let alpha = 1;
      for (let node: HTMLElement | null = root; node && node !== host; node = node.parentElement) {
        alpha *= Number(getStoryLiveStyle(node).opacity);
      }
      const clip = plane.clip?.getBoundingClientRect();
      const x0 = Math.min(matrix.e, matrix.e + matrix.a), y0 = Math.min(matrix.f, matrix.f + matrix.d);
      // Keep oversized source UI inside the viewport without allocating an atlas
      // or an offscreen full-size canvas for each hidden/overflowing background.
      const x = Math.max(0, Math.floor(x0 * ratio)), y = Math.max(0, Math.floor(y0 * ratio));
      const right = Math.min(Math.ceil(innerWidth * ratio), Math.ceil((x0 + Math.abs(matrix.a)) * ratio));
      const bottom = Math.min(Math.ceil(innerHeight * ratio), Math.ceil((y0 + Math.abs(matrix.d)) * ratio));
      const pw = Math.max(0, right - x), ph = Math.max(0, bottom - y);
      const frameHeight = Math.round(innerHeight * ratio);
      const next = [w, h, a, d, matrix.e, matrix.f, scale, ratio, x, y, pw, ph, alpha, frameHeight,
        clip?.left, clip?.top, clip?.right, clip?.bottom].join();
      canvas.style.display = "block";
      if (next === signature) return;
      signature = next;
      canvas.width = pw; canvas.height = ph;
      // Keep the replaced element's own CSS dimensions integral. Chrome snaps
      // a fractional CSS canvas height before compositing even at a nominal
      // 1:1 device-pixel ratio (e.g.155px / DPR2 becomes a stretched156px).
      // Put the DPR conversion in its affine transform instead.
      canvas.style.width = `${pw}px`; canvas.style.height = `${ph}px`;
      // The paint host is an explicit, untransformed owner. Layout starts at
      // integer0; convert only this finished device-pixel tile to CSS units.
      canvas.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${x / ratio},${y / ratio})`;
      const slices = paintStorySlicedSurface(context, bitmap, sprite, w / scale, h / scale,
        { a: a * scale * ratio, d: d * scale * ratio, e: matrix.e * ratio - x, f: matrix.f * ratio - y },
        { alpha, mask: clip ? { left: clip.left * ratio - x,
          top: clip.top * ratio - y, right: clip.right * ratio - x,
          bottom: clip.bottom * ratio - y, scale: scale * ratio, frameHeight } : undefined });
      root.dataset.storySlicedStatus = "ready";
      root.dataset.storySlicedScale = String(scale);
      root.dataset.storySlicedSize = JSON.stringify([w / scale, h / scale]);
      root.dataset.storySlicedQuads = JSON.stringify(slices);
      root.dataset.storySlicedMatrix = JSON.stringify([a * scale, 0, 0, d * scale, matrix.e, matrix.f]);
      root.dataset.storySlicedAlpha = String(alpha);
    } catch (error) { fail(error); }
  };
  root.dataset.storySlicedStatus = "pending";
  void loadBitmap(src, plane.black ?? false).then(image => {
    if (disposed) return;
    bitmap = image; observers.add(update); update();
    if (!frame && observers.size) frame = requestAnimationFrame(tick);
  }).catch(fail);
  return () => {
    disposed = true; observers.delete(update);
    canvas.remove();
    if (root.dataset.storySlicedCanvasId === canvas.id) delete root.dataset.storySlicedCanvasId;
    if (!observers.size && frame) { cancelAnimationFrame(frame); frame = 0; }
  };
}
