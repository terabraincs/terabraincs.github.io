import { fetchCloudflareCatalogAsset } from "@/lib/cloudflareCatalogImages";
import data from "./storyMoviePopupButtonsData.json" with { type: "json" };
import { paintStorySlicedSurface } from "./storySlicedSurface.ts";
import { decodeStorySlicedPng } from "./storySlicedImagePixels.ts";

export type StoryMoviePopupButtonKind = keyof typeof data;
export const storyMoviePopupButtons = data;
const bitmaps = new Map<StoryMoviePopupButtonKind, Promise<ImageBitmap>>();
function loadBitmap(kind: StoryMoviePopupButtonKind) {
  let promise = bitmaps.get(kind);
  if (!promise) {
    promise = fetchCloudflareCatalogAsset(data[kind].src).then(async response => {
      if (!response.ok) throw new Error(`Popup button ${kind}: ${response.status}`);
      const image = await decodeStorySlicedPng(new Uint8Array(await response.arrayBuffer()));
      return createImageBitmap(new ImageData(image.rgba, image.width, image.height),
        { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    });
    bitmaps.set(kind, promise);
  }
  return promise;
}

/** STV-RDR-016: retain the original 300x95 Image Rect while drawing its trimmed
 * Sprite and fractional atlas UV. The host button still owns input and press. */
export function mountStoryMoviePopupButton(marker: HTMLElement, kind: StoryMoviePopupButtonKind) {
  const button = marker.parentElement, panel = button?.closest<HTMLElement>("[data-story-movie-skip-panel]"), host = panel?.parentElement;
  if (!button || !panel || !host) throw new Error("Popup button Image owner missing");
  const canvas = document.createElement("canvas");canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.storyMoviePopupButtonPixels = kind;
  canvas.style.cssText = "position:fixed;left:0;top:0;z-index:0;transform-origin:0 0;pointer-events:none";
  host.insertBefore(canvas, panel);
  const context = canvas.getContext("2d");
  if (!context) { canvas.remove(); throw new Error("Popup button Canvas2D unavailable"); }
  const old = button.dataset.storyMoviePopupButtonReady;
  let disposed = false, bitmap: ImageBitmap | null = null, frame = 0, signature = "";
  const update = () => {
    if (disposed) return;
    if (bitmap && button.isConnected && button.getClientRects().length) {
      const b = button.getBoundingClientRect(), ratio = devicePixelRatio;
      const x = Math.max(0, Math.floor(b.left * ratio)), y = Math.max(0, Math.floor(b.top * ratio));
      const width = Math.max(0, Math.min(Math.ceil(innerWidth * ratio), Math.ceil(b.right * ratio)) - x);
      const height = Math.max(0, Math.min(Math.ceil(innerHeight * ratio), Math.ceil(b.bottom * ratio)) - y);
      const next = [b.x,b.y,b.width,b.height,x,y,width,height,ratio].join();
      if (width && height && next !== signature) {
        signature = next;canvas.width = width;canvas.height = height;
        canvas.style.width = `${width}px`;canvas.style.height = `${height}px`;
        canvas.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${x / ratio},${y / ratio})`;
        paintStorySlicedSurface(context, bitmap, data[kind], 300, 95,
          { a: b.width / 300 * ratio, d: b.height / 95 * ratio, e: b.left * ratio - x, f: b.top * ratio - y });
        button.dataset.storyMoviePopupButtonReady = "true";
        marker.dataset.storyMoviePopupButtonStatus = "ready";
      }
    }
    frame = requestAnimationFrame(update);
  };
  marker.dataset.storyMoviePopupButtonStatus = "pending";
  void loadBitmap(kind).then(image => { if (!disposed) bitmap = image; }).catch(error => {
    if (!disposed) { marker.dataset.storyMoviePopupButtonStatus = "error";console.error("STV-RDR-016", error); }
  });
  update();
  return () => {
    disposed = true;cancelAnimationFrame(frame);canvas.remove();
    if (old === undefined) delete button.dataset.storyMoviePopupButtonReady;
    else button.dataset.storyMoviePopupButtonReady = old;
  };
}
