import type { CharacterSpineEffectSceneCatalog } from "./characterSpineEffectScene";
import type { CharacterSpineMotionData } from "./characterSpineEffectMotion";

/** Run after merging the selected packs and unit prefabs. Keep every loaded
 * prefab, including implicit hits, dependent phases and delayed restarts. */
export function selectShipSpineTextures(catalog: CharacterSpineEffectSceneCatalog,
  motion: CharacterSpineMotionData): CharacterSpineEffectSceneCatalog {
  if (!motion.unitStrId.startsWith("NKM_SHIP_") || !motion.prefabNames || !catalog.prefabs.length) return catalog;
  const textures = new Set<string>();
  const geometry = (id: string) => {
    const sprite = catalog.geometries[id];
    if (sprite) textures.add(sprite.texture);
  };
  const material = (id: string) => {
    // Includes masks, ramps, dissolve maps, sub-textures and trail samplers.
    for (const binding of Object.values(catalog.materials[id]?.textureBindings ?? {})) textures.add(binding.texture);
  };
  // Same traversal as selectCharacterSpineEffectPrefab, including inactive
  // children. Shared rows may also contain orphan subtrees from other packs.
  const nodes = new Map(catalog.nodes.map(node => [node.path, node]));
  const paths = new Set<string>();
  const pending = catalog.prefabs.map(prefab => prefab.name);
  for (const path of pending) {
    if (paths.has(path)) continue;
    const node = nodes.get(path);
    if (!node || !Array.isArray(node.children)) return catalog;
    paths.add(path);
    pending.push(...node.children);
    if (node.spriteMask) geometry(node.spriteMask.geometry);
    for (const renderer of node.renderers ?? []) {
      if (renderer.spriteId) geometry(renderer.spriteId);
      if (typeof renderer.materialId === "string") material(renderer.materialId);
      for (const texture of Object.values(renderer.materialTextures ?? {})) textures.add(texture);
      for (const font of renderer.worldText?.fonts ?? []) {
        textures.add(font.texture);
        material(font.material);
      }
    }
  }
  for (const evaluator of catalog.evaluators) {
    if (!paths.has(evaluator.nodePath)) continue;
    for (const id of evaluator.spriteIds ?? []) geometry(id);
    for (const texture of Object.values(evaluator.textureOverrides ?? {})) textures.add(texture);
  }
  for (const component of catalog.otherComponents) {
    if (!paths.has(component.nodePath)) continue;
    // Texture-sheet meshes may supply their own atlas instead of _MainTex.
    if (component.particleSprite) textures.add(component.particleSprite.texture);
    if (component.particleMesh) geometry(component.particleMesh);
    // ParticleSystemRenderer uses CAB + path ID for both billboard and trail
    // materials, independently of sprite renderers.
    for (const ref of component.references ?? []) {
      if (!ref.resolved) continue;
      const id = ref.cab.toLowerCase() + ":" + ref.pathId;
      material(id);
      geometry(id);
    }
  }
  if (!textures.size || [...textures].some(id => !Object.hasOwn(catalog.textures, id))) return catalog;
  return { ...catalog, textures: Object.fromEntries(Object.entries(catalog.textures).filter(([id]) => textures.has(id))) };
}
