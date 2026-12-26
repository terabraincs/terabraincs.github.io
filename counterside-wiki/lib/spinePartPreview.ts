import type { MeshAttachment, RegionAttachment } from "@pixi-spine/runtime-3.7";

// Spine mesh UVs refer to the untrimmed image, before atlas packing. Use
// those coordinates for the silhouette, independent of the animated pose.
function meshMask(mesh: MeshAttachment, width: number, height: number, trimX: number, trimY: number) {
  const { regionUVs: uv, triangles } = mesh;
  if (!uv?.length || uv.length % 2 || !triangles?.length || triangles.length % 3) return null;
  const path = new Path2D();
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (let i = 0; i < triangles.length; i += 3) {
    const a = 2 * triangles[i], b = 2 * triangles[i + 1], c = 2 * triangles[i + 2];
    const ax = uv[a] * width - trimX, ay = uv[a + 1] * height - trimY;
    const bx = uv[b] * width - trimX, by = uv[b + 1] * height - trimY;
    const cx = uv[c] * width - trimX, cy = uv[c + 1] * height - trimY;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!Number.isFinite(area)) return null;
    if (!area) continue;
    left = Math.min(left, ax, bx, cx);
    top = Math.min(top, ay, by, cy);
    right = Math.max(right, ax, bx, cx);
    bottom = Math.max(bottom, ay, by, cy);
    // One nonzero clip prevents seams or cancellation where triangles overlap.
    path.moveTo(ax, ay);
    path.lineTo(area > 0 ? bx : cx, area > 0 ? by : cy);
    path.lineTo(area > 0 ? cx : bx, area > 0 ? cy : by);
    path.closePath();
  }
  return { path, left, top, right, bottom };
}

/** Draw directly from the loaded Pixi source. No new atlas, readback or network request. */
export function drawSpinePartPreview(canvas: HTMLCanvasElement, attachment: RegionAttachment | MeshAttachment): boolean {
  try {
    const texture = attachment.region?.texture;
    const base = texture?.baseTexture;
    if (!canvas.width || !canvas.height || !texture?.valid || texture.destroyed || !base?.valid || base.destroyed) return false;
    const source = (base.resource as { source?: CanvasImageSource } | null)?.source;
    if (!source || source === canvas || ("complete" in source && (!source.complete || !source.naturalWidth))) return false;
    const { frame, orig, trim, rotate } = texture;
    const width = trim?.width ?? orig.width, height = trim?.height ?? orig.height;
    if (![0, 2, 4, 6].includes(rotate) || ![width, height, orig.width, orig.height, frame.width, frame.height,
      base.resolution].every(value => Number.isFinite(value) && value > 0)
      || !(frame.x >= 0 && frame.y >= 0 && frame.x + frame.width <= base.width + 1e-6
        && frame.y + frame.height <= base.height + 1e-6)) return false;
    const mesh = "triangles" in attachment;
    const mask = mesh ? meshMask(attachment, orig.width, orig.height, trim?.x ?? 0, trim?.y ?? 0) : null;
    if (mesh && !mask) return false;
    const left = Math.max(0, mask?.left ?? 0), top = Math.max(0, mask?.top ?? 0);
    const right = Math.min(width, mask?.right ?? width), bottom = Math.min(height, mask?.bottom ?? height);
    if (right <= left || bottom <= top) return false;
    const scale = Math.min(canvas.width / (right - left), canvas.height / (bottom - top));
    const ctx = canvas.getContext("2d");
    if (!ctx || !Number.isFinite(scale)) return false;
    ctx.save();
    try {
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.setTransform(scale, 0, 0, scale, (canvas.width - (left + right) * scale) / 2,
        (canvas.height - (top + bottom) * scale) / 2);
      if (mask) ctx.clip(mask.path);
      // Pixi's groupD8 angle is the packed orientation. Spine rotate:true
      // yields 6. Undo packing before fitting the logical (trimmed) rectangle.
      if (rotate === 6) ctx.transform(0, 1, -1, 0, width, 0);
      if (rotate === 4) ctx.transform(-1, 0, 0, -1, width, height);
      if (rotate === 2) ctx.transform(0, -1, 1, 0, 0, height);
      const swap = rotate === 2 || rotate === 6;
      const r = base.resolution;
      ctx.drawImage(source, frame.x * r, frame.y * r, frame.width * r, frame.height * r,
        0, 0, swap ? height : width, swap ? width : height);
      return true;
    } finally {
      ctx.restore();
    }
  } catch {
    return false;
  }
}
