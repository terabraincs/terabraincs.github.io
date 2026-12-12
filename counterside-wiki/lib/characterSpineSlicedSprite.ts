export interface CharacterSlicedSpriteSource {
  readonly rectSize: readonly [number, number];
  readonly textureSize: readonly [number, number];
  readonly textureRect: readonly [number, number, number, number];
  readonly textureRectOffset: readonly [number, number];
  readonly pivot: readonly [number, number];
  readonly border: readonly [number, number, number, number];
  readonly pixelsPerUnit: number;
  readonly packed: boolean;
  readonly atlasRotation?: number;
  readonly downscaleMultiplier: number;
}

/** Nine cells retain independent vertices and the original float operation
 * order. An untrimmed, unrotated atlas entry uses the same border geometry.
 */
export function characterSlicedSpriteGeometry(source: CharacterSlicedSpriteSource, requestedSize: readonly number[]) {
  const f = Math.fround;
  if (source.downscaleMultiplier !== 1 || requestedSize.length !== 2
    || ![source.pixelsPerUnit, ...source.rectSize, ...source.textureSize, ...requestedSize].every(value => Number.isFinite(value) && value > 0)
    || source.pivot.some(value => !Number.isFinite(value) || value < 0 || value > 1)
    || source.border.some(value => !Number.isFinite(value) || value <= 0)
    || source.textureRectOffset.some(value => value !== 0)
    || source.rectSize.some((value, index) => value !== source.textureRect[index + 2]))
    throw new Error('Sliced Sprite requires untrimmed source bounds and positive borders');
  const [left, bottom, width, height] = source.textureRect;
  const [textureWidth, textureHeight] = source.textureSize;
  if (source.packed ? source.atlasRotation !== 0 || ![left, bottom].every(value => Number.isFinite(value) && value >= 0)
    || left + width > textureWidth || bottom + height > textureHeight
    : left !== 0 || bottom !== 0 || width !== textureWidth || height !== textureHeight) {
    throw new Error('Unsupported Sliced Sprite atlas rectangle or rotation');
  }
  const reciprocal = f(1 / f(source.pixelsPerUnit));
  const originalSize = source.rectSize.map(value => f(f(value) * reciprocal));
  const border = source.border.map(value => f(f(value) * reciprocal));
  const size = requestedSize.map(f);
  const axes = originalSize.map((original, axis) => {
    const first = border[axis], last = border[axis + 2], sum = f(first + last);
    if (original <= sum) throw new Error('Sliced source has no center section');
    // 3534A3..3534DA scales the pixel pivot through requested size before division.
    const offset = f(f(-f(f(source.rectSize[axis]) * f(source.pivot[axis])) * size[axis]) / f(source.rectSize[axis]));
    const sourceLengths = [first, f(original - sum), last];
    // The source grid scales the two borders together when they exceed the target size.
    const borderScale = size[axis] < sum ? f(size[axis] / sum) : 1;
    const targetLengths = [f(first * borderScale), Math.max(0, f(size[axis] - sum)), f(last * borderScale)];
    const inverseOriginal = f(1 / original);
    let sourceOffset = 0, targetOffset = 0;
    return sourceLengths.map((sourceLength, index) => {
      const targetLength = targetLengths[index];
      const position = f(targetOffset + offset);
      const value = { min: position, max: f(position + targetLength),
        uvMin: f(sourceOffset * inverseOriginal), uvMax: f(f(sourceOffset + sourceLength) * inverseOriginal) };
      sourceOffset = f(sourceOffset + sourceLength); targetOffset = f(targetOffset + targetLength);
      return value;
    });
  });
  const positions: number[][] = [], uv: number[][] = [], indices: number[] = [];
  const textureUv = (u: number, v: number) => source.packed
    ? [f((left + u * width) / textureWidth), f((bottom + v * height) / textureHeight)] : [u, v];
  for (const y of axes[1]) for (const x of axes[0]) {
    const first = positions.length;
    positions.push([x.min, y.min, 0], [x.max, y.min, 0], [x.max, y.max, 0], [x.min, y.max, 0]);
    uv.push(textureUv(x.uvMin, y.uvMin), textureUv(x.uvMax, y.uvMin), textureUv(x.uvMax, y.uvMax), textureUv(x.uvMin, y.uvMax));
    indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
  }
  return { positions, uv, indices };
}

/** Continuous 9-slice tiling repeats the non-border span inside each axis. */
export function characterTiledSpriteGeometry(source: CharacterSlicedSpriteSource, size: readonly number[]) {
  const [left, bottom, width, height] = source.textureRect;
  const [textureWidth, textureHeight] = source.textureSize;
  const rectMatches = source.rectSize[0] === width && source.rectSize[1] === height;
  const validAtlasRect = source.packed
    ? source.atlasRotation === 0 && left >= 0 && bottom >= 0 && left + width <= textureWidth && bottom + height <= textureHeight
    : left === 0 && bottom === 0 && width === textureWidth && height === textureHeight;
  if (source.downscaleMultiplier !== 1 || !rectMatches || !validAtlasRect
    || source.textureRectOffset.some(value => value !== 0)
    || source.pivot.some(value => !Number.isFinite(value) || value < 0 || value > 1)
    || source.border.some(value => !Number.isFinite(value) || value < 0)
    || size.length !== 2 || ![source.pixelsPerUnit, ...source.rectSize, ...source.textureSize, ...size]
      .every(value => Number.isFinite(value) && value > 0))
    throw new Error('Continuous tiling requires an untrimmed, unrotated sprite');

  const axes = source.rectSize.map((pixels, coordinate) => {
    const first = source.border[coordinate], last = source.border[coordinate + 2];
    const tilePixels = pixels - first - last;
    if (!(tilePixels > 0)) throw new Error('Tiled source has no center section');
    const tileSize = tilePixels / source.pixelsPerUnit;
    const borderSize = (first + last) / source.pixelsPerUnit;
    const targetSize = size[coordinate];
    const borderScale = targetSize < borderSize ? targetSize / borderSize : 1;
    const start = -targetSize * source.pivot[coordinate];
    const end = start + targetSize;
    const firstEdge = start + first / source.pixelsPerUnit * borderScale;
    const lastEdge = end - last / source.pixelsPerUnit * borderScale;
    const centerSize = Math.max(0, targetSize - borderSize);
    const repeats = Math.ceil(centerSize / tileSize);
    const firstUv = first / pixels;
    const lastUv = 1 - last / pixels;
    const count = Number(first > 0) + repeats + Number(last > 0);
    return { count, cells: () => {
      const cells: { min: number; max: number; uvMin: number; uvMax: number }[] = [];
      if (first > 0) cells.push({ min: start, max: firstEdge, uvMin: 0, uvMax: firstUv });
      for (let index = 0; index < repeats; index++) {
        const offset = index * tileSize;
        const length = Math.min(tileSize, centerSize - offset);
        const min = firstEdge + offset;
        cells.push({ min, max: min + length, uvMin: firstUv, uvMax: firstUv + length / tileSize * (lastUv - firstUv) });
      }
      if (last > 0) cells.push({ min: lastEdge, max: end, uvMin: lastUv, uvMax: 1 });
      return cells;
    } };
  });
  if (axes[0].count * axes[1].count > 16384) throw new Error('Tiled sprite exceeds the renderer index range');
  const [columns, rows] = axes.map(axis => axis.cells());
  const textureUv = (u: number, v: number) => source.packed
    ? [Math.fround((left + u * width) / textureWidth), Math.fround((bottom + v * height) / textureHeight)] : [u, v];
  const positions: number[][] = [], uv: number[][] = [], indices: number[] = [];
  for (const y of rows) for (const x of columns) {
    const first = positions.length;
    positions.push([x.min, y.min, 0], [x.max, y.min, 0], [x.max, y.max, 0], [x.min, y.max, 0]);
    uv.push(textureUv(x.uvMin, y.uvMin), textureUv(x.uvMax, y.uvMin), textureUv(x.uvMax, y.uvMax), textureUv(x.uvMin, y.uvMax));
    indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
  }
  return { positions, uv, indices };
}

/** Original SpriteRenderer.GetSpriteBounds, native 50C575..50C75B.
 * This uses renderer size and pivot, not the accumulated mesh endpoint.
 */
export function characterSlicedSpriteLocalBounds(source: CharacterSlicedSpriteSource, size: readonly number[], flip: readonly number[]) {
  if (size.length !== 2 || flip.length !== 2 || size.some(value => !Number.isFinite(value) || value <= 0)
    || flip.some(value => value !== -1 && value !== 1) || source.pivot.some(value => !Number.isFinite(value) || value < 0 || value > 1))
    throw new Error('Explicit original positive Sprite size, pivot and flip required');
  const f = Math.fround;
  const pairs = size.map((value, axis) => {
    const pivot = f(f(f(value) * f(source.pivot[axis])) * flip[axis]);
    const end = f(f(f(value) * flip[axis]) - pivot);
    return [Math.min(-pivot, end), Math.max(-pivot, end)];
  });
  pairs.push([-f(.1), f(.1)]);
  return { center: pairs.map(([min, max]) => f(f(max + min) * .5)),
    size: pairs.map(([min, max]) => f(f(f(max - min) * .5) * 2)) };
}
