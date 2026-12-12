import { getStoryLiveStyle } from "./storyLiveStyle";
import { rasterSwordNativeText } from "./swordTrainingNativeTextRaster";
import type { NativeTextCatalog, NativeTextSample } from "./swordTrainingNativeText";

/** STV-CHR-075/076: paint source-local TMP geometry once per device-pixel pose.
 * Keep the canvas outside transformed SafeArea so resizing does not stretch
 * a previously rasterized bitmap. The original HTML remains accessible. */
export function mountStoryNativeTitle(root: HTMLElement, sample: NativeTextSample,
  catalog: NativeTextCatalog, host: HTMLElement, kind: "detail" | "seasonal") {
  const status = kind === "detail" ? "storyDetailTitleStatus" : "storySeasonalTitleStatus";
  const pixels = kind === "detail" ? "storyDetailTitlePixels" : "storySeasonalTitlePixels";
  const id = kind === "detail" ? "STV-CHR-075" : "STV-CHR-076";
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset[pixels] = id;
  canvas.style.cssText = "position:fixed;left:0;top:0;z-index:6;transform-origin:0 0;pointer-events:none";
  host.append(canvas);
  const xs = sample.meshes.flatMap(mesh => mesh.positions.filter((_, i) => i % 2 === 0));
  const ys = sample.meshes.flatMap(mesh => mesh.positions.filter((_, i) => i % 2 === 1));
  const minX = Math.min(0, ...xs), maxX = Math.max(sample.rect[0], ...xs);
  const minY = Math.min(-sample.rect[1] / 2, ...ys), maxY = Math.max(sample.rect[1] / 2, ...ys);
  let disposed = false, generation = 0, frame = 0, signature = "", failed = false;
  // STV-PERF-012: position/alpha can change while glyph raster inputs stay exact.
  let contentPose: readonly number[] | null = null;
  const update = () => {
    if (disposed || failed) return;
    if (root.isConnected && root.getClientRects().length) {
      const box = root.getBoundingClientRect();
      const sx = box.width / sample.rect[0], sy = box.height / sample.rect[1], ratio = devicePixelRatio;
      if (sx > 0 && sy > 0) {
        const x = Math.floor((box.x + minX * sx) * ratio);
        const y = Math.floor((box.y + (sample.rect[1] / 2 - maxY) * sy) * ratio);
        const w = Math.ceil((box.x + maxX * sx) * ratio) - x;
        const h = Math.ceil((box.y + (sample.rect[1] / 2 - minY) * sy) * ratio) - y;
        let alpha = 1;
        for (let node: HTMLElement | null = root; node && node !== host; node = node.parentElement) {
          alpha *= Number(getStoryLiveStyle(node).opacity);
        }
        canvas.style.display = "block";
        canvas.style.opacity = String(alpha);
        const next = [x, y, w, h, sx, sy, box.x, box.y, ratio].join();
        if (next !== signature) {
          signature = next;
          canvas.style.width = `${w}px`;
          canvas.style.height = `${h}px`;
          canvas.style.transform = `matrix(${1 / ratio},0,0,${1 / ratio},${x / ratio},${y / ratio})`;
          const rect = [(x / ratio - box.x) / sx,
            sample.rect[1] / 2 - ((y + h) / ratio - box.y) / sy,
            w / (sx * ratio), h / (sy * ratio)] as const;
          const nextContent = [w, h, ...rect];
          if (!contentPose || nextContent.some((value, index) => !Object.is(value, contentPose![index]))) {
            contentPose = nextContent;
            const current = ++generation;
            void rasterSwordNativeText(canvas, catalog, sample.meshes, rect, w, h,
              () => !disposed && generation === current).then(() => {
              if (disposed || generation !== current) return;
              root.style.color = "transparent";
              root.style.textShadow = "none";
              root.dataset[status] = "ready";
            }).catch(error => {
              if (disposed || generation !== current) return;
              failed = true;
              canvas.style.display = "none";
              root.style.removeProperty("color");
              root.style.removeProperty("text-shadow");
              root.dataset[status] = "error";
              console.error(id, error);
            });
          }
        }
      }
    } else canvas.style.display = "none";
    frame = requestAnimationFrame(update);
  };
  root.dataset[status] = "pending";
  update();
  return () => {
    disposed = true;
    generation++;
    cancelAnimationFrame(frame);
    canvas.remove();
    root.style.removeProperty("color");
    root.style.removeProperty("text-shadow");
  };
}
