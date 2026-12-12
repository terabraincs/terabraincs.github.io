import type { CharacterSpineEffectSceneCatalog } from './characterSpineEffectScene';
import type { CharacterSpineMotionData } from './characterSpineEffectMotion';

export const characterSpineSceneIndexKind = 'character-spine-scene-index-v1';

export const characterSpineSceneProfileKeys = [
  'spineEventEffects', 'unitEffectPrefabs', 'spineRigEventEffects',
] as const;

export const characterSpineSceneRowKeys = {
  nodes: 'path',
  players: 'nodePath',
  evaluators: 'nodePath',
  animators: 'nodePath',
  otherComponents: 'nodePath',
  prefabs: 'name',
  phaseRestartEvents: 'nodePath',
  phaseRandomRestartEvents: 'nodePath',
} as const satisfies Partial<Record<keyof CharacterSpineEffectSceneCatalog, string>>;

type ProfileKey = typeof characterSpineSceneProfileKeys[number];
type RowKey = keyof typeof characterSpineSceneRowKeys;
type SceneMetadata = Omit<CharacterSpineEffectSceneCatalog, RowKey | ProfileKey>;
type RowRun = readonly [start: number, rows: readonly unknown[]];

export interface CharacterSpineSceneIndex extends Pick<CharacterSpineEffectSceneCatalog, ProfileKey> {
  readonly kind: typeof characterSpineSceneIndexKind;
  readonly common: string;
  readonly packs: readonly { readonly file: string; readonly dependencies?: readonly number[] }[];
  readonly effects: Readonly<Record<string, number>>;
}

export type CharacterSpineSceneRows = Partial<Record<RowKey, readonly RowRun[]>>;

export interface CharacterSpineSceneCommon {
  readonly catalog: SceneMetadata;
  readonly rows: CharacterSpineSceneRows;
}

export function isCharacterSpineSceneIndex(value: { readonly kind?: string }): value is CharacterSpineSceneIndex {
  return value.kind === characterSpineSceneIndexKind;
}

export function characterSpineScenePackFiles(index: CharacterSpineSceneIndex, names: readonly string[]) {
  const pending = names.map(name => index.effects[name.toUpperCase()]).filter(Number.isInteger);
  const selected = new Set<number>();
  for (const pack of pending) {
    if (selected.has(pack)) continue;
    selected.add(pack);
    pending.push(...(index.packs[pack].dependencies ?? []));
  }
  return [...selected].map(pack => index.packs[pack].file);
}

export function characterSpineSceneMotionFiles(index: CharacterSpineSceneIndex,
  motion: Pick<CharacterSpineMotionData, 'prefabNames' | 'unit'>) {
  if (!motion.prefabNames) return index.packs.map(pack => pack.file);
  // These two hit effects can be selected without an authored effect cue.
  const names = new Set([...motion.prefabNames, 'AB_FX_HIT_B_BLUE_SMALL', 'AB_FX_HIT_SIMPLE']);
  function addTriggerNames(value: unknown) {
    if (typeof value === 'string') {
      if (Object.hasOwn(index.effects, value.toUpperCase())) names.add(value);
    } else if (value && typeof value === 'object') {
      for (const child of Object.values(value)) addTriggerNames(child);
    }
  }
  addTriggerNames(motion.unit.objectFieldLayers?.m_dicTriggerSet);
  return characterSpineScenePackFiles(index, [...names]);
}

export function assembleCharacterSpineScene(index: CharacterSpineSceneIndex, common: CharacterSpineSceneCommon,
  packs: readonly CharacterSpineSceneRows[]): CharacterSpineEffectSceneCatalog {
  const catalog: Record<string, unknown> = { ...common.catalog };
  for (const key of characterSpineSceneProfileKeys) {
    if (Object.hasOwn(index, key)) catalog[key] = index[key];
  }
  const parts = [common.rows, ...packs];
  for (const key of Object.keys(common.rows) as RowKey[]) {
    // Preserve the original order, including repeated source IDs shared by different roots.
    const runs = parts.flatMap(part => part[key] ?? []).sort(([left], [right]) => left - right);
    catalog[key] = runs.flatMap(([, rows]) => rows);
  }
  return catalog as unknown as CharacterSpineEffectSceneCatalog;
}
