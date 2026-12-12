// STV-MAP-089: the fixed source BUTTON_02 label only. Dynamic Legacy Text uses
// integer pixel glyphs at floor(fontSize * Canvas.scaleFactor), not browser
// shaping or a fixed140-logical-pixel label at every viewport.
import source from "./storyCounterCaseRecordLabelData.json" with { type: "json" };
import { getStoryFrontCanvasScale } from "./storyFrontCanvasScale.ts";

const f = Math.fround;
export const counterCaseRecordLabelSource = source;

export function getCounterCaseRecordLabel(width: number, height: number, pixelRatio = 1) {
  const density = Number.isFinite(pixelRatio) && pixelRatio > 0 ? pixelRatio : 1;
  // Font hinting is chosen in framebuffer pixels; a local button press does
  // not change Text.pixelsPerUnit. CSS display density is separate from that.
  return layoutCounterCaseRecordLabel(getStoryFrontCanvasScale(width * density, height * density));
}

export function layoutCounterCaseRecordLabel(canvasScale: number) {
  const scale = Number.isFinite(canvasScale) && canvasScale > 0 ? f(canvasScale) : 1;
  const pixels = Math.floor(f(source.fontSize * scale));
  const sample = source.samples[pixels - 1];
  // This table covers the source D3D11 framebuffer limit (16384 per axis).
  // Keep the readable HTML label for a web viewport beyond that source range;
  // do not silently stretch a captured glyph from a different pixel size.
  if (pixels > source.maximumPixelSize) {
    return { scale, pixels, status: "outside-original-framebuffer" as const,
      preferredWidth: 0, height: source.lineRectHeight, sample: null, glyphs: [] };
  }
  const advance = sample?.advance ?? source.defaultAdvance;
  const inverse = f(1 / scale);
  return {
    scale, pixels, status: "native" as const,
    preferredWidth: f(advance / scale), height: source.lineRectHeight,
    sample: sample ?? null,
    glyphs: sample?.glyphs.map(glyph => {
      const left = f(glyph.quad[0][0] * inverse);
      const top = f(glyph.quad[0][1] * inverse);
      const right = f(glyph.quad[2][0] * inverse);
      const bottom = f(glyph.quad[2][1] * inverse);
      return { character: glyph.character, left, top: -top,
        width: right - left, height: top - bottom, sourceRect: glyph.sourceRect };
    }) ?? [],
  };
}
