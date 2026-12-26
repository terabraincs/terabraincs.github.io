import { CharacterSpineEffectPrefab, type CharacterSpineEffectPrefabCatalog, type CharacterSpineEffectPrefabContext } from './characterSpineEffectPrefab';
import { CharacterSpineEffectRandom } from './characterSpineEffectRandom';
import { CharacterSpineTrackingFloat, nativeTrackingTypes } from './characterSpineTracking';
import { characterEffectSpriteFrame, characterEffectTrs, characterEffectWorldMatrix, type CharacterEffectRigBone, type CharacterEffectRigBoneGetter, type CharacterEffectSpriteScene } from './characterSpineEffectPose';
import { characterEffectEulerQuaternion, characterEffectQuaternionEuler } from './characterSpineEffectRotation';
import { inverseTransformPoint, type CharacterEffectFrame, type CharacterEffectSpriteMask } from './characterSpineEffectMesh';
import { characterEffectWorldQuaternion } from './characterSpineEffectTransform';
import type { NativeHitSpawn } from './characterSpineEffectHit';
import type { CharacterFxmFrame, CharacterFxmVec3, CharacterFxmVec4 } from './characterSpineEffectFxm';
import type { NativeDamageEffectCommand, NativeDamageEffectSnapshot } from './characterSpineDamageEffect';
import { nativeDamageEffectLookDirection } from './characterSpineDamageEffectPhysics';
import { CharacterSpineWorldEffectPlayback } from './characterSpineWorldEffectPlayback';
import { appendCharacterSpineParticleDraws, characterSpineWorldParticleFrame } from './characterSpineWorldParticleFrame';
import { CharacterSpineWorldParticlePlayback } from './characterSpineWorldParticlePlayback';
import { CharacterSpineTrail } from './characterSpineTrail';
import { NativeEffectReservation, resolveNativeEffectSpawn, startNativeEffectSpawn, followNativeEffectSpawn,
  scaleNativeEffectSpawn, getNativeEffectAnimationSpeed, updateNativeEffectAnimationSpeed, isNativeEffectUpdateStopped,
  type NativeEffectSpawnPlan, type NativeEffectOwner, type NativeEffectRootTransform, type NativeEffectTransformWrites,
  type NativeEffectVector } from './characterSpineEffectSpawn';

export interface CharacterEffectNativeAnimationContract {
  /** Null when the retained visual is an FXM one-shot without an Animator. */
  readonly animatorId: string | null;
  readonly states: Readonly<Record<string, { readonly layer: number; readonly length: number; readonly loop: boolean }>>;
  /** An authored Play request that leaves the Animator in its sole default state. */
  readonly unmatchedPlay?: { readonly requested: string; readonly defaultState: string };
  /** Source FXM sprite children attached to an already-rendered direct Spine main. */
  readonly spineMainCompanion?: true;
  readonly hasEndAnimation: boolean;
  readonly hasBaseLoopAnimation: boolean;
  readonly particleSystemCount: number;
  readonly sourcePointer: string;
  /** A World one-shot, or World players with static ancestors in an untracked effect. */
  readonly fixedWorldOrigin?: true | 'stationary-root';
  /** Let the authored effect finish before the viewer repeats the body motion. */
  readonly holdPreviewUntilComplete?: true;
}
export type CharacterSpineEffectSceneCatalog = CharacterSpineEffectPrefabCatalog & CharacterEffectSpriteScene & {
  /** Per-unit/skin source Spine-event FX, loaded only for the selected actor. */
  readonly spineEventEffects?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly unitEffectPrefabs?: Readonly<Record<string, string | readonly string[]>>;
  readonly spineRigEventEffects?: Readonly<Record<string, string>>;
  /** Direct Spine prefabs and their optional stop clips. */
  readonly directSpineMainEnds?: Readonly<Record<string, string | null>>;
  /** Spine children keyed by the direct prefab or the initial DE phase prefab. */
  readonly directSpineCues?: Readonly<Record<string, DirectSpineCue | readonly DirectSpineCue[]>>;
  /** Direct cues whose source renderers are unsupported, with the reason for omission. */
  readonly unsupportedDirectEffectVisuals?: Readonly<Record<string, string>>;
  /** Known unsupported visuals. The viewer still processes their source cue clocks. */
  readonly unsupportedDamageEffectVisuals?: Readonly<Record<string, {
    readonly main?: string;
    readonly dissolve?: string;
  }>>;
  /** Source Animator state to the FXM subtree active in that state. */
  readonly damageEffectPhases?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Original transient visual players that stay active when the Animator selects a phase alias. */
  readonly damagePhaseTrailContinuations?: Readonly<Record<string, {
    readonly from: string; readonly evaluatorIds: readonly string[]; readonly stopEmitting?: true;
  }>>;
  /** Source Animator prefabs where the client never creates a Spine dissolve material. */
  readonly nonSpineDissolveEffects?: readonly string[];
  readonly fixedWorldDamagePhases?: readonly string[];
  readonly damageEffectVisualTags?: Readonly<Record<string, DamageEffectVisualTag>>;
  /** Stationary damage phases whose World and local players share a static root. */
  readonly stationaryWorldDamagePhases?: readonly string[];
  readonly nativeAnimationContracts?: Readonly<Record<string, CharacterEffectNativeAnimationContract>>;
  readonly nativeNoRendererEffects?: Readonly<Record<string, { readonly sourcePointer: string; readonly allRenderersPermanentlyInactive: true }>>;
  readonly nativeParticleEnvironment?: {
    readonly gravity: { readonly x: number; readonly y: number; readonly z: number };
    readonly maximumParticleDeltaTime: number;
    readonly source: string;
    /** Probe-created orthographic viewer camera; not a claim about the combat camera. */
    readonly viewerWorldToCamera: number[];
  };
};

type DamageEffectVisualTag = {
  readonly tag: string;
  readonly sourcePointer: string;
  readonly positionPath: string;
  readonly rotationPath: string;
  readonly onEnableLookAt: readonly { readonly path: string; readonly sourcePointer: string }[];
  readonly restartPaths: readonly string[];
};
type VisualTagPlayback = { readonly source: DamageEffectVisualTag; readonly getPosition: () => NativeEffectVector;
  rotations?: Readonly<Record<string, CharacterFxmVec4>> };

export type CharacterSpineUnitEffectPrefabs = Pick<CharacterSpineEffectSceneCatalog,
  'nodes' | 'players' | 'evaluators' | 'animators' | 'otherComponents' | 'prefabs'
  | 'geometries' | 'materials' | 'textures' | 'spriteCenters' | 'slicedSpriteSources' | 'nativeAnimationContracts'
  | 'phaseRestartEvents' | 'localParticleEvents' | 'worldParticleContracts' | 'directSpineCues' | 'damageEffectVisualTags'
  | 'damageEffectPhases'>;

export function mergeCharacterSpineEffectPrefabs(shared: CharacterSpineEffectSceneCatalog,
  unit: CharacterSpineUnitEffectPrefabs): CharacterSpineEffectSceneCatalog {
  return {
    ...shared,
    nodes: [...shared.nodes, ...unit.nodes],
    players: [...shared.players, ...unit.players],
    evaluators: [...shared.evaluators, ...unit.evaluators],
    animators: [...shared.animators, ...unit.animators],
    otherComponents: [...shared.otherComponents, ...unit.otherComponents],
    prefabs: [...shared.prefabs, ...unit.prefabs],
    phaseRestartEvents: [...(shared.phaseRestartEvents ?? []), ...(unit.phaseRestartEvents ?? [])],
    localParticleEvents: [...(shared.localParticleEvents ?? []), ...(unit.localParticleEvents ?? [])],
    worldParticleContracts: { ...shared.worldParticleContracts, ...unit.worldParticleContracts },
    damageEffectPhases: { ...shared.damageEffectPhases, ...unit.damageEffectPhases },
    directSpineCues: { ...shared.directSpineCues, ...unit.directSpineCues },
    damageEffectVisualTags: { ...shared.damageEffectVisualTags, ...unit.damageEffectVisualTags },
    geometries: { ...shared.geometries, ...unit.geometries },
    materials: { ...shared.materials, ...unit.materials },
    textures: { ...shared.textures, ...unit.textures },
    spriteCenters: { ...shared.spriteCenters, ...unit.spriteCenters },
    slicedSpriteSources: { ...shared.slicedSpriteSources, ...unit.slicedSpriteSources },
    nativeAnimationContracts: { ...shared.nativeAnimationContracts, ...unit.nativeAnimationContracts },
  };
}
export interface CharacterEffectSceneOwnerContext {
  readonly ownerKey: string; readonly owner: NativeEffectOwner;
  readonly masterAnimationSpeed: number | null; readonly mapMinZ: number;
}
export type CharacterSpineEffectCategory = "skill" | "hit";

export interface CharacterSpineEffectMain {
  /** An attached idle effect can outlast one viewer replay. */
  readonly followsPreviewLoop?: boolean;
  play(animation: string, loop: boolean): void;
  queueAnimation?(animation: string): void;
  advance(delta: number, frameDelta?: number): void;
  place(transform: NativeEffectRootTransform): void;
  setVisible?(visible: boolean): void;
  setDisplayVisible?(visible: boolean): void;
  setTint?(color: CharacterFxmVec4): void;
  setEmissionColor?(color: CharacterFxmVec4): void;
  setBlendFactor?(factor: number): void;
  setInsideSpriteMask?(shapes: readonly CharacterEffectSpriteMask[]): void;
  setOutsideSpriteMask?(shapes: readonly CharacterEffectSpriteMask[]): void;
  setDissolve?(properties: Readonly<Record<string, number | CharacterFxmVec4>>): void;
  setDamageDissolve?(blend: number): void;
  bonePose?(name: string): CharacterEffectRigBone | null;
  eventFrame?(time: number, viewProjection?: ArrayLike<number>): CharacterEffectFrame;
  isComplete?(): boolean;
  destroy(): void;
}
type DirectSpineCue = {
  readonly rig: string; readonly clip: string;
  readonly duration: number; readonly timeScale: number; readonly localScale: CharacterFxmVec3;
  readonly startTime?: number;
  /** Source callback enables the renderer while the already-playing clip keeps its time. */
  readonly visibleFrom?: number;
  readonly localPosition?: CharacterFxmVec3;
  readonly localRotationZ?: number;
  readonly localFlipX?: true;
  readonly behindActor: boolean;
  readonly startWithPlayer?: boolean;
  readonly followPlayerTime?: true;
  /** Attached sprites can still follow bones after the Spine renderer stops. */
  readonly retainBonePose?: true;
  readonly insideSpriteMaskPath?: string;
  readonly outsideSpriteMaskPath?: string;
  readonly outsideSpriteMaskPaths?: readonly string[];
} & (
  { readonly playerId: string; readonly animatorDriver?: never }
  | { readonly playerId?: never; readonly animatorDriver: { readonly id: string; readonly rendererPath: string; readonly rendererId: string } }
);
type CreateSpineMain = (name: string, behindActor?: boolean, insideSpriteMask?: boolean, outsideSpriteMask?: boolean,
  category?: CharacterSpineEffectCategory) => CharacterSpineEffectMain | null;
type DirectSpinePlayback = { source: DirectSpineCue; rig?: CharacterSpineEffectMain; previousPlayerTime?: number };
type PhaseTrails = { prefab: CharacterSpineEffectPrefab; frame: CharacterFxmFrame;
  trails: CharacterSpineTrail; evaluatorIds: ReadonlySet<string>; fixedWorldOrigin: NativeEffectRootTransform | null };
type Instance = {
  category: CharacterSpineEffectCategory;
  id: number; activationOrder: number; prefab: CharacterSpineEffectPrefab | null; contract: CharacterEffectNativeAnimationContract | null;
  world: CharacterSpineWorldEffectPlayback | null;
  phaseParticles?: CharacterSpineWorldParticlePlayback;
  trails?: CharacterSpineTrail;
  continuingTrails?: PhaseTrails;
  spineMain: CharacterSpineEffectMain | null;
  spineMainEnd?: string;
  damageDissolve?: CharacterSpineTrackingFloat;
  visualTag?: VisualTagPlayback;
  directSpine?: DirectSpinePlayback[];
  phases: Readonly<Record<string, string>> | null;
  fixedWorldOrigin: NativeEffectRootTransform | null;
  fixedWorldPhase: boolean;
  plan: NativeEffectSpawnPlan; reservation: NativeEffectReservation; frame: CharacterFxmFrame | null;
  scriptOffset?: NativeEffectVector;
  original: NativeEffectRootTransform; transform: NativeEffectRootTransform; right: boolean;
  lookDirection: number | null;
  ownerKey: string | null; owner: NativeEffectOwner | null; mapMinZ: number; masterAnimationSpeed: number | null;
  animationName: string; animatorSpeed: number; cachedNormalizedTime: number;
  finalSpeed: number; externalTimeScale: number; gameSpeedType: number;
  tracked: boolean; trackedHit: boolean; autoDie: boolean; dead: boolean; pendingMain: boolean;
};
const f = Math.fround;
const identity: NativeEffectRootTransform = { kind: 'game-object', localPosition: [0, 0, 0], localEulerAngles: [0, 0, 0], localScale: [1, 1, 1] };
function delta(value: number): number {
  if (!Number.isFinite(value) || value < 0) throw new Error('Invalid effect scene delta');
  return f(value);
}

/** Motion-viewer effects played from source prefabs. */
export class CharacterSpineEffectScene {
  private readonly catalog: CharacterSpineEffectSceneCatalog;
  private readonly random: CharacterSpineEffectRandom;
  private readonly instances: Instance[] = [];
  private readonly damageMains = new Map<number, number>();
  private nextId = 1;
  private nextActivationOrder = 1;
  private readonly nativeGameOpen: boolean;
  private readonly particleContext: { gravity: { x: number; y: number; z: number }; maximumParticleDeltaTime: number } | undefined;
  private readonly createSpineMain?: CreateSpineMain;
  private readonly getCasterPosition?: () => NativeEffectVector;
  private readonly claimVisualTag?: (tag: string) => (() => NativeEffectVector) | undefined;
  constructor(catalog: CharacterSpineEffectSceneCatalog, context: {
    seed: number;
    /** Retained API; visual lifetime now uses original Animator state, not this DE timing table. */
    getAnimationDuration: (bundle: string, asset: string, animation: string) => number;
    /** false is the explicit non-battle original Anim2D verification fixture. */
    nativeGameOpen?: boolean;
    particleContext?: { gravity: { x: number; y: number; z: number }; maximumParticleDeltaTime: number };
    createSpineMain?: CreateSpineMain;
    getCasterPosition?: () => NativeEffectVector;
    claimVisualTag?: (tag: string) => (() => NativeEffectVector) | undefined;
  }) {
    this.catalog = catalog; this.random = new CharacterSpineEffectRandom(context.seed);
    this.nativeGameOpen = context.nativeGameOpen !== false; this.particleContext = context.particleContext;
    this.createSpineMain = context.createSpineMain;
    this.getCasterPosition = context.getCasterPosition;
    this.claimVisualTag = context.claimVisualTag;
  }
  get liveCount(): number { return this.instances.filter(instance => !instance.dead).length; }
  get hasLiveDamageEffectVisual(): boolean {
    return this.instances.some(instance => {
      if (instance.dead) return false;
      if (instance.spineMain?.followsPreviewLoop) return instance.prefab !== null;
      return instance.phases !== null || instance.spineMain !== null || instance.contract?.holdPreviewUntilComplete === true;
    });
  }
  get liveEffectNames(): readonly string[] {
    return this.instances.filter(instance => this.isLive(instance.id)).map(instance => instance.plan.effectName);
  }
  get trackedHitCount(): number { return this.instances.filter(instance => instance.trackedHit && instance.reservation.started && !instance.dead).length; }
  /** Reserved/pending handles have not entered the live effect manager yet. */
  isLive(handle: number): boolean {
    return this.instances.some(instance => instance.id === handle && instance.reservation.started && !instance.pendingMain && !instance.dead);
  }
  get randomState(): readonly number[] { return this.random.snapshot(); }

  spawnHit(hit: NativeHitSpawn, activationFrameDelta: number): number {
    if (hit.existingBarrierAnimation) throw new Error('Existing barrier animation needs its original buff effect handle');
    const invisible = Object.entries(this.catalog.nativeNoRendererEffects ?? {}).find(([name]) => name.toUpperCase() === hit.effectName.toUpperCase())?.[1];
    // The source prefab has no visible renderer, so it needs no hit display instance.
    if (invisible?.sourcePointer && invisible.allRenderersPermanentlyInactive) return this.nextId++;
    const owner: NativeEffectOwner = { variant: 'unit', actor: { posX: hit.position.x, posZ: hit.position.z, jumpYPos: 0, right: hit.right }, skinId: null, boneGetter: () => null };
    const plan = resolveNativeEffectSpawn({ nativeFields: { m_EffectName: hit.effectName, m_AnimName: hit.animationName, m_bFixedPos: true,
      m_OffsetX: hit.position.x, m_OffsetY: hit.position.y, m_OffsetZ: hit.position.z,
      m_fReserveTime: hit.reserveTime, m_fAnimSpeed: hit.animationSpeed }, sourceLayers: [] }, owner);
    const instance = this.create(plan, { ownerKey: '', owner, masterAnimationSpeed: null, mapMinZ: hit.mapMinZ }, false, "hit");
    instance.ownerKey = null; instance.owner = null; instance.trackedHit = hit.trackDetailedOnSuccessfulLoad;
    this.instances.push(instance);
    if (instance.reservation.started) this.activate(instance, delta(activationFrameDelta));
    return instance.id;
  }
  spawnEffect(plan: NativeEffectSpawnPlan, activationFrameDelta: number, context: CharacterEffectSceneOwnerContext): number {
    if (Object.hasOwn(this.catalog.unsupportedDirectEffectVisuals ?? {}, plan.effectName.toUpperCase())) return this.nextId++;
    const invisible = Object.entries(this.catalog.nativeNoRendererEffects ?? {}).find(([name]) => name.toUpperCase() === plan.effectName.toUpperCase())?.[1];
    // A source-verified empty prefab needs no direct-effect display instance.
    if (invisible?.sourcePointer && invisible.allRenderersPermanentlyInactive) return this.nextId++;
    const instance = this.create(plan, context, false);
    if (plan.stopExistingCutIn) for (const active of this.instances) if (active.plan.cutIn) this.stop(active.id, true);
    this.instances.push(instance);
    if (instance.reservation.started) this.activate(instance, delta(activationFrameDelta));
    return instance.id;
  }
  /** Before the owner's new events, matching ProcessEventEffect(false). */
  followOwner(ownerKey: string, owner: NativeEffectOwner, masterAnimationSpeed?: number | null): void {
    for (const instance of this.instances) if (instance.ownerKey === ownerKey && !instance.dead) {
      if (masterAnimationSpeed !== undefined) instance.masterAnimationSpeed = masterAnimationSpeed;
      if (!instance.tracked) continue;
      if (!instance.reservation.started || instance.pendingMain) { instance.tracked = false; continue; }
      instance.owner = owner;
      this.writeTransform(instance, followNativeEffectSpawn(instance.plan, instance.transform, instance.original, owner, instance.right));
    }
  }
  endOwnerState(ownerKey: string): void {
    for (const instance of this.instances) if (instance.ownerKey === ownerKey && instance.tracked && instance.reservation.started && !instance.dead && instance.plan.stateEndStop)
      this.stop(instance.id, instance.plan.stateEndStopForce);
  }
  stop(handle: number, force: boolean): void {
    const instance = this.instances.find(value => value.id === handle);
    if (!instance || instance.dead) return;
    if (instance.contract?.hasEndAnimation) throw new Error(`Unsupported original END transition: ${instance.plan.effectName}`);
    instance.world?.stop(force);
    instance.phaseParticles?.stopEmitting();
    if (force && instance.autoDie) {
      instance.dead = true;
      instance.prefab?.disable();
      instance.spineMain?.destroy();
      instance.spineMain = null;
    } else if (!force && instance.spineMainEnd && instance.animationName !== instance.spineMainEnd) {
      instance.animationName = instance.spineMainEnd;
      instance.spineMain?.play(instance.animationName, false);
    }
  }
  spawnDamageEffectMain(id: number, command: Extract<NativeDamageEffectCommand, { kind: 'main-effect' }>, context: CharacterEffectSceneOwnerContext & { readonly lookDir: boolean }, activationFrameDelta: number): number {
    if (this.damageMains.has(id)) throw new Error(`Duplicate native DE main ${id}`);
    if (context.owner.variant !== 'damage-effect' || (context.lookDir && !command.clock.direction))
      throw new Error('DE main requires its original non-LookDir context or projectile direction');
    delta(activationFrameDelta);
    const owner = { ...context.owner, actor: { ...command.clock.position, right: command.clock.right } };
    const plan = resolveNativeEffectSpawn({ nativeFields: { m_EffectName: command.effectName, m_fScaleFactor: command.scaleFactor,
      m_bUseZScale: command.useZScale, m_fAddRotate: command.addRotate }, sourceLayers: [] }, owner);
    const instance = this.create(plan, { ...context, owner }, true);
    instance.scriptOffset = command.scriptOffset;
    instance.lookDirection = context.lookDir ? nativeDamageEffectLookDirection(command.clock.direction!) : null;
    instance.autoDie = false; this.instances.push(instance); this.damageMains.set(id, instance.id);
    return instance.id;
  }
  startDamageEffectState(id: number, command: Extract<NativeDamageEffectCommand, { kind: 'state-start' }>, activationFrameDelta: number): void {
    const instance = this.main(id);
    instance.plan = { ...instance.plan, animationSpeed: command.animationSpeed };
    instance.animationName = command.animationName;
    if (instance.phases) {
      const phase = instance.phases[command.animationName];
      const current = instance.prefab;
      if (current && current.source.rootPath === phase && current.selectAnimatorBaseState(command.animationName)) {
        instance.frame = current.advanceAnimators(0);
      } else {
        const fixedWorldOrigin = phase && this.catalog.stationaryWorldDamagePhases?.includes(phase)
          ? 'stationary-root' : phase !== undefined && (this.catalog.fixedWorldDamagePhases?.includes(phase) ?? false);
        const particles = phase && (this.catalog.localParticleEvents?.includes(phase)
          || this.catalog.worldParticleContracts?.[phase]?.branch === 'damage-phase-world-v1')
          ? new CharacterSpineWorldParticlePlayback(this.catalog, phase, {
            random: this.random, gravity: this.particleContext?.gravity ?? { x: 0, y: f(-9.81), z: 0 },
            maximumParticleDeltaTime: this.particleContext?.maximumParticleDeltaTime ?? .03,
            animatorSyncAdjustTimeScale: 1, sourceRootEulerY: 0, damageEffectPhase: true, fixedWorldOrigin,
            initialGameTimeScale: this.nativeGameOpen ? f(1.1) : 1,
          }) : undefined;
        const visualTag = this.catalog.damageEffectVisualTags?.[instance.plan.effectName.toUpperCase()];
        const prefab = particles?.prefab ?? (phase ? this.createPrefab(phase, true, fixedWorldOrigin, false, visualTag?.restartPaths) : null);
        if (particles && instance.phaseParticles) particles.carryWorldParticles(instance.phaseParticles);
        const continuing = phase ? this.catalog.damagePhaseTrailContinuations?.[phase] : undefined;
        if (continuing && current && current.source.rootPath === continuing.from && instance.frame && instance.trails) {
          if (continuing.stopEmitting) instance.trails.stopEmitting();
          instance.continuingTrails = { prefab: current, frame: instance.frame, trails: instance.trails,
            evaluatorIds: new Set(continuing.evaluatorIds), fixedWorldOrigin: instance.fixedWorldOrigin };
        } else {
          instance.continuingTrails = undefined;
          current?.disable();
        }
        instance.prefab = prefab;
        instance.phaseParticles = particles;
        instance.trails = prefab ? CharacterSpineTrail.fromScene({ materials: this.catalog.materials, nodes: prefab.source.nodes }) : undefined;
        instance.fixedWorldPhase = Boolean(fixedWorldOrigin);
        instance.fixedWorldOrigin = null;
        if (prefab) {
          prefab.selectAnimatorBaseState(command.animationName);
          prefab.setSourceRootEulerY(instance.transform.localEulerAngles[1] === 180 ? 180 : 0);
          prefab.setTranslationRootScale(this.prefabRootScale(instance));
        }
        if (!instance.pendingMain) instance.frame = prefab?.enable(0) ?? null;
      }
    } else if (command.animationLoop && instance.prefab) {
      throw new Error(`Unsupported native effect loop restart: ${command.animationName}`);
    }
    this.requireAnimation(instance);
    instance.spineMain?.play(command.animationName, command.animationLoop);
    instance.animatorSpeed = getNativeEffectAnimationSpeed(instance.plan, instance.masterAnimationSpeed, 'update');
    if (instance.pendingMain) { instance.pendingMain = false; this.activate(instance, delta(activationFrameDelta), true); }
    else if (instance.prefab && instance.contract?.animatorId && instance.contract.states[command.animationName] && command.animationName.length > 1) {
      instance.frame = instance.prefab.advanceAnimators(f(.001), instance.animatorSpeed, delta(activationFrameDelta),
        { animatorId: instance.contract.animatorId, layer: instance.contract.states[command.animationName].layer });
      instance.cachedNormalizedTime = this.normalizedTime(instance);
    }
  }
  dissolveDamageEffect(id: number, event?: Pick<Extract<NativeDamageEffectCommand, { kind: 'dissolve' }>, 'amount' | 'duration'>): void {
    const instance = this.main(id);
    if (event && instance.spineMain?.setDamageDissolve) {
      if (!Number.isFinite(event.amount) || event.amount < 0 || event.amount > 1 || !(event.duration > 0) || !Number.isFinite(event.duration))
        throw new Error('Invalid source damage-effect dissolve track');
      const track = instance.damageDissolve ??= new CharacterSpineTrackingFloat();
      track.setTracking(event.amount, event.duration, nativeTrackingTypes.TDT_NORMAL);
      return;
    }
    if (instance.phases && !instance.spineMain && this.catalog.nonSpineDissolveEffects?.includes(instance.plan.effectName)) return;
    if (this.catalog.unsupportedDamageEffectVisuals?.[instance.plan.effectName.toUpperCase()]?.dissolve) return;
    throw new Error(`Unsupported live effect dissolve: ${instance.plan.effectName}/${instance.animationName}`);
  }
  followDamageEffect(id: number, clock: NativeDamageEffectSnapshot): void {
    const instance = this.main(id), actor = { ...clock.position, right: clock.right };
    const owner = { ...instance.owner!, actor }; instance.owner = owner;
    if (instance.lookDirection !== null) {
      if (!clock.direction) throw new Error('Missing original projectile direction');
      instance.lookDirection = nativeDamageEffectLookDirection(clock.direction);
    }
    this.writeTransform(instance, { right: clock.right, localPosition: [f(actor.posX), f(actor.posZ + actor.jumpYPos), f(actor.posZ)],
      localEulerAngles: instance.lookDirection !== null ? [0, 0, instance.lookDirection]
        : [instance.transform.localEulerAngles[0], clock.right ? 0 : 180, instance.transform.localEulerAngles[2]] });
    this.placeSpineMain(instance);
    this.followOwner(instance.ownerKey!, owner);
  }
  /** NKCDamageEffect.Close deletes main; tracked children Stop(false) and become auto-die. */
  dieDamageEffect(id: number): void {
    const instance = this.main(id);
    instance.dead = true; instance.prefab?.disable(); instance.spineMain?.destroy(); instance.spineMain = null;
    this.damageMains.delete(id);
    for (const child of this.instances) if (child.id !== instance.id && child.ownerKey === instance.ownerKey && child.tracked) {
      this.stop(child.id, false); child.autoDie = true; child.tracked = false;
    }
  }
  advance(frameDelta: number, context: { readonly worldStopTime: number; readonly masterStopped: boolean | null; readonly gameSpeedType: number } = { worldStopTime: 0, masterStopped: null, gameSpeedType: 0 }): void {
    const dt = delta(frameDelta);
    for (const instance of this.instances) {
      if (instance.dead || instance.pendingMain) continue;
      if (!instance.reservation.started) {
        if (!instance.reservation.advance(dt)) continue;
        this.activate(instance, dt);
      }
      if (isNativeEffectUpdateStopped(instance.plan, context.worldStopTime, context.masterStopped)) {
        // The manager skips NKCASEffect.Update; an unsynchronized player's own
        // MonoBehaviour.Update still receives the caller's Unity frame delta.
        if (instance.world) instance.frame = instance.world.advanceComponents(dt);
        else this.advanceLocalPrefab(instance, dt);
        this.advanceDirectSpine(instance, dt);
        continue;
      }
      this.updateRootScale(instance);
      if (instance.spineMain) {
        if (instance.damageDissolve?.tracking) {
          instance.damageDissolve.update(dt);
          instance.spineMain.setDamageDissolve?.(instance.damageDissolve.nowValue);
        }
        instance.spineMain.place(instance.transform);
        instance.spineMain.advance(dt * getNativeEffectAnimationSpeed(instance.plan, instance.masterAnimationSpeed, 'update'), dt);
      }
      instance.prefab?.setTranslationRootScale(this.prefabRootScale(instance));
      if (instance.prefab?.source.detachedVisualPlayer) {
        const transform = instance.fixedWorldOrigin ?? instance.transform;
        instance.prefab.setDetachedVisualRoot([...transform.localPosition], this.rotation(transform.localEulerAngles), this.prefabRootScale(instance));
      }
      if (instance.world) {
        this.writeWorldRoot(instance);
        instance.world.advanceManager(dt, getNativeEffectAnimationSpeed(instance.plan, instance.masterAnimationSpeed, 'update'), context.gameSpeedType);
        const state = instance.world.snapshot();
        instance.finalSpeed = state.finalSpeed; instance.animatorSpeed = state.animatorSpeed;
        instance.externalTimeScale = state.externalTimeScale; instance.gameSpeedType = state.gameSpeedType;
        instance.cachedNormalizedTime = state.cachedNormalizedTime;
        if (state.dead && instance.autoDie) { instance.dead = true; instance.prefab?.disable(); continue; }
        instance.frame = instance.world.advanceComponents(dt);
        this.advanceDirectSpine(instance, dt);
        continue;
      }
      const speed = updateNativeEffectAnimationSpeed(instance.plan, instance.masterAnimationSpeed, instance.finalSpeed, instance.gameSpeedType, context.gameSpeedType);
      if (speed) { instance.finalSpeed = speed.final; instance.animatorSpeed = speed.final; instance.gameSpeedType = context.gameSpeedType;
        if (speed.fxmExternalTimeScale !== null) instance.externalTimeScale = speed.fxmExternalTimeScale; }
      // NKCAnim2D caches layer-0 BEFORE its manual Animator.Update. DieCheck reads that cached value.
      const hasAnimatorPlayback = instance.animationName.length > 1
        || instance.contract?.unmatchedPlay?.requested === instance.animationName;
      if (instance.prefab && instance.contract?.animatorId) {
        instance.cachedNormalizedTime = this.normalizedTime(instance);
        if (instance.cachedNormalizedTime < 1 || !hasAnimatorPlayback) instance.frame = instance.prefab.advanceAnimators(dt, instance.animatorSpeed, dt);
      }
      if (instance.phases && instance.prefab?.source.animators.length) {
        if (instance.fixedWorldPhase && !instance.fixedWorldOrigin) instance.fixedWorldOrigin = instance.transform;
        instance.prefab.advanceAnimators(dt, instance.animatorSpeed, dt);
      }
      const animationAlive = instance.spineMain && !instance.contract?.spineMainCompanion ? !instance.spineMain.isComplete?.()
        : instance.contract?.animatorId === null ? Object.values(instance.frame?.players ?? {}).some(player => player.isPlaying)
        : instance.contract !== null && hasAnimatorPlayback && instance.cachedNormalizedTime < 1;
      if (!animationAlive && instance.autoDie) { instance.dead = true; instance.prefab?.disable(); continue; }
      this.advanceLocalPrefab(instance, dt, instance.animatorSpeed);
      this.advanceDirectSpine(instance, dt);
    }
    for (let index = this.instances.length - 1; index >= 0; index--) if (this.instances[index].dead) {
      this.instances[index].spineMain?.destroy();
      for (const cue of this.instances[index].directSpine ?? []) cue.rig?.destroy();
      this.instances.splice(index, 1);
    }
  }
  private advanceLocalPrefab(instance: Instance, delta: number, animatorSpeed?: number): void {
    if (!instance.prefab) return;
    const visualTag = instance.visualTag;
    if (visualTag && !visualTag.rotations) this.startVisualTag(instance, visualTag);
    instance.frame = instance.prefab.advancePlayers(delta, instance.externalTimeScale);
    instance.trails?.advance(delta);
    const continuing = instance.continuingTrails;
    if (continuing) {
      continuing.frame = continuing.prefab.advanceTrailPlayers(delta, instance.externalTimeScale, continuing.evaluatorIds, animatorSpeed);
      continuing.trails.advance(delta);
    }
    const particles = instance.phaseParticles;
    if (particles) {
      const transform = instance.fixedWorldOrigin ?? instance.transform;
      particles.setRootTransform(transform.localPosition, this.rotation(transform.localEulerAngles), this.prefabRootScale(instance));
      instance.frame = particles.advanceParticles(delta, instance.externalTimeScale);
    }
  }

  frame(time: number, worldToCamera?: number[], viewWidth?: number, viewProjection?: ArrayLike<number>,
    visibility?: Readonly<Record<CharacterSpineEffectCategory, boolean>>): CharacterEffectFrame {
    const draws: CharacterEffectFrame['draws'] = []; let sourceOrder = 0;
    const casterPosition = this.getCasterPosition?.();
    function append(instanceId: number, frame: CharacterEffectFrame) {
      for (const draw of frame.draws) draws.push({ ...draw, path: `${instanceId}:${draw.path}`, sourceRendererOrder: sourceOrder + draw.sourceRendererOrder,
        sortingGroups: draw.sortingGroups?.map(group => ({ ...group, path: `${instanceId}:${group.path}`, sourceOrder: sourceOrder + group.sourceOrder })) });
    }
    for (const instance of [...this.instances].sort((a, b) => a.activationOrder - b.activationOrder)) {
      if (instance.dead || instance.pendingMain || visibility?.[instance.category] === false) continue;
      const rigFrame = instance.spineMain?.eventFrame?.(time, viewProjection);
      if (rigFrame) {
        append(instance.id, rigFrame);
        let lastOrder = -1;
        for (const draw of rigFrame.draws) {
          lastOrder = Math.max(lastOrder, draw.sourceRendererOrder);
          for (const group of draw.sortingGroups ?? []) lastOrder = Math.max(lastOrder, group.sourceOrder);
        }
        sourceOrder += lastOrder + 1;
      }
      if (!instance.frame || !instance.prefab) continue;
      const placed = this.placedPrefabFrame(instance, instance.frame, instance.prefab.source.rootPath);
      const frame = this.visualTagPose(instance, placed);
      const rigBone: CharacterEffectRigBoneGetter = (rig, bone) =>
        instance.directSpine?.find(cue => cue.source.rig === rig && cue.rig)?.rig?.bonePose?.(bone)
        ?? (rig === instance.plan.effectName.toUpperCase() ? instance.spineMain?.bonePose?.(bone) : undefined);
      const continuing = instance.continuingTrails;
      if (continuing) {
        const source = continuing.prefab.source;
        const previousFrame = this.placedPrefabFrame(instance, continuing.frame, source.rootPath,
          continuing.prefab, continuing.fixedWorldOrigin ?? instance.transform);
        append(instance.id, characterEffectSpriteFrame({ ...this.catalog, nodes: source.nodes }, previousFrame,
          time, undefined, rigBone, undefined, continuing.trails, true));
        sourceOrder += source.nodes.length + source.nodes.reduce((count, node) => count + (node.renderers?.length ?? 0), 0);
      }
      const drawing = instance.world
        ? characterSpineWorldParticleFrame(this.catalog, instance.world.playback, time, worldToCamera, rigBone, viewWidth)
        : characterEffectSpriteFrame({ ...this.catalog, nodes: instance.prefab.source.nodes }, frame, time, undefined, rigBone,
          casterPosition && instance.scriptOffset ? { position: casterPosition, scriptOffset: instance.scriptOffset } : undefined,
          instance.trails);
      if (instance.phaseParticles)
        appendCharacterSpineParticleDraws(this.catalog, instance.phaseParticles, instance.phaseParticles.prefab.source.nodes,
          drawing, frame, {}, worldToCamera, viewWidth);
      append(instance.id, drawing);
      sourceOrder += instance.prefab.source.nodes.length + instance.prefab.source.nodes.reduce((count, node) => count + (node.renderers?.length ?? 0), 0);
    }
    return { time, draws, ...(worldToCamera ? { sortWorldToCamera: worldToCamera } : {}) };
  }
  clear(): void {
    for (const instance of this.instances) {
      instance.prefab?.disable();
      instance.spineMain?.destroy();
      for (const cue of instance.directSpine ?? []) cue.rig?.destroy();
    }
    this.instances.length = 0;
    this.damageMains.clear();
  }

  private create(plan: NativeEffectSpawnPlan, context: CharacterEffectSceneOwnerContext, pendingMain: boolean,
    category: CharacterSpineEffectCategory = "skill"): Instance {
    if (plan.parentType !== 0 || plan.cutIn) throw new Error(`Unsupported native effect parent/cut-in ${plan.effectName}`);
    if (!Number.isFinite(context.mapMinZ) || (context.masterAnimationSpeed !== null && !Number.isFinite(context.masterAnimationSpeed))) throw new Error('Explicit native effect map/master speed required');
    const key = plan.effectName.toUpperCase();
    const directSpineMain = !pendingMain && Object.hasOwn(this.catalog.directSpineMainEnds ?? {}, key);
    const spineMainEnd = directSpineMain ? this.catalog.directSpineMainEnds?.[key] ?? undefined : undefined;
    const spineMain = pendingMain || directSpineMain
      ? this.createSpineMain?.(key, undefined, undefined, undefined, category) ?? null
      : null;
    const phases = pendingMain ? this.catalog.damageEffectPhases?.[plan.effectName.toUpperCase()] ?? null : null;
    const names = new Set([...this.catalog.prefabs.map(value => value.name), ...Object.keys(this.catalog.nativeNoRendererEffects ?? {})]);
    const matches = [...names].filter(name => name.toUpperCase() === plan.effectName.toUpperCase());
    if (!spineMain && !phases && matches.length !== 1) throw new Error(`Effect prefab is not available: ${plan.effectName}`);
    const name = matches[0], invisible = this.catalog.nativeNoRendererEffects?.[name];
    if (invisible && !pendingMain) throw new Error(`Invisible prefab lifecycle is only audited for DE main: ${name}`);
    if (invisible && (!invisible.sourcePointer || invisible.allRenderersPermanentlyInactive !== true)) throw new Error('Missing original permanently-inactive-renderer evidence');
    const sourceContract = this.catalog.nativeAnimationContracts?.[name];
    const spineCompanion = directSpineMain && spineMain && sourceContract?.spineMainCompanion === true;
    const contract = invisible || (spineMain && !spineCompanion) || phases ? null : sourceContract;
    const defaultParticleAnimator = this.catalog.worldParticleContracts?.[name]?.emptyAnimationUsesDefault === true
      && plan.animationName === '' && !pendingMain;
    if (!invisible && (!spineMain || spineCompanion) && !phases && (!contract || !contract.sourcePointer || contract.hasEndAnimation
      || (contract.hasBaseLoopAnimation && !defaultParticleAnimator)))
      throw new Error(`Unsupported or unaudited native effect animation/particles: ${name}`);
    const hasParticles = !!contract?.particleSystemCount;
    if (contract?.fixedWorldOrigin === 'stationary-root' && (pendingMain || plan.tracked))
      throw new Error(`A stationary World effect cannot follow its owner: ${name}`);
    const localEndParticles = this.catalog.localParticleEvents?.includes(name) && contract?.states.BASE_END?.layer === 0;
    const directEndParticles = hasParticles && !pendingMain && plan.animationName === 'BASE_END'
      && (localEndParticles || (this.catalog.damageEffectPhases?.[key]?.BASE_END === name
        && this.catalog.worldParticleContracts?.[name]?.branch === 'damage-phase-world-v1'));
    // A damage-effect Play for a missing BASE_END leaves the original sole BASE state running.
    // Bind its particles to that same prefab so the unmatched Play preserves the FXM clocks.
    const singleStateDamageParticles = hasParticles && pendingMain
      && this.catalog.worldParticleContracts?.[name]?.branch === 'damage-phase-world-v1'
      && contract?.unmatchedPlay?.requested === 'BASE_END' && contract.unmatchedPlay.defaultState === 'BASE'
      && contract.states.BASE?.layer === 0 && Object.values(contract.states).filter(state => state.layer === 0).length === 1;
    const phaseParticlePlayback = directEndParticles || singleStateDamageParticles;
    if (hasParticles && (!this.particleContext || !this.nativeGameOpen
      || (!phaseParticlePlayback && (pendingMain || (plan.animationName !== 'BASE' && !defaultParticleAnimator)))))
      throw new Error(`World effect requires the original environment and audited fresh BASE lifecycle: ${name}`);
    const world = hasParticles && !phaseParticlePlayback ? new CharacterSpineWorldEffectPlayback(this.catalog, name, {
      random: this.random, ...this.particleContext!, animatorSyncAdjustTimeScale: 1, sourceRootEulerY: 0,
      fixedWorldOrigin: contract?.fixedWorldOrigin,
    }) : null;
    const endsWithAnimator = !pendingMain && plan.animationName.length > 1 && contract?.states[plan.animationName]?.layer === 0;
    const phaseParticles = phaseParticlePlayback ? new CharacterSpineWorldParticlePlayback(this.catalog, name, {
      random: this.random, ...this.particleContext!, animatorSyncAdjustTimeScale: 1, sourceRootEulerY: 0,
      damageEffectPhase: true, endsWithAnimator, initialGameTimeScale: f(1.1),
    }) : undefined;
    const prefab = phaseParticles?.prefab ?? world?.playback.prefab ?? (invisible || (spineMain && !spineCompanion) || phases ? null
      : this.createPrefab(name, false, contract?.fixedWorldOrigin, endsWithAnimator));
    const sourceRoot = prefab?.source.nodes[0];
    if (prefab?.source.evaluators.some(value => value.type !== 'NKC_FXM_SPRITE_PMA' && value.type !== 'NKC_FXM_SPRITE' &&
      (value.fields.UseMultiTargets ? value.targetPaths?.includes(prefab.source.rootPath) : value.targetPath === prefab.source.rootPath)))
      throw new Error(`Unsupported root FXM transform override: ${name}`);
    const rotation = sourceRoot?.localRotation;
    if (rotation && (Math.abs(rotation[0]) > 1e-6 || Math.abs(rotation[1]) > 1e-6))
      throw new Error(`Unsupported tilted effect root: ${name}`);
    const original = sourceRoot ? { ...identity, localPosition: sourceRoot.localPosition, localScale: sourceRoot.localScale,
      localEulerAngles: rotation?.[2] ? characterEffectQuaternionEuler(rotation) : identity.localEulerAngles }
      : identity;
    const trails = prefab && !world ? CharacterSpineTrail.fromScene({ materials: this.catalog.materials, nodes: prefab.source.nodes }) : undefined;
    const instance: Instance = { category, id: this.nextId++, activationOrder: 0, prefab, world, phaseParticles, trails, spineMain, spineMainEnd, phases, fixedWorldOrigin: null, fixedWorldPhase: false, contract: contract ?? null, plan, original, transform: { ...original }, right: plan.right, lookDirection: null,
      ownerKey: context.ownerKey, owner: context.owner, mapMinZ: f(context.mapMinZ), masterAnimationSpeed: context.masterAnimationSpeed,
      reservation: new NativeEffectReservation(plan.reserveTime), frame: null, animationName: plan.animationName, animatorSpeed: 1, cachedNormalizedTime: 0,
      finalSpeed: 1, externalTimeScale: this.nativeGameOpen ? f(1.1) : 1, gameSpeedType: 0, tracked: plan.tracked, trackedHit: false, autoDie: plan.autoDie, dead: false, pendingMain };
    if (!pendingMain) this.requireAnimation(instance);
    return instance;
  }
  private createPrefab(name: string, damageEffectPhase = false,
    fixedWorldOrigin: CharacterSpineEffectPrefabContext['fixedWorldOrigin'] = false, endsWithAnimator = false,
    externalRestartPaths?: readonly string[]): CharacterSpineEffectPrefab {
    return new CharacterSpineEffectPrefab(this.catalog, name, {
      random: this.random, maximumParticleDeltaTime: .03, animatorSyncAdjustTimeScale: 1, sourceRootEulerY: 0,
      damageEffectPhase, fixedWorldOrigin, endsWithAnimator, externalRestartPaths,
    });
  }
  private requireAnimation(instance: Instance): void {
    if (!instance.contract) return;
    if (instance.contract.animatorId === null) {
      const source = instance.prefab!.source;
      const [player] = source.players;
      if (Object.keys(instance.contract.states).length || instance.contract.unmatchedPlay
        || source.animators.length || source.players.length !== 1 || source.effectDelays?.length
        || player.fields.AutoStart !== 1 || player.fields.Loop || player.fields.SimulationSpace !== 1)
        throw new Error(`Unsupported Animator-free effect: ${instance.plan.effectName}`);
      return;
    }
    const fallback = instance.contract.unmatchedPlay;
    if (instance.animationName.length <= 1 && fallback?.requested !== instance.animationName) return;
    const state = instance.contract.states[instance.animationName]
      ?? (fallback?.requested === instance.animationName ? instance.contract.states[fallback.defaultState] : undefined);
    if (!state || state.layer !== 0 || !(state.length > 0)) throw new Error(`Missing native effect animation: ${instance.plan.effectName}/${instance.animationName}`);
    const prefab = instance.prefab!;
    const animator = prefab.source.animators.find(value => value.id === instance.contract!.animatorId);
    const phase = animator?.baseStates?.[instance.animationName];
    const matchesPhase = phase?.layer.layer === state.layer && phase.layer.length === state.length && phase.layer.loop === state.loop;
    if (animator && prefab.source.animators.length === 1 && matchesPhase && prefab.selectAnimatorBaseState(instance.animationName)) return;
    if (!animator || prefab.source.animators.length !== 1 || animator.layers.find(value => value.layer === 0)?.length !== state.length
      || Object.values(instance.contract.states).some(value => value.layer === 0 && value !== state)) throw new Error(`Unsupported multi-state native effect Animator: ${instance.plan.effectName}`);
  }
  private activate(instance: Instance, frameDelta: number, mainState = false): void {
    instance.activationOrder = this.nextActivationOrder++;
    instance.animatorSpeed = getNativeEffectAnimationSpeed(instance.plan, instance.masterAnimationSpeed, mainState ? 'update' : 'initial-play');
    // Original Play evaluates .001 sec: selected BASE stays at zero while other
    // layers advance, before delayed FXM Restart (original Anim2D native oracle).
    if (instance.world) instance.frame = instance.world.enable(instance.animatorSpeed);
    else if (instance.prefab) instance.frame = instance.prefab.enable(
      instance.contract?.animatorId !== null && instance.animationName.length > 1 ? f(f(.001) * instance.animatorSpeed) : 0,
      instance.contract?.animatorId && instance.contract.states[instance.animationName] && instance.animationName.length > 1
        ? { animatorId: instance.contract.animatorId, layer: instance.contract.states[instance.animationName].layer } : undefined);
    this.writeTransform(instance, startNativeEffectSpawn(instance.plan, instance.transform, instance.original));
    this.updateRootScale(instance);
    instance.prefab?.setTranslationRootScale(this.prefabRootScale(instance));
    this.writeWorldRoot(instance);
    if (instance.lookDirection !== null)
      this.writeTransform(instance, { right: instance.right, localEulerAngles: [0, 0, instance.lookDirection] });
    if (instance.contract?.fixedWorldOrigin) instance.fixedWorldOrigin = instance.transform;
    instance.spineMain?.place(instance.transform);
    if (instance.spineMain && instance.phaseParticles?.prefab.source.nodes.some(node =>
      node.rigBone?.rig === instance.plan.effectName.toUpperCase()))
      instance.phaseParticles.setRigBoneGetter((rig, bone) =>
        rig === instance.plan.effectName.toUpperCase() ? instance.spineMain?.bonePose?.(bone) : undefined);
    if (!mainState) instance.spineMain?.play(instance.animationName, false);
    if (instance.contract?.spineMainCompanion && instance.spineMain)
      instance.world?.playback.setRigBoneGetter((rig, bone) =>
        rig === instance.plan.effectName.toUpperCase() ? instance.spineMain?.bonePose?.(bone) : undefined);
    const visualTag = mainState && this.catalog.damageEffectVisualTags?.[instance.plan.effectName.toUpperCase()];
    const marker = visualTag && this.claimVisualTag?.(visualTag.tag);
    if (visualTag && marker) instance.visualTag = { source: visualTag, getPosition: marker };
    const cuePrefab = mainState ? instance.phases?.[instance.animationName] : instance.plan.effectName;
    const cues = cuePrefab && this.catalog.directSpineCues?.[cuePrefab.toUpperCase()];
    if (cues && this.createSpineMain) {
      instance.directSpine = [];
      try {
        for (const source of 'rig' in cues ? [cues] : cues) {
          instance.directSpine.push({ source, rig: source.startWithPlayer || source.startTime ? undefined : this.startDirectSpine(instance, source) });
        }
      } catch (error) {
        for (const cue of instance.directSpine) cue.rig?.destroy();
        throw error;
      }
    }
    instance.cachedNormalizedTime = this.normalizedTime(instance);
    void frameDelta;
  }
  private startVisualTag(instance: Instance, playback: VisualTagPlayback): void {
    const { source } = playback, prefab = instance.prefab;
    if (!prefab || !instance.frame || !source.sourcePointer) throw new Error("Missing original tagged effect pose");
    const root = prefab.source.rootPath;
    const frame = this.placedPrefabFrame(instance, instance.frame, root);
    const { nodes } = frame, world = characterEffectWorldMatrix(frame);
    if (nodes[source.positionPath]?.parentPath !== root || nodes[source.rotationPath]?.parentPath !== root)
      throw new Error("Invalid original tagged effect root");
    const rootRotation = nodes[root].localRotation;
    const inverseRoot = [-rootRotation[0], -rootRotation[1], -rootRotation[2], rootRotation[3]];
    const localRotation = (angles: CharacterFxmVec3) => characterEffectWorldQuaternion([this.rotation(angles), inverseRoot]);
    // The native one-shot LookAt on the impact children runs on enable, before the first tag copy.
    const initialMarker = world(source.positionPath);
    const rotations: Record<string, CharacterFxmVec4> = {};
    for (const look of source.onEnableLookAt) {
      const node = nodes[look.path], hip = node.parentPath && nodes[node.parentPath];
      if (!look.sourcePointer || !hip || !hip.parentPath
        || hip.localRotation.some((value, index) => value !== (index === 3 ? 1 : 0))
        || nodes[hip.parentPath].localRotation.some((value, index) => value !== (index === 3 ? 1 : 0)))
        throw new Error("Invalid original vertical LookAt pose");
      const unconstrained = { ...frame, nodes: { ...nodes, [hip.path]: { ...hip, positionSourcePath: undefined } } };
      const from = characterEffectWorldMatrix(unconstrained)(look.path);
      rotations[look.path] = localRotation([0, from[12] < initialMarker[12] ? 180 : 0, 0]);
    }
    const origin = world(source.rotationPath), marker = playback.getPosition();
    const angle = Math.atan2(origin[13] - marker[1], origin[12] - marker[0]) * (180 / Math.PI);
    rotations[source.rotationPath] = localRotation([0, 0, angle]);
    playback.rotations = rotations;
    prefab.restartTargets(source.restartPaths);
  }

  private visualTagPose(instance: Instance, frame: CharacterFxmFrame): CharacterFxmFrame {
    const playback = instance.visualTag;
    if (!playback?.rotations) return frame;
    const marker = frame.nodes[playback.source.positionPath];
    const nodes = { ...frame.nodes };
    if (marker.activeInHierarchy && marker.parentPath) {
      const position = inverseTransformPoint(characterEffectWorldMatrix(frame)(marker.parentPath), playback.getPosition());
      if (!position) throw new Error("Invalid original visual tag parent");
      nodes[marker.path] = { ...marker, localPosition: position.map(f) as CharacterFxmVec3 };
    }
    for (const [path, rotation] of Object.entries(playback.rotations)) nodes[path] = { ...nodes[path], localRotation: rotation };
    return { ...frame, nodes };
  }

  private startDirectSpine(instance: Instance, source: DirectSpineCue): CharacterSpineEffectMain {
    const rig = this.createSpineMain?.(source.rig, source.behindActor,
      Boolean(source.insideSpriteMaskPath), Boolean(source.outsideSpriteMaskPath ?? source.outsideSpriteMaskPaths?.length),
      instance.category);
    if (!rig) throw new Error(`Missing source direct Spine effect: ${source.rig}`);
    try {
      this.placeDirectSpine(instance, source, rig);
      if (source.visibleFrom !== undefined) {
        if (!rig.setVisible) throw new Error(`Missing source Spine renderer visibility: ${source.rig}`);
        rig.setVisible(false);
      }
      rig.play(source.clip, false);
      return rig;
    } catch (error) {
      rig.destroy();
      throw error;
    }
  }
  private placeDirectSpine(instance: Instance, cue: DirectSpineCue, rig: CharacterSpineEffectMain): void {
    const transform = instance.fixedWorldOrigin ?? instance.transform;
    const [x, y, z] = transform.localScale;
    const [sx, sy, sz] = cue.localScale;
    let localPosition = transform.localPosition;
    if (cue.localPosition) {
      const [px, py, pz] = cue.localPosition;
      const basis = characterEffectTrs(localPosition, characterEffectEulerQuaternion(transform.localEulerAngles), transform.localScale);
      localPosition = [
        basis[12] + basis[0] * px + basis[4] * py + basis[8] * pz,
        basis[13] + basis[1] * px + basis[5] * py + basis[9] * pz,
        basis[14] + basis[2] * px + basis[6] * py + basis[10] * pz,
      ];
    }
    const [pitch, yaw, roll] = transform.localEulerAngles;
    if (cue.localRotationZ && (pitch !== 0 || x !== y)) {
      throw new Error(`Unsupported source direct Spine rotation: ${cue.rig}`);
    }
    const facing = cue.localFlipX ? (yaw === 180 ? 0 : 180) : yaw;
    rig.place({ ...transform, localPosition, localScale: [x * sx, y * sy, z * sz],
      localEulerAngles: [pitch, facing, roll + (cue.localRotationZ ?? 0)] });
    const outside = cue.outsideSpriteMaskPaths ?? (cue.outsideSpriteMaskPath ? [cue.outsideSpriteMaskPath] : undefined);
    const maskPaths = outside ?? (cue.insideSpriteMaskPath ? [cue.insideSpriteMaskPath] : []);
    if (maskPaths.length) {
      const setMask = outside ? rig.setOutsideSpriteMask : rig.setInsideSpriteMask;
      if (!instance.frame || !instance.prefab || !setMask) throw new Error(`Missing source Spine masks for ${cue.rig}`);
      const maskFrame = this.placedPrefabFrame(instance, instance.frame, instance.prefab.source.rootPath);
      const matrix = characterEffectWorldMatrix(maskFrame);
      setMask.call(rig, maskPaths.flatMap(path => {
        const node = maskFrame.nodes[path];
        if (!node?.spriteMask) throw new Error(`Missing source Spine mask: ${path}`);
        const { geometry, alphaCutoff, enabled } = node.spriteMask;
        return enabled && node.activeInHierarchy ? [{ geometry, alphaCutoff, objectToWorld: Array.from(matrix(path)) }] : [];
      }));
    }
    if (cue.animatorDriver) {
      const driver = cue.animatorDriver;
      const node = instance.frame?.nodes[driver.rendererPath];
      const renderer = node?.renderers?.find(value => value.id === driver.rendererId);
      if (!node || !renderer || !rig.setVisible) throw new Error("Missing source Spine renderer: " + driver.rendererId);
      rig.setVisible(node.activeInHierarchy && renderer.enabled);
      if (renderer.materialProperties) {
        if (!rig.setDissolve) throw new Error("Missing source Spine material: " + driver.rendererId);
        rig.setDissolve(renderer.materialProperties);
      }
    }
  }
  private advanceDirectSpine(instance: Instance, delta: number): void {
    for (const cue of instance.directSpine ?? []) {
      const { source } = cue;
      if (source.animatorDriver) {
        const state = instance.frame?.animators[source.animatorDriver.id]?.find(layer => layer.layer === 0);
        if (!state) throw new Error("Missing source Spine Animator: " + source.animatorDriver.id);
        const time = state.normalizedTime * source.duration;
        if (state.normalizedTime >= 1) {
          cue.rig?.destroy();
          cue.rig = undefined;
          continue;
        }
        cue.rig ??= this.startDirectSpine(instance, source);
        const previous = cue.previousPlayerTime ?? 0;
        if (time < previous) cue.rig.play(source.clip, false);
        this.placeDirectSpine(instance, source, cue.rig);
        cue.rig.advance((time < previous ? time : time - previous) * source.timeScale);
        cue.previousPlayerTime = time;
        continue;
      }
      const player = instance.frame?.players[source.playerId];
      const renderFinished = (player?.playbackTime ?? 0) >= source.duration;
      if (!player?.isPlaying || player.playbackTime < (source.startTime ?? 0)
        || (renderFinished && !(source.retainBonePose && cue.rig))) {
        cue.rig?.destroy();
        cue.rig = undefined;
        cue.previousPlayerTime = undefined;
        continue;
      }
      let step = delta;
      if (source.followPlayerTime) {
        const start = source.startTime ?? 0;
        let previous = cue.previousPlayerTime ?? start;
        if (player.playbackTime < previous) {
          cue.rig?.play(source.clip, false);
          previous = start;
        }
        step = player.playbackTime - previous;
        cue.previousPlayerTime = player.playbackTime;
      }
      if (cue.rig) this.placeDirectSpine(instance, source, cue.rig);
      else if (source.startWithPlayer || source.startTime) cue.rig = this.startDirectSpine(instance, source);
      cue.rig?.advance(step * source.timeScale);
      if (renderFinished || source.visibleFrom !== undefined)
        cue.rig?.setVisible?.(!renderFinished && player.playbackTime >= (source.visibleFrom ?? 0));
    }
  }
  private placeSpineMain(instance: Instance): void {
    if (!instance.spineMain) return;
    this.updateRootScale(instance);
    instance.spineMain.place(instance.transform);
  }
  private updateRootScale(instance: Instance): void {
    const { plan, transform, original, mapMinZ } = instance;
    instance.transform = { ...transform, localScale: scaleNativeEffectSpawn(plan, transform, original, transform.localPosition[2], mapMinZ) };
  }
  private prefabRootScale(instance: Instance, prefab = instance.prefab,
    transform = instance.fixedWorldOrigin ?? instance.transform): CharacterFxmVec3 {
    const [x, y, z] = transform.localScale;
    // A damage-effect phase sits under the moving effect root.
    const sourceScale = instance.phases && prefab?.source.nodes[0].localScale;
    if (!sourceScale) return [x, y, z];
    return [f(x * sourceScale[0]), f(y * sourceScale[1]), f(z * sourceScale[2])];
  }
  private placedPrefabFrame(instance: Instance, frame: CharacterFxmFrame, rootPath: string, prefab = instance.prefab,
    transform = instance.fixedWorldOrigin ?? instance.transform): CharacterFxmFrame {
    const root = frame.nodes[rootPath];
    return { ...frame, nodes: { ...frame.nodes, [rootPath]: { ...root,
      localPosition: [...transform.localPosition], localRotation: this.rotation(transform.localEulerAngles),
      localScale: this.prefabRootScale(instance, prefab, transform) } } };
  }
  private normalizedTime(instance: Instance): number {
    if (!instance.contract?.animatorId || !instance.frame) return 0;
    const state = instance.frame.animators[instance.contract.animatorId]?.find(value => value.layer === 0);
    if (!state) throw new Error('Missing live source Animator state');
    return state.normalizedTime;
  }
  private writeTransform(instance: Instance, writes: NativeEffectTransformWrites): void {
    // The viewer's supported battle-effect parent has identity TRS; other parents are rejected.
    const euler = writes.worldEulerAngles ?? writes.localEulerAngles ?? instance.transform.localEulerAngles;
    this.rotation(euler);
    instance.transform = { ...instance.transform, localPosition: writes.localPosition ?? instance.transform.localPosition, localEulerAngles: euler };
    instance.right = writes.right;
    if (!instance.fixedWorldOrigin) instance.prefab?.setSourceRootEulerY(euler[1] === 180 ? 180 : 0);
    this.writeWorldRoot(instance);
  }
  private writeWorldRoot(instance: Instance): void {
    if (!instance.world) return;
    const euler = instance.transform.localEulerAngles;
    // Quaternion.Euler IL0009..0013 -> native 598C40: float Deg2Rad,
    // then float half-angle before sinf/cosf. Preserve the original 180-degree residue.
    const rotation: CharacterFxmVec4 = euler[0] === 0 && euler[2] === 0
      ? [0, f(Math.sin(f(f(euler[1] * f(Math.PI / 180)) * .5))), 0, f(Math.cos(f(f(euler[1] * f(Math.PI / 180)) * .5)))]
      : this.rotation(euler);
    instance.world.playback.setRootTransform(instance.transform.localPosition, rotation, instance.transform.localScale);
    instance.frame = instance.world.playback.snapshot();
  }
  private rotation(euler: readonly number[]): CharacterFxmVec4 {
    if (euler[0] !== 0 || (euler[1] !== 0 && euler[1] !== 180)) throw new Error('Unsupported nonplanar original effect root rotation');
    const half = euler[2] * Math.PI / 360, sine = f(Math.sin(half)), cosine = f(Math.cos(half));
    return euler[1] === 180 ? [sine, cosine, 0, 0] : [0, 0, sine, cosine];
  }
  private main(id: number): Instance {
    const handle = this.damageMains.get(id), instance = this.instances.find(value => value.id === handle);
    if (!instance || instance.dead) throw new Error(`Missing native DE main ${id}`);
    return instance;
  }
}
