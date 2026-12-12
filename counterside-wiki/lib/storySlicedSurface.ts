import { getStorySlicedImage, type StorySlicedSprite } from "./storySlicedImage.ts";

export type StorySliceTransform = { a: number; d: number; e: number; f: number };
export type StorySliceClip = { left: number; top: number; right: number; bottom: number };
export type StorySliceMask = StorySliceClip & { scale: number; frameHeight: number };

/** UI/Default rounds interpolated vertex alpha to8bits (round_ne in the shipped
 * D3D11 fragment shader), before sampling/RectMask2D coverage. */
export function getStoryUiGraphicAlpha(alpha: number) {
  const value = Math.fround(Math.fround(alpha) * 255), lower = Math.floor(value);
  const rounded = value - lower > .5 || (value - lower === .5 && lower % 2) ? lower + 1 : lower;
  return Math.max(0, Math.min(1, rounded / 255));
}

function maskRuns(start: number, end: number, min: number, max: number, coefficient: number) {
  const runs: { start: number; end: number; alpha: number }[] = [];
  for (let pixel = start; pixel < end; pixel++) {
    const distance = Math.min(pixel + .5 - min, max - pixel - .5);
    const alpha = Math.max(0, Math.min(1, Math.fround(distance * coefficient)));
    if (!alpha) continue;
    const previous = runs[runs.length - 1];
    if (previous && previous.end === pixel && previous.alpha === alpha) previous.end++;
    else runs.push({ start: pixel, end: pixel + 1, alpha });
  }
  return runs;
}

export function getStorySlicePixelBounds(x1: number, y1: number, x2: number, y2: number) {
  // D3D11 render-target Y is inverted on readback. A native opaque quad at
  // (16.5,16.5)..(136.5,76.5) paints [16,136) x [17,77), not [16,76).
  return { left: Math.ceil(Math.min(x1, x2) - .5), right: Math.ceil(Math.max(x1, x2) - .5),
    top: Math.floor(Math.min(y1, y2) + .5), bottom: Math.floor(Math.max(y1, y2) + .5) };
}

/** Axis-aligned original Image quads. A pattern avoids drawImage's extra outer
 * edge AA/minification; low quality selects the atlas's Bilinear/no-mipmap path.
 * Internal edges use shared pixel-center coverage, including a reflected Y.
 * The four MAP-093 consumers have translation/axis scaling only. */
export function paintStorySlicedSurface(
  context: CanvasRenderingContext2D, bitmap: ImageBitmap, sprite: StorySlicedSprite,
  width: number, height: number, matrix: StorySliceTransform,
  options: { alpha?: number; clip?: StorySliceClip; mask?: StorySliceMask } = {},
) {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "low";
  const pattern = context.createPattern(bitmap, "repeat");
  if (!pattern) throw new Error("Story slice pattern unavailable");
  const slices = getStorySlicedImage(sprite, width, height);
  context.save();
  const alpha = getStoryUiGraphicAlpha(options.alpha ?? 1);
  context.globalAlpha = alpha;
  if (options.clip) {
    const { left, top, right, bottom } = options.clip;
    context.beginPath(); context.rect(left, top, Math.max(0, right - left), Math.max(0, bottom - top)); context.clip();
  }
  for (const { source: s, destination: d } of slices) {
    const x1 = matrix.e + d.x * matrix.a, x2 = matrix.e + (d.x + d.width) * matrix.a;
    const y1 = matrix.f + d.y * matrix.d, y2 = matrix.f + (d.y + d.height) * matrix.d;
    const { left, right, top, bottom } = getStorySlicePixelBounds(x1, y1, x2, y2);
    if (right <= left || bottom <= top) continue;
    const sx = matrix.a * d.width / s.width, sy = matrix.d * d.height / s.height;
    pattern.setTransform(new DOMMatrix([sx, 0, 0, sy, x1 - s.x * sx, y1 - s.y * sy]));
    context.save();
    context.beginPath(); context.rect(left, top, right - left, bottom - top); context.clip();
    context.fillStyle = pattern;
    if (options.mask) {
      const mask = options.mask;
      // Shipped SCEN_SUB_UI_Camera418: orthographicSize540. The original
      // zero-softness UI shader still uses saturate(distance * screenHeight /
      // (2*orthoSize*CanvasScale)), not a binary scissor at the viewport edge.
      const coefficient = Math.fround(mask.frameHeight / (1080 * Math.fround(mask.scale)));
      const xs = maskRuns(Math.max(0, left, Math.floor(mask.left - .5)),
        Math.min(context.canvas.width, right, Math.ceil(mask.right + .5)), mask.left, mask.right, coefficient);
      const ys = maskRuns(Math.max(0, top, Math.floor(mask.top - .5)),
        Math.min(context.canvas.height, bottom, Math.ceil(mask.bottom + .5)), mask.top, mask.bottom, coefficient);
      for (const x of xs) for (const y of ys) {
        context.globalAlpha = alpha * x.alpha * y.alpha;
        context.fillRect(x.start, y.start, x.end - x.start, y.end - y.start);
      }
    } else context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.restore();
  }
  context.restore();
  return slices;
}
