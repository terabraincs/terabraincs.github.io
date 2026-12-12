import type { CharacterEffectMeshAssets } from "./characterSpineEffectMesh";

export function characterSpineEffectAssetSize(source: CharacterEffectMeshAssets) {
  return { textures: Object.keys(source.textures).length,
    rgbaBytes: Object.values(source.textures).reduce((sum, texture) => sum + texture.width * texture.height * 4, 0) };
}
