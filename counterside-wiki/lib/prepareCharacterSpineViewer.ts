import type { SpineModel } from "@/components/SpineViewer";
import type { CharacterSpineModels } from "./characterSpine";
import {
  loadLooseSpineAssets, loadSpineCardImage, loadSpineEffectImage, loadSpineModelAssets, readSpinePreviewTexture,
} from "./characterSpineAssetLoading";
import { characterEffectTextureFiles, type CharacterEffectMeshAssets } from "./characterSpineEffectMesh";
import { characterSpineBodyDissolveTexture, characterSpineEffectRigsForUnit, loadCharacterSpineEffectRigAssets } from "./characterSpineEffectRig";
import { loadSpineEmissionImages } from "./characterSpineEmission";
import {
  loadCharacterSpinePreviewMotion, loadCharacterSpinePreviewScene, readCharacterSpinePreviewPrefab,
  type CharacterSpineRigEventProfile,
} from "./characterSpinePreviewData";
import { characterSpineEffectPrefabDirectory } from "./cloudflareSpineEffects";
import { createStoryAssetDownload, type StoryDownloadCache } from "./storyAssetDownload";

export function prepareCharacterSpineViewer(
  models: CharacterSpineModels, unit: string | undefined, signal: AbortSignal, report: (progress: number) => void,
) {
  const files: StoryDownloadCache = new Map();
  const fetchAsset = createStoryAssetDownload(signal, files, undefined, "spine");
  let prepared = false;
  const download: typeof fetch = (input, init) => {
    const source = input instanceof Request ? input : new URL(input, window.location.href);
    const url = source instanceof Request ? source.url : source.href;
    if (prepared && !files.has(url)) return Promise.reject(new Error(`준비되지 않은 스파인 파일: ${url}`));
    return fetchAsset(source, init);
  };
  const modelJobs = new Map<string, SpineModel>();
  const bodyDissolves = new Set<string>();
  const effectJobs = new Map<string, () => Promise<void>>();
  const effectTextures = new Set<string>();
  const visitedEffects = new Set<string>();
  const base = (file = "") => new URL(characterSpineEffectPrefabDirectory + file, window.location.href);
  const image = (url: string, request: AbortSignal) => loadSpineEffectImage(url, request, download);

  function addModel(model: SpineModel) {
    modelJobs.set(JSON.stringify([model.id, model.jsonUrl, model.atlasUrl, model.textureUrl]), model);
  }

  for (const selection of [models, ...models.costumes]) {
    for (const model of [...selection.combat, ...selection.sd, ...selection.illustration, ...selection.cutin]) {
      addModel(model);
      for (const layer of model.backgroundLayers ?? []) addModel(layer.model);
    }
    for (const model of selection.combat) {
      const actor = model.combatUnitStrId ?? unit;
      if (!actor) continue;
      const skin = model.combatSkinId ?? ("id" in selection ? selection.id : 0);
      const dissolve = characterSpineBodyDissolveTexture(actor, model.jsonUrl);
      if (dissolve) bodyDissolves.add(dissolve);
      const key = JSON.stringify([actor, skin, model.bundle]);
      effectJobs.set(key, () => prepareEffects(actor, skin, model.bundle));
    }
  }

  async function prepareTextures(assets: CharacterEffectMeshAssets, url: URL) {
    const paths = new Set(Object.values(assets.textures).flatMap(characterEffectTextureFiles));
    await Promise.all([...paths].map(file => {
      const texture = new URL(file, url);
      if (effectTextures.has(texture.href)) return;
      effectTextures.add(texture.href);
      return readSpinePreviewTexture(texture, signal, download);
    }));
  }

  async function prepareEffects(actor: string, skin: number, bundle: string, companion = false) {
    const key = JSON.stringify([actor, skin, bundle]);
    if (visitedEffects.has(key)) return;
    visitedEffects.add(key);
    const motion = await loadCharacterSpinePreviewMotion(actor, skin, bundle, signal, download);
    if (companion || motion.actions?.length) {
      const { catalog, eventCatalog, eventFile } = await loadCharacterSpinePreviewScene(motion, actor, skin, signal, download);
      await prepareTextures(catalog, base());
      if (eventFile && eventCatalog) {
        await prepareTextures(eventCatalog, base(eventFile));
        if (eventCatalog.bodyEmission) await loadSpineEmissionImages(eventCatalog.bodyEmission, base(eventFile), signal, image);
      }
      for (const [name, source] of Object.entries(characterSpineEffectRigsForUnit(motion.unitStrId, skin))) {
        const file = catalog.spineRigEventEffects?.[name];
        await loadCharacterSpineEffectRigAssets(source, signal, image, download);
        if (file) {
          const profile = await readCharacterSpinePreviewPrefab<CharacterSpineRigEventProfile>(file, signal, download);
          if (profile.bodyEmission) await loadSpineEmissionImages(profile.bodyEmission, base(file), signal, image);
        }
      }
    }
    const definition = motion.visualCompanion;
    const selection = definition?.skins[String(skin)];
    if (definition && selection) {
      const model = selection.model;
      const { jsonText } = await loadLooseSpineAssets(model.jsonUrl, model.atlasUrl, model.textureUrl, signal, download);
      JSON.parse(jsonText);
      await prepareEffects(definition.unitStrId, selection.skinId, model.bundle, Boolean(motion.actions?.length));
    }
  }

  return (async () => {
    const total = modelJobs.size + bodyDissolves.size + effectJobs.size;
    let completed = 0;
    const advance = () => {
      signal.throwIfAborted();
      report(Math.floor(++completed / total * 100));
    };
    for (const model of modelJobs.values()) {
      if (model.kind === "image") {
        const { objectUrl } = await loadSpineCardImage(model.textureUrl, signal, download);
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      } else {
        const { jsonText } = await loadSpineModelAssets(model, signal, download);
        JSON.parse(jsonText);
      }
      advance();
    }
    for (const dissolve of bodyDissolves) {
      await image(dissolve, signal);
      advance();
    }
    for (const prepare of effectJobs.values()) {
      await prepare();
      advance();
    }
    signal.throwIfAborted();
    prepared = true;
    return download;
  })();
}
