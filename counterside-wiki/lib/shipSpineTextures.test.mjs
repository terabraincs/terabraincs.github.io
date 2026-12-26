import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { assembleCharacterSpineScene, characterSpineSceneMotionFiles } from "./characterSpineSceneParts.ts";
import { selectShipSpineTextures } from "./shipSpineTextures.ts";

const motion = { unitStrId: "NKM_SHIP_A_COFFIN", unit: {}, prefabNames: ["AB_FX_hit_explosion_fire"] };
const keys = ["body", "mask", "animated", "ramp", "dissolve", "override", "trail", "sheet", "font", "material"];
const catalog = {
  prefabs: [{ name: "root" }, { name: "dependent" }],
  nodes: [
    { path: "root", children: ["child"], spriteMask: { geometry: "clip" } },
    { path: "child", children: [], activeSelf: false, renderers: [
      { materialId: "shader", spriteId: "idle", materialTextures: { _Mask: "material" } },
      { worldText: { fonts: [{ texture: "font", material: "shader" }] } },
    ] },
    { path: "dependent", children: [] },
    { path: "other", children: [], renderers: [{ spriteId: "other" }] },
  ],
  geometries: { idle: { texture: "body" }, clip: { texture: "mask" }, next: { texture: "animated" }, other: { texture: "unused" } },
  materials: {
    shader: { textureBindings: { _Sub: { texture: "ramp" }, _MainDs: { texture: "dissolve" } } },
    "cab-test:123": { textureBindings: { _MainTex: { texture: "trail" } } },
  },
  evaluators: [{ nodePath: "child", spriteIds: ["next"], textureOverrides: { _MainTex: "override" } }],
  otherComponents: [{ nodePath: "dependent", particleSprite: { texture: "sheet" },
    references: [{ resolved: true, field: "m_Materials[1]", cab: "CAB-test", pathId: "123" }] }],
  textures: Object.fromEntries([...keys, "unused"].map(id => [id, { file: id, mipFiles: [id + ".mip"] }])),
};

test("all frames, samplers, masks, nested particles and mip files survive without mutating shared data", () => {
  const selected = selectShipSpineTextures(catalog, motion);
  assert.deepEqual(Object.keys(selected.textures), keys);
  for (const key of keys) assert.equal(selected.textures[key], catalog.textures[key]);
  assert.equal(selected.nodes, catalog.nodes);
  assert.ok(catalog.textures.unused);
});

test("non-ship previews and incomplete source hierarchies keep their existing catalog", () => {
  for (const m of [{ ...motion, unitStrId: "NKM_UNIT_C_YOO_MI_NA" }, { ...motion, prefabNames: undefined }])
    assert.equal(selectShipSpineTextures(catalog, m), catalog);
  const broken = { ...catalog, nodes: catalog.nodes.slice(0, 1) };
  assert.equal(selectShipSpineTextures(broken, motion), broken);
});

const source = new URL("../public/spine/effects/prefabs/", import.meta.url);
test("original explosion pack and implicit hits keep every texture referenced by serialized rows", {
  skip: !existsSync(new URL("scene.json", source)) && "Local extraction is not included in a source-only checkout",
}, () => {
  const read = file => JSON.parse(readFileSync(new URL(file, source), "utf8"));
  const index = read("scene.json");
  const packs = characterSpineSceneMotionFiles(index, motion).map(read);
  const original = assembleCharacterSpineScene(index, read(index.common), packs);
  const selected = selectShipSpineTextures(original, motion);
  assert.ok(Object.keys(selected.textures).length < Object.keys(original.textures).length);
  // Independent of the production field selectors, follow every serialized
  // string and resolved object reference back through the shared resources.
  const ids = new Set();
  function visit(value) {
    if (typeof value === "string") ids.add(value);
    else if (value && typeof value === "object") {
      if (value.cab && value.pathId) ids.add(value.cab.toLowerCase() + ":" + value.pathId);
      for (const child of Object.values(value)) visit(child);
    }
  }
  visit(packs);
  for (const id of ids) {
    if (Object.hasOwn(original.geometries, id)) visit(original.geometries[id]);
    if (Object.hasOwn(original.materials, id)) visit(original.materials[id]);
    if (Object.hasOwn(original.textures, id)) assert.equal(selected.textures[id], original.textures[id], id);
  }
});
