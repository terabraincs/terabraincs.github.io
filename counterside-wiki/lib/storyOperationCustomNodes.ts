// STV-MAP-095: only the 3 Horizon phase slots and 18 Geass event slots.
// Original1900 ordinary operation nodes keep their independent rendering path.
import source from "./storyOperationCustomNodes.json" with { type: "json" };
import { getStoryUiGraphicAlpha } from "./storySlicedSurface.ts";

export const storyOperationCustomNodeSource = source;
export const getStoryOperationCustomNode = (stage: number) => source.nodes.find(node => node.stage === stage);
export type StoryCustomBinding = NonNullable<ReturnType<typeof getStoryOperationCustomNode>>;
export type StoryCustomFontRole = keyof typeof source.fonts;
export type StoryCustomFontSample = {
  pixels: number; filename: string; width: number; height: number;
  layouts: { text: string; positions: number[][]; uv: number[][] }[];
};
export type StoryCustomTexture = {
  filename: string; width: number; height: number; atlasWidth: number; atlasHeight: number;
  origin: number[]; mipmaps: number;
};
export type StoryCustomImage = {
  path: string; shader: string; selected: boolean; colors: number[][];
  triangles: number[]; localVertices: number[][] | null; localToRoot: number[];
  uv: number[][] | null; texture: StoryCustomTexture | null; uniforms: { tint: number[] | null };
  text?: { role: StoryCustomFontRole; label: string; rect: number[] }; mask?: number[];
};
export type StoryCustomNode = StoryCustomBinding & { images: StoryCustomImage[] };
export type StoryCustomDrawImage = StoryCustomImage & {
  vertices: number[][]; clipVertices: number[][]; uv: number[][]; texture: StoryCustomTexture;
  clip: boolean; clipMasks: { rect: number[]; softness: number[] }[];
};
export type StoryCustomFrame = {
  width: number; height: number; scale: number; selected: boolean; trackingScale: number;
  centerX: number; centerY: number; opacity?: number;
};
const f = Math.fround, buffer = new ArrayBuffer(4);
const float = new Float32Array(buffer), uint = new Uint32Array(buffer);

export function getStoryCustomFontPixels(role: StoryCustomFontRole, scale: number) {
  if (role === "geass-number") return Math.floor(f(50 * f(scale)));
  float[0] = scale;
  const bits = uint[0], starts = source.fonts[role].starts;
  let lo = 0, hi = starts.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (starts[mid][0] <= bits) lo = mid + 1; else hi = mid;
  }
  // Native best-fit skips some integer sizes; a fontsize*scale approximation
  // does not preserve the phase-number's original line fitting.
  return starts[Math.max(0, lo - 1)][1];
}

export function buildStoryOperationCustomImages(
  node: StoryCustomNode, frame: StoryCustomFrame,
  fonts: Partial<Record<StoryCustomFontRole, StoryCustomFontSample>>,
): StoryCustomDrawImage[] {
  const scale = f(frame.scale), sx = f(node.scale[0] * frame.trackingScale);
  const sy = f(node.scale[1] * frame.trackingScale), images: StoryCustomDrawImage[] = [];
  const cx = f(frame.centerX * 2 / frame.width - 1), cy = f(1 - frame.centerY * 2 / frame.height);
  for (const original of node.images) {
    if (original.selected && !frame.selected) continue;
    let positions = original.localVertices, uv = original.uv, texture = original.texture;
    let triangles = original.triangles, colors = original.colors;
    if (original.text) {
      const text = original.text, p = getStoryCustomFontPixels(text.role, scale);
      if (!p) continue;
      const sample = fonts[text.role], layout = sample?.layouts.find(value => value.text === text.label);
      if (!sample || !layout) throw new Error(`Original story glyph missing: ${text.role}/${p}/${text.label}`);
      const inverse = f(1 / scale);
      // Native TextGenerator rounds the LowerLeft anchor in pixel space;
      // font hinting depends on Canvas pixelsPerUnit, independently of press.
      const dx = text.role === "phase-number" ? Math.round(f(text.rect[0] * scale)) : 0;
      const dy = text.role === "phase-number" ? Math.round(f(text.rect[1] * scale)) : 0;
      positions = layout.positions.map(v => [f((v[0] + dx) * inverse), f((v[1] + dy) * inverse), 0]);
      uv = layout.uv;
      texture = { filename: `fonts/${text.role}/${sample.filename}`, width: sample.width, height: sample.height,
        atlasWidth: sample.width, atlasHeight: sample.height, origin: [0, 0], mipmaps: 1 };
      triangles = layout.positions.flatMap((_, i) => i % 4 ? [] : [i, i + 1, i + 2, i + 2, i + 3, i]);
      colors = positions.map(() => original.colors[0]);
    }
    if (!positions || !uv || !texture) throw new Error(`Incomplete original story image: ${original.path}`);
    const m = original.localToRoot;
    const root = positions.map(v => [f(f(f(m[0] * v[0]) + f(m[1] * v[1])) + m[3]),
      f(f(f(m[4] * v[0]) + f(m[5] * v[1])) + m[7])]);
    const vertices = root.map(v => [frame.centerX + f(f(v[0] * sx) * scale), frame.centerY - f(f(v[1] * sy) * scale)]);
    // Retain NDC directly. Reversing WorldToScreenPoint adds enough rounding
    // error to change a D3D11 top-left edge at a fractional viewport.
    const clipVertices = root.map(v => [f(f(f(f(v[0] * sx) * scale) * 2 / frame.width) + cx),
      f(f(f(f(v[1] * sy) * scale) * 2 / frame.height) + cy)]);
    const mask = original.mask;
    const clipMasks = mask ? [{ rect: [frame.centerX + mask[0] * sx * scale,
      frame.centerY - mask[3] * sy * scale, frame.centerX + mask[2] * sx * scale,
      frame.centerY - mask[1] * sy * scale], softness: [0, 0] }] : [];
    if (frame.opacity !== undefined && frame.opacity !== 1) colors = colors.map(c =>
      [c[0], c[1], c[2], Math.round(getStoryUiGraphicAlpha(f(c[3] / 255 * frame.opacity!)) * 255)]);
    images.push({ ...original, vertices, clipVertices, uv, texture, triangles, colors, clip: Boolean(mask), clipMasks });
  }
  return images;
}
