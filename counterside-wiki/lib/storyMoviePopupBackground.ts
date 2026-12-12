import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import data from "./storyMoviePopupBackgroundData.json" with { type: "json" };
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";
import { paintStorySlicedSurface } from "./storySlicedSurface.ts";
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";

const f = Math.fround;
export const storyMoviePopupBackground = data;
// STV-RDR-015: the source popup is screen-stretched with a fixed sizeDelta.
// Keep its geometry out of CSS percentage rounding and the child-mask group.
export function getStoryMoviePopupBackgroundFrame(width: number, height: number) {
  const scale = getStoryFrontCanvasScale(width, height);
  const logicalWidth = f(f(width / scale) + data.panelSizeDelta[0]);
  const logicalHeight = data.panelSizeDelta[1];
  return { scale, logicalWidth, logicalHeight,
    left: f(f(width - f(logicalWidth * scale)) / 2),
    top: f(f(height - f(logicalHeight * scale)) / 2) };
}

let bitmapPromise: Promise<ImageBitmap> | null = null;
function loadBitmap() {
  if (!bitmapPromise) bitmapPromise = fetchCloudflareCatalogAsset(data.src).then(async response => {
    if (!response.ok) throw new Error(`Movie popup background: ${response.status}`);
    const image = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
    return createImageBitmap(new ImageData(image.rgba, image.width, image.height),
      { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  });
  return bitmapPromise;
}

/** Only the base Sliced Image. Shadow019 and the three Simple/input consumers
 * retain their separate owners. The existing children mask is not altered. */
export function mountStoryMoviePopupBackground(marker: HTMLElement) {
  const panel = marker.parentElement, host = panel?.parentElement;
  if (!panel || !host) throw new Error("Movie popup background owner missing");
  const canvas = document.createElement("canvas");
  canvas.dataset.storyMoviePopupBackgroundPixels = "STV-RDR-015";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;left:0;top:0;z-index:0;transform-origin:0 0;pointer-events:none";
  host.insertBefore(canvas, panel);
  const context = canvas.getContext("2d");
  if (!context) { canvas.remove(); throw new Error("Movie popup Canvas2D unavailable"); }
  const oldBackground = panel.style.background;
  let disposed = false, bitmap: ImageBitmap | null = null;
  const update = () => {
    if (disposed || !bitmap) return;
    const ratio = devicePixelRatio, width = Math.round(innerWidth * ratio), height = Math.round(innerHeight * ratio);
    const frame = getStoryMoviePopupBackgroundFrame(width, height);
    canvas.width = width; canvas.height = height;
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    canvas.style.transform = `scale(${1 / ratio})`;
    paintStorySlicedSurface(context, bitmap, data.sprite, frame.logicalWidth, frame.logicalHeight,
      { a: frame.scale, d: frame.scale, e: frame.left, f: frame.top });
    panel.style.background = "transparent";
    marker.dataset.storyMoviePopupBackgroundStatus = "ready";
    marker.dataset.storyMoviePopupBackgroundFrame = JSON.stringify(frame);
  };
  marker.dataset.storyMoviePopupBackgroundStatus = "pending";
  void loadBitmap().then(image => {
    if (disposed) return;
    bitmap = image; update();
  }).catch(error => {
    if (disposed) return;
    marker.dataset.storyMoviePopupBackgroundStatus = "error";
    console.error("STV-RDR-015", error);
  });
  window.addEventListener("resize", update);
  return () => {
    disposed = true;
    window.removeEventListener("resize", update);
    canvas.remove();
    panel.style.background = oldBackground;
  };
}
