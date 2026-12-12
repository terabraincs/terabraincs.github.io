import type { CharacterSpineEffectPrefabCatalog } from './characterSpineEffectPrefab';
import type { CharacterEffectLifecycleSource } from './characterSpineEffectLifecycle';

export interface CharacterEffectLifecyclePrefabSource extends CharacterEffectLifecycleSource {
  readonly rootPath: string;
  readonly distanceSorters: readonly { id: string; nodePath: string; distance: number; enabled: boolean }[];
}

/** Bind the complete original prefab to the explicit multi-player lifecycle.
 * CAB/PPtr identities select objects; native child/component order dispatches
 * callbacks. Geometry/GPU and manager promotion remain separate checks.
 */
export function selectCharacterSpineEffectLifecyclePrefab(
  catalog: CharacterSpineEffectPrefabCatalog, name: string,
): CharacterEffectLifecyclePrefabSource {
  const prefabs = catalog.prefabs.filter(value => value.name === name);
  if (prefabs.length !== 1) throw new Error(`Missing/ambiguous original lifecycle prefab ${name}`);
  const byPath = new Map(catalog.nodes.map(node => [node.path, node]));
  const nodes: CharacterSpineEffectPrefabCatalog['nodes'][number][] = [];
  const paths = new Set<string>();
  const gameObjects = new Map<string, string>();
  const callbackOrder: string[] = [];
  const players = new Map(catalog.players.map(player => [player.id, player]));
  const others = new Map(catalog.otherComponents.map(component => [component.id, component]));
  function visit(path: string, parent: string | null): void {
    const node = byPath.get(path);
    if (!node || node.parentPath !== parent || paths.has(path) || !node.sourceId || gameObjects.has(node.sourceId))
      throw new Error(`Missing or invalid original lifecycle hierarchy identity ${path}`);
    paths.add(path); nodes.push(node); gameObjects.set(node.sourceId, path);
    for (const id of node.componentIds) {
      if (players.has(id) || ['NKC_FX_DELAY_EXECUTER', 'NKC_FX_DISTANCE_SORT'].includes(others.get(id)?.type ?? '')) callbackOrder.push(id);
    }
    for (const child of node.children) visit(child, path);
  }
  visit(name, null);
  const rootIdentity = `${prefabs[0].cab.toLowerCase()}:${prefabs[0].pathId}`;
  if (nodes[0].sourceId !== rootIdentity) throw new Error('Lifecycle root does not match the original prefab PPtr');
  const delays: CharacterEffectLifecycleSource['delays'][number][] = [];
  const distanceSorters: CharacterEffectLifecyclePrefabSource['distanceSorters'][number][] = [];
  for (const node of nodes) for (const id of node.componentIds) {
    const component = others.get(id);
    if (!component) continue;
    const fields = component.fields;
    if (component.type === 'Animator') continue;
    if (component.type === 'NKC_FX_DISTANCE_SORT') {
      if (typeof fields.Distance !== 'number' || !Number.isFinite(fields.Distance) || node.path === name)
        throw new Error('Unsupported original DistanceSort binding');
      distanceSorters.push({ id, nodePath: node.path, distance: Math.fround(fields.Distance), enabled: fields.m_Enabled === 1 });
      continue;
    }
    if (component.type !== 'NKC_FX_DELAY_EXECUTER') throw new Error(`Unverified full lifecycle component ${component.type}`);
    if (!Array.isArray(fields.Sequence)) throw new Error('Missing original delay sequence');
    delays.push({ id, nodePath: node.path, source: {
      duration: Number(fields.Duration), timeScale: Number(fields.TimeScale), gameTimeScale: Number(fields.GameTimeScale),
      enabled: fields.m_Enabled === 1, autoStart: !!fields.AutoStart, autoDisable: !!fields.AutoDisable, loop: !!fields.Loop,
      sequence: fields.Sequence.map((entry: { enabled: boolean; m_Type: 0 | 1; m_StartTime: number }, index: number) => {
        const refs = component.references.filter(reference => reference.field === `Sequence[${index}].m_Obj`);
        if (refs.length !== 1 || !refs[0].resolved) throw new Error('Unresolved original delay target PPtr');
        const target = gameObjects.get(`${refs[0].cab.toLowerCase()}:${refs[0].pathId}`);
        if (!target) throw new Error('Delay target is outside the original prefab hierarchy');
        return { enabled: !!entry.enabled, type: entry.m_Type, start: entry.m_StartTime, target };
      }),
    } });
  }
  const animators = catalog.animators.filter(animator => paths.has(animator.nodePath));
  const manual = catalog.manualAnimators?.filter(animator => paths.has(animator.nodePath)) ?? [];
  if (animators.length || manual.length !== 1 || manual[0].nodePath !== name
    || nodes.flatMap(node => node.componentIds).filter(id => others.get(id)?.type === 'Animator').length !== 1)
    throw new Error('Full lifecycle requires one original manual root Animator');
  if (!nodes[0].componentIds.includes(manual[0].id)) throw new Error('Manual Animator is not bound to the source root component');
  return { rootPath: name, nodes, players: catalog.players.filter(player => paths.has(player.nodePath)),
    evaluators: catalog.evaluators.filter(evaluator => paths.has(evaluator.nodePath)),
    animators, manualAnimator: manual[0], callbackOrder, delays, distanceSorters };
}
