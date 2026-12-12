import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import data from "./storyMoviePopupShadowData.json" with { type: "json" };
import { getStoryMoviePopupBackgroundFrame } from "./storyMoviePopupBackground.ts";
import { paintStorySlicedSurface } from "./storySlicedSurface.ts";
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";

const f = Math.fround;
export const storyMoviePopupShadow = data;
// STV-RDR-019: this separate child is Simple, with its own expanded Rect.
export function getStoryMoviePopupShadowFrame(width: number, height: number) {
  const parent = getStoryMoviePopupBackgroundFrame(width, height);
  const logicalWidth = f(parent.logicalWidth + data.sizeDelta[0]), logicalHeight = data.sizeDelta[1];
  const x = f(data.anchoredPosition[0] - f(data.sizeDelta[0] / 2));
  const y = f(parent.logicalHeight - f(data.anchoredPosition[1] + f(logicalHeight / 2)));
  return { scale: parent.scale, logicalWidth, logicalHeight,
    left: f(parent.left + f(x * parent.scale)), top: f(parent.top + f(y * parent.scale)) };
}

let bitmapPromise: Promise<ImageBitmap> | null = null;
function loadBitmap() {
  if (!bitmapPromise) bitmapPromise = fetchCloudflareCatalogAsset(data.src).then(async response => {
    if (!response.ok) throw new Error(`Movie popup shadow: ${response.status}`);
    const image = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
    return createImageBitmap(new ImageData(image.rgba, image.width, image.height),
      { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  });
  return bitmapPromise;
}

export function mountStoryMoviePopupShadow(marker: HTMLElement) {
  const panel = marker.parentElement, host = panel?.parentElement;
  const base = panel?.querySelector<HTMLElement>("[data-story-movie-popup-background]");
  if (!panel || !host || !base) throw new Error("Movie popup shadow owner missing");
  const canvas = document.createElement("canvas");
  canvas.dataset.storyMoviePopupShadowPixels = "STV-RDR-019";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;left:0;top:0;z-index:0;transform-origin:0 0;pointer-events:none;display:none";
  host.insertBefore(canvas, panel);
  const context = canvas.getContext("2d");
  if (!context) { canvas.remove(); throw new Error("Movie popup shadow Canvas2D unavailable"); }
  const oldFlag = panel.dataset.storyMoviePopupShadow;
  let disposed = false, bitmap: ImageBitmap | null = null;
  const update = () => {
    // Keep the old fallback until both textures are ready. The base's CSS
    // fallback would otherwise cover a prematurely activated shadow canvas.
    if (disposed || !bitmap || base.dataset.storyMoviePopupBackgroundStatus !== "ready") return;
    const ratio = devicePixelRatio, width = Math.round(innerWidth * ratio), height = Math.round(innerHeight * ratio);
    const frame = getStoryMoviePopupShadowFrame(width, height);
    canvas.width = width; canvas.height = height;
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    canvas.style.transform = `scale(${1 / ratio})`;
    paintStorySlicedSurface(context, bitmap, data.sprite, frame.logicalWidth, frame.logicalHeight,
      { a: frame.scale, d: frame.scale, e: frame.left, f: frame.top });
    canvas.style.display = "block";
    panel.dataset.storyMoviePopupShadow = "ready";
    marker.dataset.storyMoviePopupShadowStatus = "ready";
    marker.dataset.storyMoviePopupShadowFrame = JSON.stringify(frame);
  };
  const observer = new MutationObserver(update);
  observer.observe(base, { attributes: true, attributeFilter: ["data-story-movie-popup-background-status", "data-story-movie-popup-background-frame"] });
  marker.dataset.storyMoviePopupShadowStatus = "pending";
  void loadBitmap().then(image => { if (!disposed) { bitmap = image; update(); } }).catch(error => {
    if (!disposed) { marker.dataset.storyMoviePopupShadowStatus = "error"; console.error("STV-RDR-019", error); }
  });
  window.addEventListener("resize", update);
  return () => {
    disposed = true; observer.disconnect(); window.removeEventListener("resize", update); canvas.remove();
    if (oldFlag === undefined) delete panel.dataset.storyMoviePopupShadow;
    else panel.dataset.storyMoviePopupShadow = oldFlag;
  };
}
