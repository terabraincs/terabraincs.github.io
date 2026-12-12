type ImageRect = { x: number; y: number; width: number; height: number };
type ImageEdges = { left: number; bottom: number; right: number; top: number };

export type StorySlicedSprite = {
  imageSize: { width: number; height: number };
  sourceRect: ImageRect;
  padding: ImageEdges;
  border: ImageEdges;
  /** Sprite pixelsPerUnit / Canvas referencePixelsPerUnit. */
  pixelsPerUnit: number;
};

export type StoryImageSlice = {
  column: number;
  row: number;
  source: ImageRect;
  destination: ImageRect;
};

/** Unity Image.GenerateSlicedSprite coordinates, in top-down image pixels. */
export function getStorySlicedImage(
  sprite: StorySlicedSprite,
  width: number,
  height: number,
): StoryImageSlice[] {
  if (width <= 0 || height <= 0) return [];
  const { border, padding, sourceRect: source, pixelsPerUnit: ppu } = sprite;
  // GetAdjustedBorders reduces both borders proportionally when they overlap.
  const xScale = Math.min(1, width * ppu / (border.left + border.right));
  const yScale = Math.min(1, height * ppu / (border.top + border.bottom));
  const dx = [padding.left / ppu, border.left * xScale / ppu,
    width - border.right * xScale / ppu, width - padding.right / ppu];
  const dy = [padding.top / ppu, border.top * yScale / ppu,
    height - border.bottom * yScale / ppu, height - padding.bottom / ppu];
  // PNGs contain the rounded texture crop, not the original logical Sprite rect.
  const sx = [source.x, source.x + border.left - padding.left,
    source.x + source.width - border.right + padding.right, source.x + source.width];
  const sy = [source.y, source.y + border.top - padding.top,
    source.y + source.height - border.bottom + padding.bottom, source.y + source.height];
  const slices: StoryImageSlice[] = [];
  for (let column = 0; column < 3; column++) {
    for (let row = 0; row < 3; row++) {
      const slice = {
        column, row,
        source: { x: sx[column], y: sy[row], width: sx[column + 1] - sx[column], height: sy[row + 1] - sy[row] },
        destination: { x: dx[column], y: dy[row], width: dx[column + 1] - dx[column], height: dy[row + 1] - dy[row] },
      };
      if (slice.source.width > 0 && slice.source.height > 0 &&
          slice.destination.width > 0 && slice.destination.height > 0) slices.push(slice);
    }
  }
  return slices;
}
