import { characterSpineEffectPrefabDirectory, readCharacterSpineEffectJson, useLocalCharacterSpineEffects } from "./cloudflareSpineEffects";
import type { CharacterSpineEffectSceneCatalog } from "./characterSpineEffectScene";
import type { CharacterSpineMotionData } from "./characterSpineEffectMotion";
import { assembleCharacterSpineScene, characterSpineSceneMotionFiles, isCharacterSpineSceneIndex,
  type CharacterSpineSceneCommon, type CharacterSpineSceneIndex, type CharacterSpineSceneRows } from "./characterSpineSceneParts";

type SceneSource = (CharacterSpineEffectSceneCatalog & { kind?: string }) | CharacterSpineSceneIndex;
type SceneMotion = Pick<CharacterSpineMotionData, "prefabNames" | "unit">;

export async function loadCharacterSpineSharedScene(motion: SceneMotion, signal: AbortSignal, download?: typeof fetch) {
  const request = new AbortController();
  const directory = characterSpineEffectPrefabDirectory;
  try {
    const sceneSignal = AbortSignal.any([signal, request.signal, ...(download ? [] : [AbortSignal.timeout(30000)])]);
    const index = await readCharacterSpineEffectJson<SceneSource>(directory + "scene.json", sceneSignal, download);
    if (!isCharacterSpineSceneIndex(index)) {
      if (useLocalCharacterSpineEffects) return index;
      throw new Error("Unsupported hosted effect scene index");
    }
    const files = characterSpineSceneMotionFiles(index, motion);
    const [common, parts] = await Promise.all([
      readCharacterSpineEffectJson<CharacterSpineSceneCommon>(directory + index.common, sceneSignal, download),
      Promise.all(files.map(file => readCharacterSpineEffectJson<CharacterSpineSceneRows>(directory + file, sceneSignal, download))),
    ]);
    return assembleCharacterSpineScene(index, common, parts);
  } finally {
    request.abort();
  }
}
