import { characterSpineEffectPreviewActions } from "./characterSpineActions";
import type { CharacterSpineEffectMotion } from "./characterSpineEffectMotion";
import { mergeCharacterSpineEffectPrefabs, type CharacterSpineUnitEffectPrefabs } from "./characterSpineEffectScene";
import type { CharacterSpineEventEffectCatalog } from "./characterSpineEventEffects";
import { loadCharacterSpineSharedScene } from "./characterSpineSceneLoader";
import { selectShipSpineTextures } from "./shipSpineTextures";
import shipPrefabs from "./data/ship-spine-prefabs.json";
import { resolveCharacterSpineSkinContract, type CharacterSpineSkinContractCatalog } from "./characterSpineSkinContract";
import { characterSpineEffectPrefabDirectory, readCharacterSpineEffectJson } from "./cloudflareSpineEffects";

type MotionData = ConstructorParameters<typeof CharacterSpineEffectMotion>[0];
type AnimationDurations = Record<string, Record<string, Record<string, number>>>;
export type CharacterSpineRigEventProfile = Omit<CharacterSpineEventEffectCatalog, "materials" | "geometries" | "textures">;

export async function loadCharacterSpinePreviewMotion(unit: string, skinId: number, bundle: string | undefined,
  signal: AbortSignal, download?: typeof fetch) {
  const [unitData, contracts] = await Promise.all([
    readCharacterSpineEffectJson<MotionData>(`/spine/effects/units/${encodeURIComponent(unit)}.json`, signal, download),
    skinId ? readCharacterSpineEffectJson<CharacterSpineSkinContractCatalog>("/spine/effects/skin-contracts.json", signal, download) : null,
  ]);
  const motion = { ...unitData, actions: characterSpineEffectPreviewActions(unitData) };
  return contracts ? { ...motion, spineContract: resolveCharacterSpineSkinContract(contracts, skinId, bundle) } : motion;
}

export function readCharacterSpinePreviewPrefab<T>(file: string, signal: AbortSignal, download?: typeof fetch) {
  return readCharacterSpineEffectJson<T>(characterSpineEffectPrefabDirectory + file, signal, download);
}

export async function loadCharacterSpinePreviewScene(
  motion: MotionData, unit: string, skinId: number, signal: AbortSignal, download?: typeof fetch,
) {
  const [shared, durations] = await Promise.all([
    loadCharacterSpineSharedScene(motion, signal, download),
    readCharacterSpineEffectJson<AnimationDurations>("/spine/effects/animation-durations.json", signal, download),
  ]);
  signal.throwIfAborted();
  const eventFile = shared.spineEventEffects?.[unit]?.[String(skinId)];
  // The ship and the evolved unit use the very same ground/air prefabs.
  const owner = motion.unitStrId === "NKM_SHIP_A_SCAVENGER" ? "NKM_UNIT_SCAVENGER_MA_EVOLVE" : motion.unitStrId;
  const unitFile = shared.unitEffectPrefabs?.[owner];
  const unitFiles = typeof unitFile === "string" ? [unitFile] : [...(unitFile ?? [])];
  if (motion.unitStrId.startsWith("NKM_SHIP_")) {
    for (const name of shipPrefabs) {
      if (motion.prefabNames?.includes(name)) unitFiles.push(`unit-prefabs/ship/${name}.json`);
    }
  }
  let eventLoadError = "";
  const [eventCatalog, unitPrefabs] = await Promise.all([
    eventFile ? readCharacterSpinePreviewPrefab<CharacterSpineEventEffectCatalog>(eventFile, signal, download).catch(error => {
      if (download) throw error;
      eventLoadError = String(error);
      return null;
    }) : null,
    Promise.all(unitFiles.map(file => readCharacterSpinePreviewPrefab<CharacterSpineUnitEffectPrefabs>(file, signal, download))),
  ]);
  const catalog = unitPrefabs.reduce(mergeCharacterSpineEffectPrefabs, shared);
  return { durations, eventFile, eventCatalog, eventLoadError, catalog: selectShipSpineTextures(catalog, motion) };
}
