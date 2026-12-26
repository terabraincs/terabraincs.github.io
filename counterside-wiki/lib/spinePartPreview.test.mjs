import assert from "node:assert/strict";
import test from "node:test";
import * as pixi from "@pixi/core";
import * as spine from "@pixi-spine/base";
import { MeshAttachment, RegionAttachment } from "@pixi-spine/runtime-3.7";
import { createStorySpineAtlas } from "./storySpineAtlas.ts";
import { drawSpinePartPreview } from "./spinePartPreview.ts";

// Exercise the project's actual atlas reader and Pixi UVs without a GPU,
// network request, canvas allocation or image file.
async function part(rotation, mesh = false) {
  const base = new pixi.BaseTexture(null, { width: 256, height: 256, resolution: 2 });
  const atlas = await createStorySpineAtlas(pixi, spine, [
    "page.png", "size: 1024,1024", "part", "  rotate: " + rotation,
    "  xy: 16,32", "  size: 16,32", "  orig: 32,64", "  offset: 8,16", "  index: -1", "",
  ].join("\n"), base);
  base.resource = { source: { complete: true, naturalWidth: base.realWidth } };
  const attachment = mesh ? new MeshAttachment("part") : new RegionAttachment("part");
  attachment.region = atlas.regions[0];
  return attachment;
}

function target() {
  const ctx = {
    depth: 0,
    save() { this.depth++; },
    restore() { this.depth--; },
    resetTransform() {},
    clearRect() {},
    setTransform(...args) { this.matrix = new pixi.Matrix(...args); },
    transform(...args) { this.matrix.append(new pixi.Matrix(...args)); },
    clip(path) { this.mask = path; },
    drawImage(...args) { this.draw = args; },
  };
  return { width: 64, height: 64, getContext: () => ctx, ctx };
}

test("trimmed source corners match Pixi UVs at every atlas rotation and logical page size", async () => {
  for (const rotation of ["false", "true", "180", "270"]) {
    const attachment = await part(rotation);
    const { texture } = attachment.region;
    const before = texture.frame.clone();
    const canvas = target();
    assert.equal(drawSpinePartPreview(canvas, attachment), true);
    const [source, x, y, width, height, dx, dy, dw, dh] = canvas.ctx.draw;
    assert.equal(source, texture.baseTexture.resource.source);
    const expected = [[16, 0], [48, 0], [48, 64], [16, 64]];
    for (let i = 0; i < 4; i++) {
      const point = canvas.ctx.matrix.apply({
        x: dx + dw * (texture._uvs["x" + i] * texture.baseTexture.realWidth - x) / width,
        y: dy + dh * (texture._uvs["y" + i] * texture.baseTexture.realHeight - y) / height,
      });
      assert.deepEqual([point.x, point.y], expected[i]);
    }
    assert.deepEqual(texture.frame, before);
    assert.equal(canvas.ctx.depth, 0);
  }
});

test("mesh crop uses original UV space, trim offsets and one consistently wound clip", async t => {
  const prior = globalThis.Path2D;
  globalThis.Path2D = class {
    points = [];
    moveTo(x, y) { this.points.push([x, y]); }
    lineTo(x, y) { this.points.push([x, y]); }
    closePath() {}
  };
  t.after(() => { if (prior) globalThis.Path2D = prior; else delete globalThis.Path2D; });
  const mesh = await part("true", true);
  mesh.regionUVs = new Float32Array([.25, .25, .5, .25, .5, .375, .25, .375]);
  mesh.triangles = [0, 1, 2, 0, 3, 2];
  const canvas = target();
  assert.equal(drawSpinePartPreview(canvas, mesh), true);
  assert.deepEqual(canvas.ctx.mask.points, [[0, 0], [8, 0], [8, 8], [0, 0], [8, 8], [0, 8]]);
  assert.equal(canvas.ctx.matrix.b, 8);
  mesh.triangles = [0, 0, 0];
  assert.equal(drawSpinePartPreview(canvas, mesh), false);
  mesh.triangles = [0, 1, 10];
  assert.equal(drawSpinePartPreview(canvas, mesh), false);
});

test("unavailable resources and failed draws return false and restore context state", async () => {
  const attachment = await part("false");
  const canvas = target();
  canvas.ctx.drawImage = () => { throw new Error("Unavailable image"); };
  assert.equal(drawSpinePartPreview(canvas, attachment), false);
  assert.equal(canvas.ctx.depth, 0);
  assert.equal(drawSpinePartPreview({ ...canvas, getContext: () => null }, attachment), false);
  assert.equal(drawSpinePartPreview(target(), new RegionAttachment("missing")), false);
  attachment.region.texture.baseTexture.resource.source.complete = false;
  assert.equal(drawSpinePartPreview(target(), attachment), false);
});
