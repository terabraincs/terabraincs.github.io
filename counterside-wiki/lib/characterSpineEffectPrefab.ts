import { CharacterSpineEffectFxm, type CharacterFxmActivationEvent, type CharacterFxmAnimatorCurve, type CharacterFxmContext, type CharacterFxmDelay, type CharacterFxmFields, type CharacterFxmRandomRestart,
  type CharacterFxmEvaluator, type CharacterFxmFrame, type CharacterFxmNode, type CharacterFxmPlayer, type CharacterFxmSource, type CharacterFxmVec3, type CharacterFxmVec4 } from './characterSpineEffectFxm';
import { CharacterSpineEffectRandom } from './characterSpineEffectRandom';
import { characterEffectWorldQuaternion } from './characterSpineEffectTransform';
import { characterEffectEulerQuaternion, characterEffectQuaternionEuler } from './characterSpineEffectRotation';
import type { CharacterEffectAnimatorSource } from './characterSpineEffectAnimator';
import { isWorldAxisDistanceCircleLengthStretch, isWorldDistanceCircleLengthStretch, type CharacterWorldParticleRenderer, type CharacterWorldParticleSource,
  type CharacterWorldParticleSprite } from './characterSpineWorldParticles';
import type { CharacterParticleShapeMesh } from './characterSpineMeshEmission';

interface SourceReference { field: string; cab: string; pathId: string; resolved: boolean }
interface SourceComponent {
  id: string;
  nodePath: string;
  type: string;
  fields: CharacterFxmFields;
  references: readonly SourceReference[];
  particleMesh?: string;
  particleSprite?: CharacterWorldParticleSprite;
  particleShapeMask?: { sourceId: string; width: number; height: number; alpha: string; rgbMatchesAlpha?: true };
  particleShapeRedMask?: { sourceId: string; width: number; height: number; red: string };
  particleShapeMesh?: CharacterParticleShapeMesh;
  particleStaticPhysics?: { forceSourceId: string; colliderSourceId: string; colliderLayer: number };
  particleCircleCollider?: { sourceId: string; layer: number };
  particleBoxCollider?: { sourceId: string; layer: number };
  /** Authored collision layer with no collider in this effect's source closure. */
  particleEmptyCollisionLayer?: number;
}
interface SourceNode extends CharacterFxmNode {
  readonly children: readonly string[]; readonly componentIds: readonly string[];
  readonly sourceHierarchyPath?: string;
}
export type CharacterParticleAnimatorProperty = 'EmissionModule.rateOverTime.scalar' | 'NoiseModule.sizeAmount.scalar'
  | 'InitialModule.startSpeed.scalar' | 'InitialModule.startLifetime.scalar' | 'InitialModule.startLifetime.minScalar'
  | 'VelocityModule.speedModifier.minScalar' | 'ShapeModule.radius.value';
export type CharacterParticleAnimatorTrack = CharacterFxmAnimatorCurve & { readonly property: CharacterParticleAnimatorProperty };

export interface CharacterSpineEffectPrefabCatalog extends CharacterFxmSource {
  readonly particleControlOnly?: boolean;
  readonly localParticleEvents?: readonly string[];
  /** Audited local emitters using the Spine-event particle render mode. */
  readonly localSpineParticleEvents?: readonly string[];
  readonly localDistanceEmitters?: Readonly<Record<string, readonly {
    readonly playerId: string;
    readonly animatorId: string;
    readonly targets: readonly string[];
    readonly rate: CharacterFxmAnimatorCurve;
  }[]>>;
  /** Per-prefab promotion after original manager, particles and GPU verification. */
  readonly worldParticleContracts?: Readonly<Record<string, {
    readonly branch: 'fresh-base-world-v1' | 'damage-phase-world-v1' | 'spine-event-world-v1';
    readonly sourcePointer: string;
    readonly leftFacingVerified?: true;
    /** Empty EffectStart leaves the source controller's default layer active. */
    readonly emptyAnimationUsesDefault?: true;
    readonly rotatingCircleEmitter?: true;
    readonly carryParticlesFrom?: string | readonly string[];
    readonly particleAnimator?: { readonly id: string; readonly tracks: readonly CharacterParticleAnimatorTrack[] };
    readonly detachedVisualPlayer?: string;
  }>>;
  readonly nodes: readonly SourceNode[];
  readonly prefabs: readonly { name: string; cab: string; pathId: string }[];
  readonly externalDelayRestarts?: Readonly<Record<string, readonly {
    readonly delayId: string; readonly targetEffect: string; readonly targetPath: string;
  }[]>>;
  readonly otherComponents: readonly SourceComponent[];
  /** Explicit one-layer controllers used only by the separate lifecycle path. */
  readonly manualAnimators?: readonly CharacterEffectAnimatorSource[];
  readonly phaseRestartEvents?: readonly CharacterFxmActivationEvent[];
  readonly phaseRandomRestartEvents?: readonly CharacterFxmRandomRestart[];
}
export interface CharacterSpineEffectPrefabSource extends CharacterFxmSource {
  readonly nodes: readonly SourceNode[];
  readonly rootPath: string;
  readonly detachedVisualPlayer?: CharacterFxmPlayer;
  readonly randomActivators: readonly { id: string; nodePath: string; targetPath: string; rate: number; enabled: boolean }[];
  readonly distanceSorters: readonly { id: string; nodePath: string; distance: number; enabled: boolean; tilted: boolean }[];
}

/** Resolve an exact prefab and its original Transform children; no name/substring aliases. */
export function selectCharacterSpineEffectPrefab(catalog: CharacterSpineEffectPrefabCatalog, name: string,
  worldSpriteEvent = false, damageEffectPhase = false, externalStopIds: readonly string[] = [],
  hasAttachedParent = false, stationaryWorldRoot = false, endsWithAnimator = false,
  externalRestartPaths: readonly string[] = []): CharacterSpineEffectPrefabSource {
  const matches = catalog.prefabs.filter(prefab => prefab.name === name);
  if (matches.length !== 1) throw new Error(`Missing/ambiguous source effect prefab ${name}`);
  const allNodes = new Map(catalog.nodes.map(node => [node.path, node]));
  const selected: SourceNode[] = [];
  const paths = new Set<string>();
  function visit(path: string, parent: string | null): void {
    const node = allNodes.get(path);
    if (!node || node.parentPath !== parent || paths.has(path)) throw new Error(`Invalid source effect hierarchy ${path}`);
    paths.add(path); selected.push(node);
    for (const child of node.children) visit(child, path);
  }
  visit(matches[0].name, null);
  const players = catalog.players.filter(player => paths.has(player.nodePath));
  const evaluators = catalog.evaluators.filter(evaluator => paths.has(evaluator.nodePath));
  const localComponents = catalog.otherComponents.filter(component => paths.has(component.nodePath));
  const externalDelayTargets = new Map<string, Map<string, string>>();
  for (const route of catalog.externalDelayRestarts?.[name] ?? []) {
    const delay = localComponents.find(component => component.id === route.delayId && component.type === 'NKC_FX_DELAY_EXECUTER');
    const target = catalog.players.find(player => player.nodePath === route.targetPath);
    if (!worldSpriteEvent || !delay || !target || target.fields.m_Enabled !== 1 || target.fields.AutoStart !== 1 || target.fields.Loop
      || !allNodes.get(route.targetPath)?.activeSelf || route.targetEffect === name || !route.targetPath.startsWith(route.targetEffect + '/')
      || catalog.prefabs.filter(prefab => prefab.name === route.targetEffect).length !== 1)
      throw new Error('Unsupported original cross-effect delay target');
    const pointer = target.fields.m_GameObject as { m_FileID: number; m_PathID: string };
    const id = target.id.split(':')[0].toLowerCase() + ':' + pointer.m_PathID;
    const targets = externalDelayTargets.get(delay.id) ?? new Map<string, string>();
    targets.set(id, route.targetPath);
    externalDelayTargets.set(delay.id, targets);
  }
  const components = [...players, ...evaluators, ...localComponents];
  const gameObjects = new Map<string, string>();
  for (const component of components) {
    const pointer = component.fields.m_GameObject as { m_FileID: number; m_PathID: string };
    if (!pointer || pointer.m_FileID !== 0) throw new Error('Unsupported source component GameObject pointer');
    const key = `${component.id.split(':')[0].toLowerCase()}:${pointer.m_PathID}`;
    const prior = gameObjects.get(key);
    if (prior && prior !== component.nodePath) throw new Error('Ambiguous source GameObject binding');
    gameObjects.set(key, component.nodePath);
  }
  gameObjects.set(`${matches[0].cab.toLowerCase()}:${matches[0].pathId}`, matches[0].name);
  const others = new Map(localComponents.map(component => [component.id, component]));
  const delays: CharacterFxmDelay[] = [];
  const randomActivators: CharacterSpineEffectPrefabSource['randomActivators'][number][] = [];
  const distanceSorters: CharacterSpineEffectPrefabSource['distanceSorters'][number][] = [];
  const delayedActivation = worldSpriteEvent || damageEffectPhase || endsWithAnimator;
  const worldParentComponents = localComponents.filter(row => row.type === 'NKC_FX_ACTIVE_ON_WORLD_SPACE');
  const worldParentDelays = new Set<string>();
  for (const node of selected) for (const id of node.componentIds) {
    const component = others.get(id);
    if (!component) continue;
    const particleControlMetadata = (catalog.particleControlOnly || catalog.localParticleEvents?.includes(name)
      || catalog.worldParticleContracts?.[name])
      && ['ParticleSystem', 'ParticleSystemRenderer', 'NKC_FX_PARTICLE_SYSTEM_SYNC_FLAG',
        'NKC_FX_PTC_SELECTED_SEED', 'NKC_FX_PARTICLE_SYSTEM_STOP_ACTION', 'CircleCollider2D', 'BoxCollider2D', 'ParticleSystemForceField', 'CapsuleCollider2D'].includes(component.type);
    if (component.type === 'NKC_FX_DELAY_EXECUTER') {
      const { Duration, TimeScale, GameTimeScale, TimeMode, AutoStart, AutoDisable, Loop, Sequence, m_Enabled } = component.fields;
      if (m_Enabled !== 1 || TimeMode !== 0 || (AutoDisable && !delayedActivation) || typeof Duration !== 'number'
        || !Number.isFinite(Duration) || Duration < 0 || (Duration === 0 && Loop !== 0)
        || typeof GameTimeScale !== 'number' || typeof TimeScale !== 'number' || !(TimeScale > 0) || !Array.isArray(Sequence)) throw new Error('Unsupported FXM delay clock');
      const sequence = Sequence.flatMap((entry, index) => {
        if (!entry.enabled) return [];
        const ref = component.references.find(value => value.field === `Sequence[${index}].m_Obj`);
        const type = entry.m_Type;
        const activatesObject = type === 0 || type === 1;
        const worldParent = type === 6 || type === 7;
        const targetId = ref?.resolved ? `${ref.cab.toLowerCase()}:${ref.pathId}` : undefined;
        const externalTarget = type === 3 && targetId ? externalDelayTargets.get(component.id)?.get(targetId) : undefined;
        const targetPath = targetId && (externalTarget ?? gameObjects.get(targetId)
          ?? (activatesObject || type === 8 ? selected.find(node => node.sourceId === targetId)?.path : undefined));
        const restartMode = entry.m_RestartMode === 'activate' || entry.m_RestartMode === 'if-stopped'
          ? entry.m_RestartMode : undefined;
        const restartTargets = type === 8 && Array.isArray(entry.m_RestartTargets)
          ? entry.m_RestartTargets as string[] : undefined;
        const eventRestart = type === 8 && delayedActivation && (restartMode !== undefined || restartTargets !== undefined);
        const worldParentComponent = worldParentComponents.find(row => row.nodePath === node.path);
        const world = worldParentComponent?.fields.World as { m_FileID: number; m_PathID: string } | undefined;
        const worldParentAction = worldParent && worldSpriteEvent && targetPath === node.path && node.path !== name
          && worldParentComponent?.fields.m_Enabled === 1 && world?.m_FileID === 0 && world.m_PathID === '0';
        if (worldParentAction) worldParentDelays.add(node.path);
        if ((activatesObject ? !delayedActivation : !eventRestart && !worldParentAction && type !== 3 && type !== 4 && type !== 5)
          || !Number.isFinite(entry.m_StartTime) || entry.m_StartTime < 0 || !targetPath || (!paths.has(targetPath) && !externalTarget))
          throw new Error('Unsupported FXM delay cue');
        return [{ type, enabled: true, start: entry.m_StartTime, target: targetPath,
          ...(eventRestart ? { restartMode, restartTargets } : {}) }];
      });
      delays.push({ id, nodePath: node.path, source: { enabled: true, autoStart: AutoStart === 1, autoDisable: AutoDisable === 1, loop: Loop === 1,
        duration: Duration, timeScale: TimeScale, gameTimeScale: GameTimeScale, sequence } });
      continue;
    }
    if (component.type === 'NKC_FX_ACTIVE_ON_WORLD_SPACE') continue;
    if (!particleControlMetadata && !['NKC_FX_RANDOM_ACTIVATER', 'NKC_FX_DISTANCE_SORT', 'Animator', 'NKC_FX_ANIMATOR_UPDATE_SYNC', 'SortingGroup'].includes(component.type)) throw new Error(`Unsupported source prefab component ${component.type}`);
    if (component.type === 'NKC_FX_DISTANCE_SORT') {
      const distance = component.fields.Distance;
      if (typeof distance !== 'number' || !Number.isFinite(distance)) throw new Error('Invalid source DistanceSort distance');
      if (node.path === matches[0].name && !hasAttachedParent)
        throw new Error('DistanceSort root semantics require an explicit original parent hierarchy');
      let tilted = false;
      for (let ancestor: SourceNode | undefined = node; ancestor; ancestor = ancestor.parentPath ? allNodes.get(ancestor.parentPath) : undefined) {
        tilted ||= Boolean(ancestor.localRotation[0] || ancestor.localRotation[1]);
      }
      distanceSorters.push({ id, nodePath: node.path, distance: Math.fround(distance), enabled: component.fields.m_Enabled === 1, tilted });
      continue;
    }
    if (component.type !== 'NKC_FX_RANDOM_ACTIVATER') continue;
    const refs = component.references.filter(reference => reference.field === 'Obj');
    if (refs.length !== 1 || !refs[0].resolved) throw new Error('Missing source RandomActivater Obj');
    const targetPath = gameObjects.get(`${refs[0].cab.toLowerCase()}:${refs[0].pathId}`);
    const rate = component.fields.rate;
    if (!targetPath || !paths.has(targetPath) || typeof rate !== 'number' || !Number.isFinite(rate)) throw new Error('Invalid source RandomActivater binding/rate');
    randomActivators.push({ id, nodePath: node.path, targetPath, rate: Math.fround(rate), enabled: component.fields.m_Enabled === 1 });
  }
  for (const component of worldParentComponents) {
    const delay = delays.find(row => row.nodePath === component.nodePath
      && (row.source.autoStart || externalRestartPaths.includes(row.nodePath)) && !row.source.loop);
    const sequence = delay?.source.sequence.filter(row => row.type === 6 || row.type === 7);
    if (!worldParentDelays.has(component.nodePath) || !delay || !sequence
      || sequence.length !== 2 || sequence[0].type !== 6 || sequence[0].start !== 0
      || sequence[1].type !== 7 || sequence[1].start !== delay.source.duration)
      throw new Error('Unsupported source delayed world parent binding');
  }
  const animators = catalog.animators.filter(animator => paths.has(animator.nodePath));
  const restartEvents = catalog.phaseRestartEvents?.filter(event => paths.has(event.nodePath)) ?? [];
  const randomRestartEvents = damageEffectPhase
    ? catalog.phaseRandomRestartEvents?.filter(event => paths.has(event.nodePath)) ?? [] : [];
  for (const { choices } of randomRestartEvents) {
    if (!choices.some(choice => choice.weight > 0) || choices.some(choice =>
      !Number.isFinite(choice.weight) || choice.weight < 0 || !Number.isFinite(choice.probability)
      || choice.probability < 0 || choice.probability > 1
      || !(players.some(player => player.nodePath === choice.targetPath) || delays.some(delay => delay.nodePath === choice.targetPath))))
      throw new Error('Invalid source random restart target');
  }
  for (const event of restartEvents) {
    const { targetPath, operation } = event;
    if ((operation === 'enable' || operation === 'disable') && paths.has(targetPath)) continue;
    if (operation === 'set-renderer-enabled') {
      if (!paths.has(targetPath) || !allNodes.get(targetPath)?.renderers?.some(renderer => renderer.id === event.rendererId)
        || typeof event.enabled !== 'boolean') throw new Error('Invalid authored FXM renderer activation');
      continue;
    }
    const player = players.find(player => player.nodePath === targetPath);
    if (operation === 'pause' || operation === 'set-time-scale') {
      if (!player || (operation === 'set-time-scale' && (!Number.isFinite(event.timeScale) || event.timeScale < 0)))
        throw new Error('Invalid authored FXM player clock operation');
      continue;
    }
    if (!player && !delays.some(delay => delay.nodePath === targetPath))
      throw new Error('FXM restart event requires a local player or executer');
  }
  for (const delay of delays) for (const { target: targetPath, type, restartTargets } of delay.source.sequence) {
    if (type === 8 && restartTargets) {
      if (!targetPath.startsWith(delay.nodePath + '/') || !restartTargets.length || restartTargets.some(path =>
        typeof path !== 'string' || !path.startsWith(targetPath + '/')
        || !(players.some(player => player.nodePath === path) || delays.some(child => child.nodePath === path))))
        throw new Error('FXM event requires original child players or delay executers');
      continue;
    }
    const targetPlayer = players.find(player => player.nodePath === targetPath);
    if (type === 8 && targetPlayer || (type === 6 || type === 7) && worldParentDelays.has(targetPath)) continue;
    const delayParent = allNodes.get(delay.nodePath)?.parentPath;
    const animatorRestart = type === 3 && delay.source.autoStart && !delay.source.loop && targetPlayer
      && animators.some(animator => animator.activeTracks.some(track => track.targetPath === delay.nodePath
        || (track.targetPath === delayParent && allNodes.get(targetPath)?.parentPath === delayParent)));
    const siblingWorldRestart = worldSpriteEvent && type === 3 && delay.source.autoStart && !delay.source.loop
      && targetPlayer?.fields.SimulationSpace === 0 && Boolean(delayParent)
      && allNodes.get(targetPath)?.parentPath === delayParent;
    const externalRestart = type === 3 && [...externalDelayTargets.get(delay.id)?.values() ?? []].includes(targetPath);
    if (!(type === 0 || type === 1 || targetPlayer || externalRestart || delays.some(child => child.nodePath === targetPath))
      || !(targetPath.startsWith(delay.nodePath + '/') || animatorRestart || siblingWorldRestart || externalRestart
        || (damageEffectPhase && (type === 4 || type === 5) && targetPath !== delay.nodePath)))
      throw new Error('FXM delay cue requires a supported local player or executer');
  }
  const detachedId = catalog.worldParticleContracts?.[name]?.detachedVisualPlayer;
  const detachedVisualPlayer = detachedId ? players.find(player => player.id === detachedId) : undefined;
  if (detachedId) {
    const player = detachedVisualPlayer;
    const member = player?.memberIds.length === 1 ? evaluators.find(row => row.id === player.memberIds[0]) : undefined;
    const delayedParticle = damageEffectPhase && catalog.worldParticleContracts?.[name]?.branch === 'damage-phase-world-v1'
      && player?.fields.SimulationSpace === 0 && player.fields.m_Enabled === 1
      && !player.fields.AutoStart && !player.fields.AutoDisable && !player.fields.Loop
      && member?.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' && member.fields.ActionType === 0
      && (member.nodePath === player.nodePath || member.nodePath.startsWith(player.nodePath + '/')) && member.targetPaths?.length === 1
      && member.targetPaths.every(path => path !== null && path.startsWith(player.nodePath + '/')
        && localComponents.some(system => system.type === 'ParticleSystem' && system.nodePath === path
          && system.fields.moveWithTransform === 0 && system.fields.scalingMode === 1 && system.fields.playOnAwake === false)
        && localComponents.some(renderer => renderer.type === 'ParticleSystemRenderer' && renderer.nodePath === path
          && renderer.fields.m_RenderMode === 4 && renderer.fields.m_RenderAlignment === 1 && renderer.particleMesh))
      && delays.some(delay => delay.source.autoStart && !delay.source.loop
        && allNodes.get(delay.nodePath)?.parentPath === allNodes.get(player.nodePath)?.parentPath
        && delay.source.sequence.some(cue => cue.enabled && cue.type === 3 && cue.target === player.nodePath)
        && animators.some(animator => animator.id === catalog.worldParticleContracts?.[name]?.sourcePointer
          && animator.syncGroups.some(group => group.delayPaths?.includes(delay.nodePath))
          && animator.activeTracks.some(track => delay.nodePath === track.targetPath
            || delay.nodePath.startsWith(track.targetPath + '/'))));
    // The damage phase can restart one detached FXM player whose descendants
    // emit a World particle system. The source delay, player and particle share
    // the same Animator sync group.
    const delayedWorldBurst = damageEffectPhase && catalog.worldParticleContracts?.[name]?.branch === 'damage-phase-world-v1'
      && player?.fields.SimulationSpace === 0 && player.fields.m_Enabled === 1
      && !player.fields.AutoStart && !player.fields.AutoDisable && !player.fields.Loop && !player.fields.SingleGO
      && member?.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' && member.fields.ActionType === 0
      && member.fields.StartTime === 0 && member.fields.SeedType === 1
      && member.nodePath.startsWith(player.nodePath + '/') && member.targetPaths?.length === 1
      && member.targetPaths.every(path => path !== null && allNodes.get(path)?.parentPath === member.nodePath
        && localComponents.some(system => system.type === 'ParticleSystem' && system.nodePath === path
          && system.fields.moveWithTransform === 1 && system.fields.scalingMode === 0
          && system.fields.playOnAwake === false && system.fields.looping === false)
        && localComponents.some(renderer => renderer.type === 'ParticleSystemRenderer' && renderer.nodePath === path
          && renderer.fields.m_RenderMode === 0 && renderer.fields.m_RenderAlignment === 0)
        && delays.some(delay => delay.source.autoStart && delay.source.loop === false
          && allNodes.get(player.nodePath)?.parentPath === delay.nodePath
          && delay.source.sequence.some(cue => cue.enabled && cue.type === 3 && cue.start === 0 && cue.target === player.nodePath)
          && animators.some(animator => animator.id === catalog.worldParticleContracts?.[name]?.sourcePointer
            && animator.syncGroups.some(group => group.delayPaths?.includes(delay.nodePath)
              && group.playerIds.includes(player.id) && group.particlePaths?.includes(path))
            && Object.values(animator.baseStates ?? {}).some(state =>
              state.activeTracks.some(track => track.targetPath === delay.nodePath && track.keys[0]?.value === 1)))));
    const members = player?.memberIds.map(id => evaluators.find(row => row.id === id)) ?? [];
    const materials = members.filter(row => row?.type === 'NKC_FXM_MATERIAL');
    const scale = members.find(row => row?.type === 'NKC_FXM_SCALE');
    const delayedMaterialGroup = damageEffectPhase && catalog.worldParticleContracts?.[name]?.branch === 'damage-phase-world-v1'
      && player?.fields.SimulationSpace === 0 && player.fields.m_Enabled === 1
      && !player.fields.AutoStart && !player.fields.AutoDisable && !player.fields.Loop
      && player.fields.Duration === 2 && player.fields.TimeScale === 1 && player.fields.RandomMode === 0
      && members.length === 3 && materials.length === 2 && scale !== undefined
      && scale.fields.UseMultiTargets === 0 && scale.targetPath === scale.nodePath
      && scale.nodePath.startsWith(player.nodePath + '/') && scale.fields.StartTime === 0
      && materials.every(row => row !== undefined && row.fields.SyncRenderer === 1 && row.fields.StartTime === 0
        && row.targetPath === row.nodePath && row.nodePath.startsWith(player.nodePath + '/')
        && allNodes.get(row.nodePath)?.renderers?.some(renderer => renderer.id === row.targetId && renderer.enabled === false))
      && materials.some(row => row?.nodePath.startsWith(scale.nodePath + '/'))
      && !players.some(other => other !== player && other.nodePath.startsWith(player.nodePath + '/'))
      && !animators.some(animator => animator.syncGroups.some(group => group.playerIds.includes(player.id)))
      && delays.some(delay => delay.source.autoStart && !delay.source.loop
        && allNodes.get(player.nodePath)?.parentPath === delay.nodePath
        && delay.source.sequence.some(cue => cue.enabled && cue.type === 3 && cue.target === player.nodePath)
        && animators.some(animator => animator.id === catalog.worldParticleContracts?.[name]?.sourcePointer
          && animator.syncGroups.some(group => group.delayPaths?.includes(delay.nodePath))
          && animator.activeTracks.some(track => delay.nodePath === track.targetPath
            || delay.nodePath.startsWith(track.targetPath + '/'))));
    if (!delayedParticle && !delayedWorldBurst && !delayedMaterialGroup) {
    if (!damageEffectPhase || catalog.worldParticleContracts?.[name]?.branch !== 'damage-phase-world-v1'
      || !player || player.nodePath === name || player.fields.SimulationSpace !== 0 || player.fields.AutoStart || player.fields.AutoDisable
      || player.fields.Loop || player.fields.m_Enabled !== 1 || member?.type !== 'NKC_FXM_MATERIAL' || member.fields.SyncRenderer !== 1
      || !member.nodePath.startsWith(player.nodePath + '/') || member.targetPath !== member.nodePath
      || !allNodes.get(member.nodePath)?.renderers?.some(renderer => renderer.id === member.targetId && renderer.enabled === false)
      || !delays.some(delay => delay.source.sequence.some(cue => cue.enabled && cue.type === 3 && cue.target === player.nodePath)
        && allNodes.get(player.nodePath)?.parentPath === delay.nodePath
        && animators.some(animator => animator.id === catalog.worldParticleContracts?.[name]?.sourcePointer
          && animator.syncGroups.some(group => group.playerIds.includes(player.id) && group.delayPaths?.includes(delay.nodePath))
          && restartEvents.some(event => event.targetPath === delay.nodePath && event.operation === undefined
            && animator.activeTracks.some(track => track.targetPath === event.nodePath)))))
      throw new Error('Missing original detached visual player, synchronized delay, or material renderer');
    }
  }
  const within = (path: string, root: string) => {
    for (let node = allNodes.get(path); node; node = node.parentPath ? allNodes.get(node.parentPath) : undefined)
      if (node.path === root) return true;
    return false;
  };
  const hasTimedActivation = (path: string) => worldSpriteEvent && delays.some(({ source }) =>
    source.autoStart && !source.loop && source.sequence.some(start =>
      start.enabled && start.type === 0 && within(path, start.target) && source.sequence.some(stop =>
        stop.enabled && stop.type === 1 && stop.target === start.target && stop.start > start.start)));
  if (!damageEffectPhase && !endsWithAnimator && delays.some(delay => delay.source.loop && !externalStopIds.includes(delay.id)
    && !hasTimedActivation(delay.nodePath) && !delays.some(parent =>
      parent.source.sequence.some(cue => cue.type === 5 && cue.target === delay.nodePath))))
    throw new Error('Looping FXM event delay has no authored stop cue');
  const dormantPlayerIds = new Set<string>();
  if (players.length > 1) {
    const byId = new Map(evaluators.map(evaluator => [evaluator.id, evaluator]));
    const siblingChannels = {
      NKC_FXM_ROTATE: 'rotation', NKC_FXM_ROTATION: 'rotation',
      NKC_FXM_POSITION: 'position', NKC_FXM_TRANSLATE: 'position',
      NKC_FXM_SPRITE: 'sprite', NKC_FXM_SPRITE_PMA: 'sprite', NKC_FXM_SCALE: 'scale',
    } as Partial<Record<CharacterFxmEvaluator['type'], string>>;
    const animatorHasBaseStates = animators.some(animator => animator.baseStates !== undefined);
    const independentActiveTracks = animators.length === 1 && players.every(player =>
      animators[0].activeTracks.some(track => within(player.nodePath, track.targetPath)
        || restartEvents.some(event => within(event.nodePath, track.targetPath)
          && (event.targetPath === player.nodePath || (event.operation === 'enable'
            && player.fields.AutoStart === 1 && within(player.nodePath, event.targetPath))))));
    const directAnimatorTracks = endsWithAnimator && independentActiveTracks;
    const sharedPhaseTracks = damageEffectPhase && independentActiveTracks
      ? Object.values(animators[0].baseStates ?? {}) : [];
    const enabledLocal = (player: CharacterFxmPlayer) => player.fields.SimulationSpace === 1
      && player.fields.m_Enabled === 1 && !player.fields.AutoDisable;
    const localAutoStart = (player: CharacterFxmPlayer) => enabledLocal(player) && player.fields.AutoStart === 1;
    const delayedLocalStart = (player: CharacterFxmPlayer) => enabledLocal(player) && !player.fields.AutoStart
      && delays.some(({ source }) => source.autoStart && !source.loop && source.sequence.some(cue =>
        cue.enabled && cue.type === 3 && cue.target === player.nodePath));
    const startsWithDelay = (player: CharacterFxmPlayer, delay: typeof delays[number]) => enabledLocal(player)
      && !player.fields.Loop && allNodes.get(player.nodePath)?.parentPath === delay.nodePath
      && delay.source.sequence.some(cue => cue.enabled && cue.target === player.nodePath
        && cue.type === (player.fields.AutoStart ? 0 : 3));
    const nextPhaseSpriteTransition = (sprite: CharacterFxmEvaluator, player: CharacterFxmPlayer, path: string) => {
      const group = allNodes.get(player.nodePath)?.parentPath;
      if (!group || allNodes.get(group)?.parentPath !== allNodes.get(path)?.parentPath) return false;
      const writers = evaluators.filter(other => other.type === 'NKC_FXM_SPRITE_PMA'
        && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path));
      if (writers.length !== 2) return false;
      const start = writers.find(other => other.fields.ResetMode === 2);
      const fade = writers.find(other => other.fields.ResetMode === 0);
      if (!start || !fade) return false;
      const starts = players.find(other => other.memberIds.includes(start.id));
      const fades = players.find(other => other.memberIds.includes(fade.id));
      if (!starts || !fades || starts === fades || (sprite === start && starts !== player) || (sprite === fade && fades !== player)
        || ![starts, fades].every(other => enabledLocal(other) && !other.fields.AutoStart && !other.fields.Loop
          && allNodes.get(other.nodePath)?.parentPath === group)) return false;
      const startEvent = restartEvents.find(event => event.targetPath === starts.nodePath && event.operation === undefined);
      const fadeEvent = restartEvents.find(event => event.targetPath === fades.nodePath && event.operation === undefined);
      if (!startEvent || !fadeEvent || startEvent.nodePath === fadeEvent.nodePath) return false;
      const calls = (owner: CharacterFxmPlayer) => owner.memberIds.flatMap(id => {
        const event = byId.get(id);
        if (event?.type !== 'NKC_FXM_EVENT' || event.fields.Duration !== 0 || event.fields.StartTime !== 0
          || event.fields.ProbFxEvent !== 1) return [];
        const value = event.fields.Evt as { m_PersistentCalls?: { m_Calls?: {
          m_Target: { m_FileID: number; m_PathID: string }; m_MethodName: string; m_Mode: number;
          m_CallState: number; m_Arguments?: { m_BoolArgument?: number | boolean };
        }[] } } | undefined;
        return (value?.m_PersistentCalls?.m_Calls ?? []).filter(call => call.m_CallState === 2 && call.m_Target.m_FileID === 0)
          .map(call => ({ ...call, targetId: event.id.split(':')[0] + ':' + call.m_Target.m_PathID }));
      });
      const startCalls = calls(starts);
      const fadeCalls = calls(fades);
      return startCalls.length === 2 && fadeCalls.length === 1
        && startCalls.every(call => call.m_MethodName === 'SetActive' && call.m_Mode === 6)
        && startCalls.some(call => call.targetId === allNodes.get(path)?.sourceId && Boolean(call.m_Arguments?.m_BoolArgument))
        && startCalls.some(call => call.targetId !== allNodes.get(path)?.sourceId && !call.m_Arguments?.m_BoolArgument)
        && fadeCalls[0].m_MethodName === 'Stop' && fadeCalls[0].m_Mode === 1 && fadeCalls[0].targetId === starts.id;
    };
    // Two source cue players fade the same initially disabled sibling sprite.
    // Each player stops its counterpart before writing the original color curve.
    const cueSpriteFadePair = (path: string, sprite: CharacterFxmEvaluator, player: CharacterFxmPlayer) => {
      const target = allNodes.get(path);
      const group = target?.parentPath;
      if (!worldSpriteEvent || !group || !target.renderers?.some(renderer => renderer.id === sprite.targetId && !renderer.enabled))
        return false;
      const writers = evaluators.filter(row => row.type === 'NKC_FXM_SPRITE_PMA'
        && (row.fields.UseMultiTargets ? row.targetPaths?.includes(path) : row.targetPath === path));
      if (writers.length !== 2 || !writers.includes(sprite)
        || !writers.some(row => row.fields.ResetMode === 0) || !writers.some(row => row.fields.ResetMode === 2)) return false;
      const owners = writers.map(writer => players.find(candidate => candidate.memberIds.includes(writer.id)));
      return owners.includes(player) && owners.every((owner, index) => {
        const writer = writers[index], peer = owners[1 - index];
        if (!owner || !peer || owner === peer || !enabledLocal(owner) || owner.fields.AutoStart || owner.fields.Loop
          || owner.memberIds.length !== 2 || !externalRestartPaths.includes(owner.nodePath)
          || allNodes.get(owner.nodePath)?.parentPath !== group || owner.nodePath !== writer.nodePath
          || writer.fields.UseMultiTargets || writer.fields.RandomValue || writer.fields.Resimulate
          || writer.fields.StartTime !== 0 || typeof writer.fields.Duration !== 'number' || writer.fields.Duration <= 0
          || owner.fields.Duration !== writer.fields.Duration || writer.targetId !== sprite.targetId
          || writer.spriteIds?.length) return false;
        const stop = byId.get(owner.memberIds[0]);
        if (stop?.type !== 'NKC_FXM_EVENT' || stop.nodePath !== owner.nodePath || stop.fields.StartTime !== 0
          || stop.fields.Duration !== 0 || stop.fields.ProbFxEvent !== 1) return false;
        const value = stop.fields.Evt as { m_PersistentCalls?: { m_Calls?: readonly {
          m_Target: { m_FileID: number; m_PathID: string }; m_MethodName: string; m_Mode: number; m_CallState: number;
        }[] } } | undefined;
        const calls = value?.m_PersistentCalls?.m_Calls;
        return calls?.length === 1 && calls.every(call => call.m_Target.m_FileID === 0
          && [1, 2].includes(call.m_CallState) && call.m_MethodName === 'Stop' && call.m_Mode === 1
          && stop.id.split(':')[0] + ':' + call.m_Target.m_PathID === peer.id);
      });
    };
    // A stopped nested player still initializes its evaluator components. Its
    // parent owns their playback when only the parent has an authored restart.
    const dormantWorldChild = (player: CharacterFxmPlayer, parent: CharacterFxmPlayer) =>
      worldSpriteEvent && parent.fields.SimulationSpace === 0 && !parent.fields.AutoStart
      && !player.fields.AutoStart && !player.fields.AutoDisable && !player.fields.Loop
      && !animators.length && !restartEvents.length
      && !externalRestartPaths.includes(player.nodePath) && !externalStopIds.includes(player.id)
      && !evaluators.some(evaluator => evaluator.type === 'NKC_FXM_EVENT')
      && player.memberIds.every(id => parent.memberIds.includes(id))
      && !delays.some(delay => delay.source.sequence.some(cue => cue.target === player.nodePath))
      && delays.some(delay => delay.source.autoStart && !delay.source.loop && delay.source.sequence.some(cue =>
        cue.enabled && cue.type === 3 && cue.target === parent.nodePath));
    const dormantAnimatorParticleChild = (player: CharacterFxmPlayer, parent: CharacterFxmPlayer) =>
      directAnimatorTracks && localAutoStart(parent) && !parent.fields.Loop && delays.length === 0
      && player.fields.SimulationSpace === 0 && player.fields.m_Enabled === 1
      && !player.fields.AutoStart && !player.fields.AutoDisable && !player.fields.Loop
      && player.memberIds.length > 0 && player.memberIds.every(id => parent.memberIds.includes(id)
        && byId.get(id)?.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER')
      && !restartEvents.length && !externalRestartPaths.includes(player.nodePath) && !externalStopIds.includes(player.id)
      && !evaluators.some(evaluator => evaluator.type === 'NKC_FXM_EVENT')
      && (animators[0].syncGroups.some(group => group.playerIds.includes(player.id) && group.playerIds.includes(parent.id)
        && player.memberIds.every(id => byId.get(id)?.targetPaths?.every(path => path && within(path, player.nodePath)
          && group.particlePaths?.includes(path))))
        // An Animator can also activate only the parent; the dormant child
        // initializes the controller and the active parent advances its clock.
        || (catalog.worldParticleContracts?.[name]?.branch === 'fresh-base-world-v1'
          && !animators[0].syncGroups.length && animators[0].activeTracks.length === 1
          && animators[0].activeTracks[0].targetPath === parent.nodePath && player.memberIds.length === 1
          && player.memberIds.every(id => {
            const targets = byId.get(id)?.targetPaths;
            return !!targets?.length && targets.every(path => path && within(path, player.nodePath)
              && localComponents.some(system => system.type === 'ParticleSystem' && system.nodePath === path
                && system.fields.moveWithTransform === 1 && system.fields.playOnAwake === false));
          })));
    for (const player of players) if (players.some(parent => parent !== player
      && within(player.nodePath, parent.nodePath) && (dormantWorldChild(player, parent) || dormantAnimatorParticleChild(player, parent))))
      dormantPlayerIds.add(player.id);
    if ((!damageEffectPhase && animators.length && !delays.length && !independentActiveTracks)
      || randomActivators.length || players.some(player =>
      (!worldSpriteEvent && !stationaryWorldRoot && player.fields.SimulationSpace !== 1
        && player !== detachedVisualPlayer && !dormantPlayerIds.has(player.id))
      // A local one-shot under a World player follows its reparented ancestor.
      // Each World player has its own binding, including when siblings detach.
      || players.some(other => other !== player && within(player.nodePath, other.nodePath)
        && !dormantWorldChild(player, other) && !dormantAnimatorParticleChild(player, other)
        && !(worldSpriteEvent && other.fields.SimulationSpace === 0 && localAutoStart(player) && !player.fields.Loop)
        // Original local parents and children can update the same FXM evaluator
        // instances. Each player keeps its clock and shares component state.
        && !(!restartEvents.length && localAutoStart(player) && !other.fields.Loop
          && (((worldSpriteEvent || !delays.length || directAnimatorTracks) && localAutoStart(other))
            || (!player.fields.Loop && !animators.length && delayedLocalStart(other)))
          && players.indexOf(other) < players.indexOf(player)
          && player.memberIds.every(id => other.memberIds.includes(id))
          && ((!animators.length && (!player.fields.Loop || hasTimedActivation(player.nodePath)))
            || (directAnimatorTracks && !player.fields.Loop)
            // A looping visual layer may share its parent's evaluators when both
            // players are activated and stopped by the same Animator subtree.
            || (player.fields.Loop && sharedPhaseTracks.length > 0
              && sharedPhaseTracks.every(({ activeTracks }) =>
                activeTracks.some(track => within(other.nodePath, track.targetPath))
                && activeTracks.every(track => within(player.nodePath, track.targetPath) === within(other.nodePath, track.targetPath)))))))
      || player.memberIds.some(id => {
        const evaluator = byId.get(id);
        if (!evaluator) return true;
        if (evaluator.type === 'NKC_FXM_EVENT') return !within(evaluator.nodePath, player.nodePath);
        const emitterParent = allNodes.get(player.nodePath)?.parentPath;
        if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT' && worldSpriteEvent
          && catalog.worldParticleContracts?.[name]?.branch === 'spine-event-world-v1'
          && emitterParent && worldParentDelays.has(emitterParent) && evaluator.nodePath === player.nodePath
          && enabledLocal(player) && !player.fields.AutoStart && !player.fields.Loop
          && delays.some(delay => delay.nodePath === emitterParent && startsWithDelay(player, delay))
          && evaluator.targetPaths?.length && evaluator.targetPaths.every(path => path !== null
            && allNodes.get(path)?.parentPath === emitterParent
            && localComponents.some(system => system.nodePath === path && system.type === 'ParticleSystem'
              && system.fields.moveWithTransform === 1 && system.fields.playOnAwake === false))) return false;
        // The phase particle playback validates each of these source bindings before creating the FXM player.
        if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT' && damageEffectPhase
          && catalog.worldParticleContracts?.[name]?.branch === 'damage-phase-world-v1'
          && evaluator.targetPaths?.length && evaluator.targetPaths.every(path => path !== null && paths.has(path)))
          return !within(evaluator.nodePath, player.nodePath);
        const targets = evaluator.fields.UseMultiTargets ? evaluator.targetPaths ?? [] : [evaluator.targetPath];
        return !within(evaluator.nodePath, player.nodePath) || targets.some(path => {
          if (path === null || within(path, player.nodePath)) return false;
          // A local FXM player can animate sibling renderers and transforms in
          // the same damage-effect prefab when it owns those channels.
          const siblingChannel = siblingChannels[evaluator.type];
          // A phase's synchronized sprite player can keep exclusive control of
          // the Atlas while its sibling players drive particles and trails.
          if (damageEffectPhase && localAutoStart(player)
            && (evaluator.type === 'NKC_FXM_SPRITE_PMA' || evaluator.type === 'NKC_FXM_ROTATION')
            && animators.length === 1 && animators[0].syncGroups.some(group => group.playerIds.includes(player.id))
            && animators[0].activeTracks.some(track => within(player.nodePath, track.targetPath))
            && paths.has(path) && !players.some(other => other !== player && within(path, other.nodePath))
            && !evaluators.some(other => other !== evaluator && siblingChannels[other.type] === siblingChannel
              && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path))) return false;
          // The same local controller restarts this sibling and owns its root's
          // scale/path channels. The original Restart callback supplies the binding.
          const restartedSibling = players.find(other => other.nodePath === path && enabledLocal(other)
            && !other.fields.AutoStart && !other.fields.AutoDisable && !other.fields.Loop);
          // This one-shot writes a pooled sibling's transform, then clocks and
          // restarts the same player through its original persistent calls.
          const pooledTransform = evaluator.type === 'NKC_FXM_SCALE' && evaluator.fields.ResetMode === 1
            || (evaluator.type === 'NKC_FXM_POSITION' || evaluator.type === 'NKC_FXM_ROTATION') && evaluator.fields.ResetMode === 2;
          if (pooledTransform && restartedSibling && localAutoStart(player) && player.fields.Duration === 0
            && !player.fields.Loop && evaluator.nodePath === player.nodePath && evaluator.fields.StartTime === 0
            && evaluator.fields.Duration === 0 && !evaluator.fields.UseMultiTargets && !evaluator.fields.RandomValue
            && !evaluator.fields.Resimulate && allNodes.get(player.nodePath)?.parentPath === allNodes.get(path)?.parentPath
            && !evaluators.some(other => other !== evaluator && siblingChannels[other.type] === siblingChannel
              && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path))
            && player.memberIds.some(id => {
              const event = byId.get(id);
              if (event?.type !== 'NKC_FXM_EVENT' || event.nodePath !== player.nodePath || event.fields.ProbFxEvent !== 1
                || event.fields.Duration !== 0 || event.fields.StartTime !== 0) return false;
              const data = event.fields.Evt as { m_PersistentCalls?: { m_Calls?: readonly {
                m_Target: { m_FileID: number; m_PathID: string }; m_MethodName: string; m_Mode: number; m_CallState: number;
              }[] } } | undefined;
              const calls = data?.m_PersistentCalls?.m_Calls;
              return calls?.length === 2 && calls.every(call => call.m_Target.m_FileID === 0 && call.m_CallState !== 0
                && event.id.split(':')[0] + ':' + call.m_Target.m_PathID === restartedSibling.id)
                && calls[0].m_MethodName === 'SetTimeScale' && calls[0].m_Mode === 4
                && calls[1].m_MethodName === 'Restart' && calls[1].m_Mode === 1;
            })) return false;
          const siblingTransform = evaluator.type === 'NKC_FXM_SCALE' && evaluator.fields.ResetMode === 2
            ? 'scale' : evaluator.type === 'NKC_FXM_PATH_WALKER' && evaluator.fields.ResetMode === 1 ? 'position' : undefined;
          if (localAutoStart(player) && !player.fields.Loop && !player.fields.SingleGO
            && evaluator.nodePath === player.nodePath && siblingTransform && restartedSibling
            && !evaluator.fields.UseMultiTargets && !evaluator.fields.RandomValue && !evaluator.fields.Resimulate
            && evaluator.fields.StartTime === 0
            && restartEvents.some(event => event.nodePath === player.nodePath && event.targetPath === path
              && event.operation === undefined && !event.onDisable)
            && !evaluators.some(other => other !== evaluator
              && (siblingChannels[other.type] === siblingTransform
                || (siblingTransform === 'position' && other.type === 'NKC_FXM_PATH_WALKER'))
              && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path))) return false;
          // Original phase callbacks switch two local weapon sprites, then stop each
          // sprite's start player before the authored fade runs on the same renderer.
          if (damageEffectPhase && animatorHasBaseStates && evaluator.type === 'NKC_FXM_SPRITE_PMA'
            && enabledLocal(player) && !player.fields.AutoStart && !player.fields.Loop
            && !evaluator.fields.UseMultiTargets && !evaluator.fields.RandomValue && !evaluator.fields.Resimulate
            && evaluator.fields.StartTime === 0 && allNodes.get(path)?.renderers?.some(renderer => renderer.id === evaluator.targetId)
            && allNodes.get(evaluator.nodePath)?.parentPath === player.nodePath
            && nextPhaseSpriteTransition(evaluator, player, path)) return false;
          const startsOnPhase = !player.fields.AutoStart && !player.fields.Loop && player.memberIds.length === 1
            && restartEvents.some(event => event.targetPath === player.nodePath && event.operation === undefined);
          if (damageEffectPhase && animatorHasBaseStates && enabledLocal(player) && (player.fields.SingleGO || startsOnPhase)
            && evaluator.nodePath === player.nodePath && !evaluator.fields.UseMultiTargets
            && siblingChannel && !within(player.nodePath, path) && !evaluators.some(other => other !== evaluator
              && siblingChannels[other.type] === siblingChannel
              && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path))) return false;
          if (evaluator.type === 'NKC_FXM_SPRITE_PMA' && cueSpriteFadePair(path, evaluator, player)) return false;
          // An explicit Spine cue can start a one-shot color reset on sibling sprites.
          if (enabledLocal(player) && !player.fields.AutoStart && !player.fields.Loop
            && externalRestartPaths.includes(player.nodePath) && evaluator.nodePath === player.nodePath
            && evaluator.type === 'NKC_FXM_SPRITE_PMA' && evaluator.fields.UseMultiTargets
            && !evaluator.fields.RandomValue && !evaluator.spriteIds?.length) return false;
          // Animator phases can drive sibling renderers through local material players.
          if (evaluator.type === 'NKC_FXM_MATERIAL' && (sharedPhaseTracks.length || (damageEffectPhase && independentActiveTracks
            && enabledLocal(player) && !player.fields.AutoStart && !player.fields.Loop && !within(player.nodePath, path)
            && restartEvents.some(event => event.targetPath === player.nodePath && event.operation === undefined
              && animators[0].activeTracks.some(track => within(event.nodePath, track.targetPath)))))) return false;
          // Authored start, loop and end players write the persistent Ludmila color sprites.
          if (name === 'AB_FX_DE_UNIT_ADMIN_CA_ARTILLERY_HYPER1' && sharedPhaseTracks.length
            && enabledLocal(player) && evaluator.type === 'NKC_FXM_SPRITE_PMA'
            && !evaluator.fields.UseMultiTargets && evaluator.fields.RandomValue === 0
            && path.startsWith(name + '/VFX_STATIC/BACKGROUND_LOOP/')) return false;
          if (damageEffectPhase && evaluator.type === 'NKC_FXM_SPRITE_PMA' && evaluator.fields.UseMultiTargets
            && evaluator.fields.RandomValue === 0 && evaluator.fields.ResetMode === 2 && !evaluator.spriteIds?.length
            && delays.some(delay => delay.source.sequence.some(cue => cue.target === player.nodePath))
            && delays.some(delay => delay.source.sequence.some(cue => within(path, cue.target)))) return false;
          // Some delayed bursts randomize a sibling's local rotation once
          // when each player's authored restart cue fires.
          if (evaluator.type === 'NKC_FXM_ROTATION' && !evaluator.fields.UseMultiTargets
            && evaluator.fields.StartTime === 0 && evaluator.fields.Duration === 0 && evaluator.fields.ResetMode === 0
            && player.fields.SimulationSpace === 1 && delays.some(delay => {
              return delay.source.autoStart && !delay.source.loop && path !== delay.nodePath
                && within(path, delay.nodePath) && within(player.nodePath, delay.nodePath)
                && delay.source.sequence.some(cue => cue.type === 3 && cue.target === player.nodePath);
            })) return false;
          // A one-shot can prepare the rotations of a sibling burst before
          // the same authored sequence starts that burst.
          if (evaluator.type === 'NKC_FXM_ROTATION' && evaluator.fields.UseMultiTargets
            && evaluator.fields.StartTime === 0 && evaluator.fields.Duration === 0 && evaluator.fields.ResetMode === 1
            && !evaluator.fields.Resimulate && !player.fields.AutoStart && delays.some(delay => {
              if (!delay.source.autoStart || delay.source.loop || !startsWithDelay(player, delay)) return false;
              const start = delay.source.sequence.find(cue => cue.enabled && cue.type === 3 && cue.target === player.nodePath)!;
              return players.some(other => other !== player && !other.fields.AutoStart && within(path, other.nodePath)
                && startsWithDelay(other, delay) && delay.source.sequence.some(cue =>
                  cue.enabled && cue.type === 3 && cue.target === other.nodePath && cue.start > start.start));
            })) return false;
          // A one-shot on the first burst can set the sibling burst roots' local transforms before their delayed starts.
          if ((evaluator.type === 'NKC_FXM_SCALE' || evaluator.type === 'NKC_FXM_POSITION')
            && evaluator.fields.UseMultiTargets && evaluator.fields.UseMultiRandom
            && evaluator.fields.StartTime === 0 && evaluator.fields.Duration === 0 && evaluator.fields.ResetMode === 0
            && !evaluator.fields.Resimulate && !player.fields.AutoStart && delays.some(delay => {
              if (!delay.source.autoStart || delay.source.loop || !startsWithDelay(player, delay)) return false;
              const first = delay.source.sequence.find(cue => cue.enabled && cue.type === 3 && cue.target === player.nodePath)!;
              const sibling = players.find(other => other.nodePath === path && !other.fields.AutoStart);
              return first.start === 0 && sibling && startsWithDelay(sibling, delay)
                && delay.source.sequence.some(cue => cue.enabled && cue.type === 3 && cue.target === path && cue.start > first.start)
                && !evaluators.some(other => other !== evaluator && siblingChannels[other.type] === siblingChannel
                  && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path));
            })) return false;
          // A common delay activates or restarts these sibling bursts. Each
          // burst can write to the first burst's scale.
          if (evaluator.type === 'NKC_FXM_SCALE' && !evaluator.fields.UseMultiTargets
            && !evaluator.fields.RandomValue && evaluator.fields.ResetMode === 0
            && delays.some(delay => delay.source.autoStart && !delay.source.loop
              && startsWithDelay(player, delay)
              && players.some(other => other !== player && within(path, other.nodePath)
                && startsWithDelay(other, delay)))) return false;
          // In a shared phase prefab, a local scale controller can resize
          // the parent of the running loop without restarting that loop.
          if (damageEffectPhase && animatorHasBaseStates && evaluator.type === 'NKC_FXM_SCALE'
            && !evaluator.fields.UseMultiTargets && !evaluator.fields.RandomValue && evaluator.fields.ResetMode === 2
            && player.fields.SimulationSpace === 1 && !player.fields.AutoStart && !player.fields.Loop
            && players.some(other => other !== player && other.fields.Loop && within(other.nodePath, path))) return false;
          // A synchronized local player can rotate the center of an animated group.
          if (independentActiveTracks && localAutoStart(player) && evaluator.type === 'NKC_FXM_ROTATE'
            && evaluator.nodePath === player.nodePath && !evaluator.fields.UseMultiTargets
            && animators[0].syncGroups.some(group => group.playerIds.includes(player.id))
            && animators[0].rotationSpeedTracks?.some(track => track.evaluatorId === id)
            && !animators[0].eulerTracks?.some(track => track.targetPath === path)
            && !evaluators.some(other => other !== evaluator && siblingChannels[other.type] === 'rotation'
              && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path))) return false;
          // An authored local PathWalker owns a sibling emitter's transform.
          if (catalog.worldParticleContracts?.[name]?.branch === 'spine-event-world-v1'
            && evaluator.type === 'NKC_FXM_PATH_WALKER' && evaluator.nodePath === player.nodePath
            && localAutoStart(player) && !player.fields.Loop && player.memberIds.length === 1
            && allNodes.get(player.nodePath)?.parentPath === allNodes.get(path)?.parentPath
            && evaluator.pathSource && allNodes.get(evaluator.pathSource.nodePath)?.parentPath === allNodes.get(path)?.parentPath
            && !players.some(other => within(other.nodePath, path))
            && !evaluators.some(other => other !== evaluator && (siblingChannels[other.type] === 'position'
              || siblingChannels[other.type] === 'rotation' || other.type === 'NKC_FXM_PATH_WALKER')
              && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path))
            && localComponents.some(system => system.type === 'ParticleSystem' && allNodes.get(system.nodePath)?.parentPath === path
              && localComponents.some(renderer => renderer.type === 'ParticleSystemRenderer' && renderer.nodePath === system.nodePath
                && (isWorldDistanceCircleLengthStretch(system.fields as unknown as CharacterWorldParticleSource,
                  renderer.fields as unknown as CharacterWorldParticleRenderer) || isWorldAxisDistanceCircleLengthStretch(
                  system.fields as unknown as CharacterWorldParticleSource, renderer.fields as unknown as CharacterWorldParticleRenderer))))) return false;
          // A local controller can place or turn another player's root when
          // that transform channel has a single writer.
          const transformWriters = evaluator.type === 'NKC_FXM_POSITION' ? ['NKC_FXM_POSITION']
            : evaluator.type === 'NKC_FXM_ROTATION' ? ['NKC_FXM_ROTATION', 'NKC_FXM_ROTATE'] : [];
          const particleEmitter = directAnimatorTracks && !evaluator.fields.UseMultiTargets
            && allNodes.get(path)?.parentPath === allNodes.get(player.nodePath)?.parentPath
            && player.memberIds.some(member => {
              const controller = byId.get(member);
              return controller?.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER'
                && controller.targetPaths?.some(particlePath => particlePath && within(particlePath, path));
            });
          const target = players.find(other => other.nodePath === path && other.fields.SimulationSpace === 1);
          if (!transformWriters.length || player.fields.SimulationSpace !== 1 || (!target && !particleEmitter)) return true;
          // A phase's authored delay can restart both local screen players.
          // Their position evaluators run in the prefab's player order.
          const sharedDelay = damageEffectPhase && evaluator.type === 'NKC_FXM_POSITION' && delays.some(delay =>
            delay.source.sequence.some(cue => cue.target === player.nodePath)
            && delay.source.sequence.some(cue => cue.target === path));
          return evaluators.some(other => other !== evaluator && transformWriters.includes(other.type)
            && (other.fields.UseMultiTargets ? other.targetPaths?.includes(path) : other.targetPath === path)
            && !(sharedDelay && target?.memberIds.includes(other.id)));
        });
      }))) throw new Error('Source prefab needs additional multi-player lifecycle support');
  }
  // A damage-effect state can keep its source sprites visible until the next state.
  const drawablePhase = damageEffectPhase && selected.some(node => node.renderers?.length)
    && (!animators.length || (animators.length === 1 && (animators[0].activeTracks.length || animators[0].colorTracks?.length)));
  const attachedAnimation = hasAttachedParent && animators.length === 1 && animators[0].rendererTracks?.length;
  const particleContract = catalog.worldParticleContracts?.[name];
  const awakeSpineParticles = particleContract?.branch === 'spine-event-world-v1'
    && localComponents.some(component => component.type === 'ParticleSystem'
      && component.id === particleContract.sourcePointer && component.fields.playOnAwake === true);
  const awakeLocalMeshParticles = catalog.localSpineParticleEvents?.includes(name)
    && localComponents.some(component => component.type === 'ParticleSystem' && component.fields.moveWithTransform === 0
      && component.fields.playOnAwake === true && localComponents.some(renderer => renderer.type === 'ParticleSystemRenderer'
        && renderer.nodePath === component.nodePath && renderer.fields.m_RenderMode === 4
        && renderer.fields.m_RenderAlignment === 2 && renderer.particleMesh));
  const awakeDefaultParticles = particleContract?.branch === 'fresh-base-world-v1' && particleContract.emptyAnimationUsesDefault
    && animators.length === 1 && animators[0].id === particleContract.sourcePointer
    && localComponents.some(component => component.type === 'ParticleSystem' && component.fields.playOnAwake === true);
  const particleAnimator = particleContract?.particleAnimator;
  const animatedParticles = damageEffectPhase && particleContract?.branch === 'damage-phase-world-v1'
    && particleAnimator?.id === particleContract.sourcePointer
    && animators.some(animator => animator.id === particleAnimator.id && animator.nodePath === name)
    && localComponents.some(component => component.type === 'ParticleSystem' && component.fields.playOnAwake === true
      && particleAnimator.tracks.some(track => track.targetPath === component.nodePath));
  if (!players.length && !drawablePhase && !attachedAnimation && !awakeSpineParticles && !awakeLocalMeshParticles
    && !awakeDefaultParticles && !animatedParticles)
    throw new Error('Source prefab has no FXM player or renderable damage-effect phase');
  if (worldSpriteEvent && (animators.length || randomActivators.length || catalog.manualAnimators?.some(animator => paths.has(animator.nodePath))
    || evaluators.some(evaluator => evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER'
      && !catalog.localParticleEvents?.includes(name) && catalog.worldParticleContracts?.[name]?.branch !== 'spine-event-world-v1')))
    throw new Error('Unsupported component in World Sprite event');
  return { rootPath: matches[0].name, nodes: selected, detachedVisualPlayer,
    players: dormantPlayerIds.size ? players.map(player => dormantPlayerIds.has(player.id) ? { ...player, dormant: true } : player) : players,
    evaluators, animators, effectDelays: delays,
    restartEvents, randomRestartEvents, randomActivationExecutors: catalog.randomActivationExecutors, randomActivators, distanceSorters };
}

export interface CharacterSpineEffectPrefabContext extends Omit<CharacterFxmContext, 'randomSamples'> {
  readonly externalStopIds?: readonly string[];
  readonly endsWithAnimator?: boolean;
  readonly activateRoot?: boolean;
  /** Shared Unity stream: constructing/selecting a prefab does not reseed it. */
  readonly random: CharacterSpineEffectRandom;
  /** Original planar facing rotation; a negative-scale matrix cannot substitute for this. */
  readonly sourceRootEulerY: 0 | 180;
  readonly damageEffectPhase?: boolean;
}

export function characterEffectRandomSamples(random: CharacterSpineEffectRandom): CharacterFxmContext['randomSamples'] {
  return request => {
    if (request.kind === 'shaker') return { noise: Array.from({ length: request.count }, () => random.range(-10, 10)) };
    if (request.kind === 'transform') return { factors: [random.range(request.min[0], request.max[0]),
      random.range(request.min[1], request.max[1]), random.range(request.min[2], request.max[2])] };
    if (request.kind === 'material-scalar') return { scalar: random.range(request.min, request.max) };
    if (request.kind === 'material-color') return { colorSeed: random.value() };
    if (request.kind === 'material-offset') return { offset: [random.range(request.min[0], request.max[0]),
      random.range(request.min[1], request.max[1])] };
    const colorSeed = random.value();
    const currentIndex = request.spriteCount ? random.rangeInt(0, request.spriteCount) : 0;
    const flip = () => ({
      flipX: request.evaluator.fields.RandomFlipX ? random.value() > .5 : undefined,
      flipY: request.evaluator.fields.RandomFlipY ? random.value() > .5 : undefined,
    });
    return request.flipTargetCount === undefined ? { colorSeed, currentIndex, ...flip() }
      : { colorSeed, currentIndex, targetFlips: Array.from({ length: request.flipTargetCount }, flip) };
  };
}

/** Source RandomActivater and delayed FXM startup for a selected original prefab. */
export class CharacterSpineEffectPrefab {
  readonly source: CharacterSpineEffectPrefabSource;
  private readonly fxm: CharacterSpineEffectFxm;
  private readonly random: CharacterSpineEffectRandom;
  private readonly activation = new Map<string, { awake: boolean; init: boolean; active: boolean }>();
  private readonly distanceState = new Map<string, { z: number; changed: boolean }>();
  private readonly usesRelativeTranslation: boolean;
  private rootEulerY: 0 | 180;
  private isEnabled = false;

  constructor(catalog: CharacterSpineEffectPrefabCatalog, name: string, context: CharacterSpineEffectPrefabContext) {
    const source = selectCharacterSpineEffectPrefab(catalog, name, false, context.damageEffectPhase,
      context.externalStopIds, context.attachedParentScale !== undefined, context.fixedWorldOrigin === 'stationary-root',
      context.endsWithAnimator, context.externalRestartPaths);
    const [root, ...children] = source.nodes;
    this.source = context.activateRoot && !root.activeSelf
      ? { ...source, nodes: [{ ...root, activeSelf: true }, ...children] } : source;
    if (context.fixedWorldOrigin === 'stationary-root') {
      // An untracked prefab can use the same static ancestry for its local and
      // World players. No ancestor of a World player may animate its pose.
      const world = this.source.players.filter(player => player.fields.SimulationSpace === 0);
      if (!world.length || world.some(player => player.fields.Loop || player.fields.AutoDisable)
        || this.source.animators.some(animator => animator.scaleTracks?.length || animator.positionTracks?.length
          || animator.baseStates)
        || this.source.evaluators.some(evaluator => /^NKC_FXM_(SCALE|ROTATION|ROTATE|POSITION|TRANSLATE)$/.test(evaluator.type)
          && [evaluator.targetPath, ...evaluator.targetPaths ?? []].some(path => path
            && world.some(player => player.nodePath.startsWith(path + '/')))))
        throw new Error('A stationary World effect requires fixed player ancestry');
    }
    // With one World player and no delayed restarts, the caller can hold the
    // whole effect at the player's activation transform.
    const [player] = this.source.players;
    if (context.fixedWorldOrigin === true && (this.source.players.length !== 1
      || player.fields.SimulationSpace !== 0 || player.fields.AutoStart !== 1
      || player.fields.Loop || this.source.effectDelays?.length || this.source.restartEvents?.length
      || (!context.damageEffectPhase && this.source.nodes.some(node => node.renderers?.length
        && node.path !== player.nodePath && !node.path.startsWith(player.nodePath + '/')))))
      throw new Error('A fixed World effect requires a single one-shot player');
    this.usesRelativeTranslation = this.source.evaluators.some(evaluator => evaluator.type === 'NKC_FXM_TRANSLATE');
    this.random = context.random;
    if (context.sourceRootEulerY !== 0 && context.sourceRootEulerY !== 180) throw new Error('Explicit source planar facing 0/180 is required');
    this.rootEulerY = context.sourceRootEulerY;
    for (const activator of this.source.randomActivators) this.activation.set(activator.id,
      { awake: false, init: false, active: this.source.nodes.find(node => node.path === activator.targetPath)!.activeSelf });
    for (const sorter of this.source.distanceSorters) this.distanceState.set(sorter.id,
      { z: this.source.nodes.find(node => node.path === sorter.nodePath)!.localPosition[2], changed: true });
    this.fxm = new CharacterSpineEffectFxm(this.source, { ...context, eventRandomValue: () => this.random.value(),
      ...(this.source.detachedVisualPlayer ? { detachedVisual: { playerId: this.source.detachedVisualPlayer.id, rootPath: this.source.rootPath } } : {}),
      particleBurstRange: (minimum, maximum) => this.random.rangeInt(minimum, maximum),
      randomSamples: characterEffectRandomSamples(this.random) });
  }

  get enabled(): boolean { return this.isEnabled; }
  get randomState(): readonly number[] { return this.random.snapshot(); }

  setTranslationRootScale(scale: readonly number[]): void {
    if (!this.usesRelativeTranslation) return;
    const original = this.source.nodes[0].localScale;
    if (scale[0] !== scale[1] || original[0] !== original[1] || !(original[0] > 0))
      throw new Error('FXM Translate requires uniform planar root scale');
    this.fxm.setTranslationRootScale(scale[0] / original[0]);
  }

  /** Parent facing changes dirty the original child transforms; next Update applies depth. */
  setSourceRootEulerY(value: 0 | 180): void {
    if (value !== 0 && value !== 180) throw new Error('Unsupported source effect facing');
    if (this.rootEulerY !== value) {
      this.rootEulerY = value;
      for (const state of this.distanceState.values()) state.changed = true;
    }
  }

  setDetachedVisualRoot(position: CharacterFxmVec3, rotation: CharacterFxmVec4, scale: CharacterFxmVec3): void {
    this.fxm.setDetachedVisualRoot(position, rotation, scale);
  }

  /** Native end of activation frame, after Invoke(Restart,0), FXM time still zero. */
  enable(activationFrameDelta: number, playedLayer?: { animatorId: string; layer: number }): CharacterFxmFrame {
    if (this.isEnabled) return this.snapshot(); // SetActive(true) has no OnEnable when already active.
    if (!Number.isFinite(activationFrameDelta) || activationFrameDelta < 0) throw new Error('Invalid source activation-frame delta');
    const active = new Map(this.source.nodes.map(node => [node.path, node.activeSelf]));
    const byPath = new Map(this.source.nodes.map(node => [node.path, node]));
    const activeInHierarchy = (path: string): boolean => {
      for (let node = byPath.get(path); node; node = node.parentPath ? byPath.get(node.parentPath) : undefined)
        if (!active.get(node.path)) return false;
      return true;
    };
    for (const activator of this.source.randomActivators) {
      const state = this.activation.get(activator.id)!;
      active.set(activator.targetPath, state.active);
      if (!activeInHierarchy(activator.nodePath)) throw new Error('Unaudited delayed RandomActivater activation');
      if (!state.awake) {
        // Awake IL0000..0029: only an activeInHierarchy target is disabled/initialized.
        state.awake = true;
        if (activeInHierarchy(activator.targetPath)) { active.set(activator.targetPath, false); state.init = true; }
      }
      // OnEnable IL0000..0033: sample > rate enables; failure does not disable.
      // There is no OnDisable override: target.activeSelf and init survive reuse.
      if (activator.enabled && state.init && this.random.range(0, 1) > activator.rate
        && !activeInHierarchy(activator.targetPath)) active.set(activator.targetPath, true);
      state.active = active.get(activator.targetPath)!;
    }
    this.isEnabled = true;
    return this.applyDistanceSort(this.fxm.restart(Object.fromEntries(this.source.randomActivators.map(activator =>
      [activator.targetPath, this.activation.get(activator.id)!.active])), activationFrameDelta, playedLayer), true);
  }

  advance(delta: number, externalTimeScale = 1, animatorSpeed = 1): CharacterFxmFrame {
    return this.isEnabled ? this.applyDistanceSort(this.fxm.advance(delta, externalTimeScale, animatorSpeed), true) : this.snapshot();
  }

  advancePlayers(delta: number, externalTimeScale = 1): CharacterFxmFrame {
    return this.isEnabled ? this.applyDistanceSort(this.fxm.advancePlayers(delta, externalTimeScale), true) : this.snapshot();
  }

  advanceTrailPlayers(delta: number, externalTimeScale: number, evaluatorIds: ReadonlySet<string>, animatorSpeed?: number): CharacterFxmFrame {
    return this.applyDistanceSort(this.fxm.advanceTrailPlayers(delta, externalTimeScale, evaluatorIds, animatorSpeed), true);
  }

  advanceAnimators(delta: number, animatorSpeed = 1, unityFrameDelta = delta, playedLayer?: { animatorId: string; layer: number }): CharacterFxmFrame {
    return this.isEnabled ? this.applyDistanceSort(this.fxm.advanceAnimators(delta, animatorSpeed, unityFrameDelta, playedLayer), false) : this.snapshot();
  }

  resetAnimatorLayer(animatorId: string, layer: number): void {
    this.fxm.resetAnimatorLayer(animatorId, layer);
  }

  selectAnimatorBaseState(name: string): boolean {
    return this.fxm.selectAnimatorBaseState(name);
  }

  stopTargets(ids: readonly string[], onlyIfRunning = false): string[] {
    return this.fxm.stopTargets(ids, onlyIfRunning);
  }

  restartTargets(paths: readonly string[], onlyIfStopped = false): void {
    for (const path of paths) {
      const player = this.source.players.find(candidate => candidate.nodePath === path);
      const delay = this.source.effectDelays?.find(candidate => candidate.nodePath === path);
      if (!player && !delay) throw new Error(`Missing original FXM restart target: ${path}`);
      if (this.isEnabled && this.fxm.nodeActive(path)) {
        if (player) this.fxm.restartPlayer(player.id, onlyIfStopped);
        else this.fxm.restartDelay(path, onlyIfStopped);
      }
    }
  }

  disable(): CharacterFxmFrame {
    if (this.isEnabled) {
      // FXM_PLAYER.OnDisable calls Stop and cancels its delayed Restart. It does
      // not reset RandomActivater targets or consume Unity RNG.
      this.fxm.stop(); this.isEnabled = false;
    }
    return this.snapshot();
  }

  snapshot(): CharacterFxmFrame {
    const frame = this.applyDistanceSort(this.fxm.snapshot(), false);
    if (this.isEnabled) return frame;
    // The wrapper represents the external instance host, preserving source activeSelf.
    return { ...frame, nodes: Object.fromEntries(Object.entries(frame.nodes).map(([path, node]) =>
      [path, { ...node, activeInHierarchy: false }])) };
  }

  private applyDistanceSort(frame: CharacterFxmFrame, update: boolean): CharacterFxmFrame {
    for (const sorter of this.source.distanceSorters) {
      const node = frame.nodes[sorter.nodePath], state = this.distanceState.get(sorter.id)!;
      if (update && state.changed && sorter.enabled && node.activeInHierarchy) {
        // NKC_FX_DISTANCE_SORT.SetPosition IL000B..0087 preserves local x/y.
        // The supported hierarchy has only local Z rotations, so world Euler Y
        // remains the explicitly supplied original root facing (0 or 180).
        const detached = this.source.detachedVisualPlayer?.nodePath;
        const detachedSorter = detached && sorter.nodePath.startsWith(detached + '/') && frame.nodes[detached].parentPath === null;
        const yaw = detachedSorter ? characterEffectQuaternionEuler(this.fxm.nodeTransform(sorter.nodePath).worldRotation)[1]
          : sorter.tilted ? characterEffectQuaternionEuler(characterEffectWorldQuaternion([
          this.fxm.nodeTransform(sorter.nodePath).worldRotation, characterEffectEulerQuaternion([0, this.rootEulerY, 0]),
        ]))[1] : this.rootEulerY;
        state.z = yaw >= 180 ? Math.fround(-sorter.distance) : sorter.distance;
        state.changed = false;
      }
      node.localPosition[2] = state.z;
    }
    return frame;
  }
}
