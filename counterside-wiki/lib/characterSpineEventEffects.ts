import { CharacterSpineEffectPrefab, characterEffectRandomSamples, selectCharacterSpineEffectPrefab,
  type CharacterSpineEffectPrefabCatalog, type CharacterSpineEffectPrefabContext } from "./characterSpineEffectPrefab";
import { characterEffectSpriteFrame, characterEffectTrs, characterEffectWorldMatrix, type CharacterEffectRigBoneGetter,
  type CharacterEffectSpriteScene } from "./characterSpineEffectPose";
import { CharacterSpineEffectRandom } from "./characterSpineEffectRandom";
import { CharacterSpineEffectLifecycle } from "./characterSpineEffectLifecycle";
import { characterEffectEulerQuaternion, characterEffectStoredQuaternion } from "./characterSpineEffectRotation";
import { characterEffectWorldQuaternion } from "./characterSpineEffectTransform";
import { nativeCharacterFxmCurve, nativeCharacterFxmGradientColor, nativeCharacterFxmHsvColor,
  type CharacterFxmFields, type CharacterFxmFrame, type CharacterFxmVec3, type CharacterFxmVec4 } from "./characterSpineEffectFxm";
import { inverseTransformPoint, multiplyCharacterEffectMatrices, type CharacterEffectFrame } from "./characterSpineEffectMesh";
import type { CharacterSpineEffectMain, CharacterSpineEffectSceneCatalog } from "./characterSpineEffectScene";
import type { NativeEffectBone, NativeEffectRootTransform } from "./characterSpineEffectSpawn";
import { CharacterSpineParticleSimulation, CharacterSpineWorldParticlePlayback } from "./characterSpineWorldParticlePlayback";
import { appendCharacterSpineParticleDraws } from "./characterSpineWorldParticleFrame";
import { CharacterSpineExternalParticles, type CharacterSpineExternalParticleSource } from "./characterSpineExternalParticles";
import { CharacterSpineTrail } from "./characterSpineTrail";
import type { SpineEmissionAssets, SpineEmissionFrame } from "./characterSpineEmission";

type BodyEmissionCue = { readonly player: string; readonly restart: boolean };
type BodyEmissionClock = {
  readonly duration: number;
  readonly timeScale: number;
  readonly loop: boolean;
};
type BodyEmissionProgram = BodyEmissionClock & ({
  readonly power: CharacterFxmFields;
  readonly gradient: CharacterFxmFields;
} | {
  readonly tintMask: {
    readonly power: number;
    readonly mix: number;
    readonly tint: CharacterFxmFields;
    readonly emissionHsv: CharacterFxmFields;
    readonly blackHsv: CharacterFxmFields;
  };
});

export type CharacterSpineEventEffectCatalog = CharacterSpineEffectPrefabCatalog & CharacterEffectSpriteScene & {
  /** Null represents a persistent source effect controlled by explicit stop cues. */
  readonly events: Readonly<Record<string, number | null>>;
  readonly parentScale: readonly [number, number, number];
  readonly parentScaleByEffect?: Readonly<Record<string, CharacterFxmVec3>>;
  readonly axisHolders?: Readonly<Record<string, readonly { readonly path: string;
    readonly angles: readonly [number | null, number | null, number | null] }[]>>;
  readonly worldEvents?: readonly string[];
  readonly pathParticles?: CharacterSpineExternalParticleSource | CharacterSpineExternalParticleSource[];
  readonly visualTagEvents?: Readonly<Record<string, VisualTagSource>>;
  /** Original SetParent and ReParent times for an effect that starts attached. */
  readonly worldDetachWindows?: Readonly<Record<string, readonly [detachAt: number, reattachAt: number]>>;
  readonly worldSpineCues?: Readonly<Record<string, readonly WorldSpineCue[]>>;
  readonly orthographicFits?: Readonly<Record<string, {
    readonly path: string;
    readonly referenceSize: number;
    readonly referenceScale: CharacterFxmVec3;
    readonly referenceResolution?: readonly [number, number];
    /** The original fitter writes a nested transform position in world coordinates. */
    readonly nested?: true;
    readonly frontPaths?: readonly string[];
  }>>;
  /** Effect subtrees that the source sorts behind the actor. */
  readonly behindActorPaths?: Readonly<Record<string, readonly string[]>>;
  /** Actor-wide SpriteMasks toggled by one Spine event and sampled by another. */
  readonly actorSpriteMasks?: readonly {
    readonly geometry: string;
    readonly alphaCutoff: number;
    readonly range: { readonly layerId: number; readonly backOrder: number; readonly frontOrder: number };
    readonly localScale: CharacterFxmVec3;
    readonly cueStates: Readonly<Record<string, boolean>>;
  }[];
  /** Opaque source SpriteMask bounds in actor-relative world units. */
  readonly bodyOutsideMask?: {
    readonly bounds?: readonly [left: number, bottom: number, right: number, top: number];
    readonly sprite?: {
      readonly geometry: string;
      readonly alphaCutoff: number;
      readonly objectToActor: readonly number[];
    };
    readonly cueStates: Readonly<Record<string, boolean>>;
    readonly interruptAnimations: readonly string[];
  };
  readonly bodyEmission?: SpineEmissionAssets & {
    readonly players: Readonly<Record<string, BodyEmissionProgram>>;
    readonly events: Readonly<Record<string, readonly BodyEmissionCue[]>>;
    readonly starts: Readonly<Record<string, readonly BodyEmissionCue[]>>;
    readonly interrupts: Readonly<Record<string, readonly BodyEmissionCue[]>>;
  };
  readonly boneFollowers?: Readonly<Record<string, SpineBoneFollower | readonly SpineBoneFollower[]>>;
  readonly positionConstraints?: Readonly<Record<string, readonly SpinePositionConstraint[]>>;
  readonly activationStarts?: Readonly<Record<string, readonly string[]>>;
  readonly activationStartsIfInactive?: Readonly<Record<string, readonly string[]>>;
  readonly activationDeactivations?: Readonly<Record<string, readonly string[]>>;
  /** Source mesh-disable callbacks stop only the addressed Spine effects. */
  readonly activationSpineStops?: Readonly<Record<string, readonly string[]>>;
  readonly activationTimeline?: Readonly<Record<string, readonly TimedActivation[]>>;
  readonly animationStarts?: Readonly<Record<string, readonly string[]>>;
  readonly animationStartsIfInactive?: Readonly<Record<string, readonly string[]>>;
  readonly animationTimeline?: Readonly<Record<string, readonly TimedActivation[]>>;
  readonly animationStops?: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  readonly animationDeactivations?: Readonly<Record<string, readonly string[]>>;
  readonly stopEvents?: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  readonly stopRunningOnCue?: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  /** NKC_FX_SPINE_EVENT_INTERRUPTER invokes these on a different, non-ignored clip's Start. */
  readonly animationChange?: {
    readonly stopRunning: Readonly<Record<string, readonly string[]>>;
    readonly deactivate?: readonly string[];
    readonly ignoredAnimations?: readonly string[];
  };
  readonly restartTargetsOnCue?: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  readonly interruptStops?: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>>;
  readonly interruptParticleStops?: Readonly<Record<string, readonly string[]>>;
  readonly interruptDeactivations?: Readonly<Record<string, readonly string[]>>;
};

type SpineBoneFollower = { readonly path: string; readonly bone: string; readonly followRotation?: boolean; readonly followSkeletonFlip?: true };

type SpinePositionConstraint = {
  readonly path: string;
  readonly bone?: string;
  readonly sourcePath?: string;
  readonly includeInactiveSource?: boolean;
  readonly actorOffset?: CharacterFxmVec3;
  /** Position of the original orthographic fitter's child at its reference camera size. */
  readonly viewportAnchor?: { readonly referenceSize: number; readonly position: CharacterFxmVec3 };
  readonly sourceZ: number;
  readonly offset: readonly [number, number, number];
  readonly followRotation?: boolean;
  readonly rotationOffsetDegrees?: number;
  /** Full ParentConstraint targeting an unrotated BoneFollower in the actor hierarchy. */
  readonly followActorRotation?: true;
  readonly followZPosition?: true;
  /** The source parent flattens depth while retaining an invertible XY plane. */
  readonly flatParentDepth?: true;
  readonly preserveDepth?: true;
  readonly followSkeletonFlip?: true;
  readonly followLocalScale?: true;
  /** Resolve an attached anchor before World players detach on a delay cue. */
  readonly updateBeforeWorldSpawn?: true;
};

type Placement = { position: CharacterFxmVec3; spriteScale: number; rootTransform?: NativeEffectRootTransform; actorFacingRight?: boolean };
type EffectLayer = "behind" | "front";
type TimedActivation = {
  readonly time: number;
  readonly effect: string;
  readonly stopIds?: readonly string[];
  readonly stopParticles?: true;
  readonly deactivate?: true;
  readonly restartPaths?: readonly string[];
  readonly restartOnlyIfStopped?: true;
};
type WorldSpineCue = {
  readonly rig: string;
  readonly playerId?: string;
  readonly clip: string;
  readonly timeScale: number;
  readonly startTime?: number;
  readonly duration: number;
  readonly position: CharacterFxmVec3;
  readonly scale: CharacterFxmVec3;
  readonly rotationZ?: number;
  readonly behindActor: boolean;
  readonly queuedClip?: string;
  readonly followActor?: boolean;
  readonly actorRelative?: boolean;
  readonly localFlipX?: true;
  readonly tint?: { readonly color: CharacterFxmVec4 } | { readonly duration: number; readonly gradient: CharacterFxmFields };
  readonly emissionColor?: { readonly duration: number; readonly gradient: CharacterFxmFields };
  readonly blendFactor?: { readonly duration: number; readonly constant: number; readonly curve: CharacterFxmFields };
  readonly visibleUntil?: number;
  readonly outsideBoneMasks?: readonly {
    readonly bone: string;
    readonly geometry: string;
    readonly alphaCutoff: number;
    readonly offset: CharacterFxmVec3;
    readonly scale: CharacterFxmVec3;
    readonly rotateAnchor?: true;
  }[];
};
type ActiveSpineCue = {
  source: WorldSpineCue;
  initialPlacement: Placement;
  transform?: NativeEffectRootTransform;
  rig?: CharacterSpineEffectMain;
};
type BoneGetter = (name: string) => NativeEffectBone | null;
type VisualTagSource = { readonly tag: string; readonly sourcePointer: string;
  readonly localPosition: CharacterFxmVec3; readonly lifetime: number };
type ActiveEffect = {
  time: number;
  spineCues?: ActiveSpineCue[];
  stopParticles?: () => void;
  releaseParticles?: () => void;
  stopTargets(ids: readonly string[], onlyIfRunning: boolean): readonly string[];
  restartTargets(paths: readonly string[], onlyIfStopped?: boolean): void;
  update(delta: number, placement: Placement, boneGetter?: BoneGetter, viewProjection?: ArrayLike<number>): void;
  draw(time: number, placement: Placement, boneGetter?: BoneGetter, viewProjection?: ArrayLike<number>,
    rigBone?: CharacterEffectRigBoneGetter): CharacterEffectFrame;
};

const actorPath = "$spine-event-parent";
const identityTransform = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function spineCueTransform(source: WorldSpineCue, { position, spriteScale, rootTransform, actorFacingRight }: Placement): NativeEffectRootTransform {
  if (!rootTransform && source.outsideBoneMasks) {
    rootTransform = { kind: "game-object", localPosition: position, localScale: [spriteScale, spriteScale, spriteScale],
      localEulerAngles: [0, actorFacingRight === false ? 180 : 0, 0] };
  }
  if (source.actorRelative && rootTransform) {
    const { localPosition, localEulerAngles, localScale } = rootTransform;
    const matrix = characterEffectTrs(localPosition, characterEffectEulerQuaternion(localEulerAngles), localScale);
    const [x, y, z] = source.position;
    return {
      kind: "game-object",
      localPosition: [matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
        matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
        matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]],
      localScale: [source.scale[0] * localScale[0], source.scale[1] * localScale[1], source.scale[2] * localScale[2]],
      localEulerAngles: [localEulerAngles[0], source.localFlipX ? (localEulerAngles[1] + 180) % 360 : localEulerAngles[1],
        localEulerAngles[2] + (source.rotationZ ?? 0)],
    };
  }
  return {
    kind: "game-object",
    localPosition: [position[0] + source.position[0] * spriteScale, position[1] + source.position[1] * spriteScale,
      position[2] + source.position[2] * spriteScale],
    localScale: [source.scale[0] * spriteScale, source.scale[1] * spriteScale, source.scale[2] * spriteScale],
    localEulerAngles: [0, source.localFlipX ? 180 : 0, source.rotationZ ?? 0],
  };
}

function applySpineCueMask(rig: CharacterSpineEffectMain, source: WorldSpineCue, transform: NativeEffectRootTransform) {
  if (!source.outsideBoneMasks) return;
  if (!rig.bonePose || !rig.setOutsideSpriteMask || source.outsideBoneMasks.length === 0)
    throw new Error("Missing source Spine bone mask support");
  const parent = characterEffectTrs(transform.localPosition, characterEffectEulerQuaternion(transform.localEulerAngles), transform.localScale);
  rig.setOutsideSpriteMask(source.outsideBoneMasks.map(({ bone, geometry, alphaCutoff, offset, scale, rotateAnchor }) => {
    const pose = rig.bonePose!(bone);
    if (!pose) throw new Error(`Missing source Spine mask bone: ${bone}`);
    // PositionConstraint moves the anchor to the bone origin. The child
    // RotationConstraint replaces its angle but leaves the offset under that anchor.
    const rotation = characterEffectEulerQuaternion([0, 0, pose.rotationZ]);
    const anchorRotation = rotateAnchor ? rotation : [0, 0, 0, 1];
    const anchor = characterEffectTrs([pose.x, pose.y, 0], anchorRotation, [1, 1, 1]);
    const child = characterEffectTrs(offset, [0, 0, 0, 1], [1, 1, 1]);
    const center = multiplyCharacterEffectMatrices(anchor, child);
    const local = characterEffectTrs([center[12], center[13], center[14]], rotation, scale);
    return { geometry, alphaCutoff, objectToWorld: Array.from(multiplyCharacterEffectMatrices(parent, local)) };
  }));
}

function hideBranch(nodes: Record<string, CharacterFxmFrame["nodes"][string]>, path: string) {
  nodes[path] = { ...nodes[path], activeInHierarchy: false };
  for (const child of Object.keys(nodes)) {
    for (let parent = nodes[child].parentPath; parent; parent = nodes[parent].parentPath) {
      if (parent === path) { nodes[child] = { ...nodes[child], activeInHierarchy: false }; break; }
    }
  }
}

function viewportAnchorPosition(anchor: NonNullable<SpinePositionConstraint["viewportAnchor"]>, placement: Placement,
  projection: ArrayLike<number> | undefined, worldToCamera: readonly number[] | undefined): NativeEffectBone | undefined {
  if (!projection || !projection[0] || !projection[5] || projection[1] || projection[4] || !(anchor.referenceSize > 0)) return;
  const centerX = -projection[12] / projection[0], centerY = -projection[13] / projection[5];
  const centerZ = worldToCamera ? -worldToCamera[14] / worldToCamera[10] : 0;
  const ratio = Math.abs(1 / projection[5]) / anchor.referenceSize;
  const [x, y, z] = [anchor.position[0] * ratio, anchor.position[1] * ratio, anchor.position[2]];
  const offset = placement.rootTransform
    ? characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion(placement.rootTransform.localEulerAngles), placement.rootTransform.localScale)
    : null;
  return { position: offset ? [
    centerX + x * offset[0] + y * offset[4] + z * offset[8],
    centerY + x * offset[1] + y * offset[5] + z * offset[9],
    centerZ + x * offset[2] + y * offset[6] + z * offset[10],
  ] : [
    centerX + x * placement.spriteScale, centerY + y * placement.spriteScale,
    centerZ + z * placement.spriteScale,
  ] };
}

// Convert the fully weighted source constraint from world to parent space.
function applyPositionConstraints(frame: CharacterFxmFrame, constraints: readonly SpinePositionConstraint[],
  rootParents: Readonly<Record<string, readonly number[]>>, placement: Placement, boneGetter?: BoneGetter,
  viewProjection?: ArrayLike<number>, worldToCamera?: readonly number[]): CharacterFxmFrame {
  if (!constraints.length) return frame;
  const nodes = { ...frame.nodes };
  const result = { ...frame, nodes };
  for (const { path, bone, sourcePath, includeInactiveSource, actorOffset, viewportAnchor, sourceZ, offset,
    followRotation, rotationOffsetDegrees, followActorRotation, followZPosition, flatParentDepth, preserveDepth, followSkeletonFlip, followLocalScale } of constraints) {
    const node = nodes[path];
    const { position, spriteScale } = placement;
    const world = characterEffectWorldMatrix(result, rootParents);
    const anchor = sourcePath && nodes[sourcePath] && (includeInactiveSource || nodes[sourcePath].activeInHierarchy)
      ? world(sourcePath) : null;
    const source: NativeEffectBone | null | undefined = anchor ? { position: [anchor[12], anchor[13], anchor[14]] }
      : viewportAnchor ? viewportAnchorPosition(viewportAnchor, placement, viewProjection, worldToCamera)
      : actorOffset ? { position: [
      position[0] + actorOffset[0] * spriteScale,
      position[1] + actorOffset[1] * spriteScale,
      position[2] + actorOffset[2] * spriteScale,
    ] } : bone ? boneGetter?.(bone) : undefined;
    const boneScale = followLocalScale ? source?.localScale : undefined;
    if (!source || (followRotation && !source.worldEulerAngles) || (followLocalScale && !boneScale)) {
      hideBranch(nodes, path);
      continue;
    }
    const parent = node.parentPath ? world(node.parentPath) : rootParents[path];
    const matrix = parent ?? identityTransform;
    const [a, b, c, , d, e, f, , g, h, i] = matrix;
    const x = source.position[0] - matrix[12], y = source.position[1] - matrix[13];
    if (flatParentDepth) {
      const planarDeterminant = a * e - b * d;
      if (!parent || !planarDeterminant || g || h || i || followRotation || followLocalScale || followSkeletonFlip
        || Math.abs(c) > Math.hypot(a, b) * 1e-6 || Math.abs(f) > Math.hypot(d, e) * 1e-6)
        throw new Error(`Unsupported flattened PositionConstraint parent: ${path}`);
      let localRotation = node.localRotation;
      if (followActorRotation) {
        // ParentConstraint copies the source Transform's rotation, not the
        // Spine bone angle when its BoneFollower has followBoneRotation=false.
        const actor = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion(placement.rootTransform?.localEulerAngles ?? [0, 0, 0]), [1, 1, 1]);
        const parentX = Math.hypot(a, b), parentY = Math.hypot(d, e);
        if (!bone || sourcePath || Math.abs(actor[2]) > 1e-6 || Math.abs(actor[6]) > 1e-6
          || Math.abs(a * d + b * e) > parentX * parentY * 1e-6)
          throw new Error('Unsupported actor rotation on flattened ParentConstraint');
        const angle = Math.sign(planarDeterminant) * (Math.atan2(actor[1], actor[0]) - Math.atan2(b, a));
        localRotation = characterEffectEulerQuaternion([0, 0, angle * 180 / Math.PI]);
      }
      // The original BoneFollower updates XY while FLAT keeps its own depth.
      nodes[path] = { ...node, ...(followActorRotation ? { localRotation } : {}), localPosition: [
        (x * e - y * d) / planarDeterminant + offset[0],
        (y * a - x * b) / planarDeterminant + offset[1],
        node.localPosition[2],
      ] };
      continue;
    }
    if (followActorRotation) throw new Error("Actor rotation requires a flattened ParentConstraint");
    // A world FXM player can detach from its parent while its BoneFollower
    // still updates XY. Keep the depth it acquired when it detached.
    const z = followZPosition ? source.position[2] - matrix[14]
      : preserveDepth ? c * node.localPosition[0] + f * node.localPosition[1] + i * node.localPosition[2]
      : parent ? placement.position[2] + sourceZ * placement.spriteScale - matrix[14] : node.localPosition[2];
    const determinant = a * (e * i - f * h) + b * (f * g - d * i) + c * (d * h - e * g);
    if (!determinant) throw new Error(`Singular source PositionConstraint parent: ${path}`);
    const [sx, sy] = boneScale ?? [1, 1];
    let localRotation = node.localRotation;
    if (followRotation && source.worldEulerAngles) {
      const parentX = Math.hypot(a, b), parentY = Math.hypot(d, e);
      if (determinant <= 0 || Math.abs(c) > parentX * 1e-6 || Math.abs(f) > parentY * 1e-6
        || Math.hypot(g, h) > Math.abs(i) * 1e-6
        || source.worldEulerAngles.slice(0, 2).some(value => Math.abs(value) > 1e-6)
        || Math.abs(a * d + b * e) > parentX * parentY * 1e-6)
        throw new Error(`Unsupported nonplanar Spine ParentConstraint: ${path}`);
      const parentAngle = Math.atan2(b, a) * 180 / Math.PI;
      const angle = source.worldEulerAngles[2] + (sx < 0 ? 180 : 0);
      // A yaw half-turn reverses the direction of angles in the parent XY basis.
      const planarHandedness = Math.sign(a * e - b * d);
      localRotation = characterEffectEulerQuaternion([0, 0, planarHandedness * (angle - parentAngle) + (rotationOffsetDegrees ?? 0)]);
    }
    const localScale: CharacterFxmVec3 = followLocalScale || followSkeletonFlip
      ? [sx, sy * (followSkeletonFlip ? source.skeletonFlip ?? 1 : 1), 1] : node.localScale;
    nodes[path] = { ...node, localPosition: [
      (x * (e * i - f * h) + y * (f * g - d * i) + z * (d * h - e * g)) / determinant + offset[0],
      (x * (h * c - i * b) + y * (i * a - g * c) + z * (g * b - h * a)) / determinant + offset[1],
      (x * (b * f - c * e) + y * (c * d - a * f) + z * (a * e - b * d)) / determinant + offset[2],
    ], localRotation, localScale };
  }
  return result;
}

/** Plays authored SE_ACTIVE effects of the current Spine skin. */
export class CharacterSpineEventEffects {
  private bodyMaskActive = false;
  private readonly activeActorMasks = new Set<NonNullable<CharacterSpineEventEffectCatalog["actorSpriteMasks"]>[number]>();

  private spriteMasks({ position, spriteScale, rootTransform }: Placement) {
    return Array.from(this.activeActorMasks, ({ geometry, alphaCutoff, range, localScale }) => {
      const actorScale = rootTransform?.localScale ?? [spriteScale, spriteScale, spriteScale];
      const scale: CharacterFxmVec3 = [localScale[0] * actorScale[0], localScale[1] * actorScale[1], localScale[2] * actorScale[2]];
      const rotation = characterEffectEulerQuaternion(rootTransform?.localEulerAngles ?? [0, 0, 0]);
      const objectToWorld = Array.from(characterEffectTrs(rootTransform?.localPosition ?? position, rotation, scale));
      return { range, shape: { geometry, alphaCutoff, objectToWorld } };
    });
  }
  private bodyEmissionPlayer?: { name: string; source: BodyEmissionProgram; start: number };

  get bodyOutsideMaskBounds() {
    return this.bodyMaskActive ? this.catalog.bodyOutsideMask?.bounds : undefined;
  }

  bodyOutsideSpriteMask({ position, spriteScale, rootTransform, actorFacingRight }: Placement) {
    const sprite = this.bodyMaskActive ? this.catalog.bodyOutsideMask?.sprite : undefined;
    if (!sprite) return undefined;
    const rotation = characterEffectEulerQuaternion(rootTransform?.localEulerAngles ?? [0, actorFacingRight === false ? 180 : 0, 0]);
    const scale = rootTransform?.localScale ?? [spriteScale, spriteScale, spriteScale];
    const actor = characterEffectTrs(rootTransform?.localPosition ?? position, rotation, scale);
    return { geometry: sprite.geometry, alphaCutoff: sprite.alphaCutoff,
      objectToWorld: Array.from(multiplyCharacterEffectMatrices(actor, sprite.objectToActor)) };
  }

  get bodyEmissionFrame(): SpineEmissionFrame | undefined {
    const player = this.bodyEmissionPlayer;
    if (!player) return;
    const { duration, timeScale, loop } = player.source;
    const time = (this.elapsed - player.start) * timeScale;
    if ("tintMask" in player.source) {
      const { power, mix, tint, emissionHsv, blackHsv } = player.source.tintMask;
      // The source material evaluator holds its last values (ResetMode 2).
      const normalizedTime = (loop ? time % duration : Math.min(time, duration)) / duration;
      return {
        strength: power, color: nativeCharacterFxmHsvColor(emissionHsv, normalizedTime),
        tintMask: { mix, tint: nativeCharacterFxmGradientColor(tint, normalizedTime),
          black: nativeCharacterFxmHsvColor(blackHsv, normalizedTime) },
      };
    }
    if (!loop && time >= duration) return;
    const normalizedTime = (loop ? time % duration : time) / duration;
    const { power, gradient } = player.source;
    const strength = nativeCharacterFxmCurve(power, "CurveX", normalizedTime);
    if (strength !== 0) return { strength, color: nativeCharacterFxmGradientColor(gradient, normalizedTime) };
  }

  private applyBodyEmission(cues: readonly BodyEmissionCue[] | undefined) {
    for (const { player, restart } of cues ?? []) {
      const source = this.catalog.bodyEmission?.players[player];
      if (restart && source) this.bodyEmissionPlayer = { name: player, source, start: this.elapsed };
      if (!restart && this.bodyEmissionPlayer?.name === player) this.bodyEmissionPlayer = undefined;
    }
  }

  private readonly active = new Map<string, ActiveEffect>();
  private readonly random = new CharacterSpineEffectRandom(12345);
  private readonly particleReseeds = new Map<string, number>();
  private readonly pendingActivations: TimedActivation[] = [];
  private readonly externalSources: readonly CharacterSpineExternalParticleSource[];
  private readonly externalParticles = new Map<CharacterSpineExternalParticleSource, CharacterSpineExternalParticles>();
  private readonly visualTags = new Map<string, { readonly source: VisualTagSource; readonly expires: number; connected: boolean }>();
  private interruptedAnimation: string | undefined;
  private elapsed = 0;

  constructor(private readonly catalog: CharacterSpineEventEffectCatalog,
    private readonly createRig?: (name: string, behindActor: boolean, outsideSpriteMask?: boolean) => CharacterSpineEffectMain,
    private readonly particleEnvironment?: CharacterSpineEffectSceneCatalog["nativeParticleEnvironment"]) {
    const source = catalog.pathParticles;
    this.externalSources = !source ? [] : Array.isArray(source) ? source : [source];
  }

  activate(event: string, name: string, placement: Placement) {
    if (event !== "SE_ACTIVE") return;
    const tag = this.catalog.visualTagEvents?.[name];
    if (tag) this.visualTags.set(tag.tag, { source: tag, expires: this.elapsed + tag.lifetime, connected: false });
    const bodyMask = this.catalog.bodyOutsideMask;
    if (bodyMask && Object.hasOwn(bodyMask.cueStates, name)) this.bodyMaskActive = bodyMask.cueStates[name];
    for (const mask of this.catalog.actorSpriteMasks ?? []) {
      if (!Object.hasOwn(mask.cueStates, name)) continue;
      if (mask.cueStates[name]) this.activeActorMasks.add(mask);
      else this.activeActorMasks.delete(mask);
    }
    this.applyBodyEmission(this.catalog.bodyEmission?.events[name]);
    for (const source of this.externalSources) {
      if (!Object.hasOwn(source.cues, name) && !(source.burstCues && Object.hasOwn(source.burstCues, name))
        && !(source.localBurstCues && Object.hasOwn(source.localBurstCues, name))
        && !(source.distanceEmitter && Object.hasOwn(source.distanceEmitter.cues, name))
        && !(source.controlledCues && Object.hasOwn(source.controlledCues,name))
        && !(source.activeCues && Object.hasOwn(source.activeCues,name))) continue;
      if (!this.particleEnvironment) throw new Error("External Spine particles require the viewer particle environment");
      let playback = this.externalParticles.get(source);
      if (!playback) {
        playback = new CharacterSpineExternalParticles(this.catalog, source, this.particleEnvironment, this.random);
        this.externalParticles.set(source, playback);
      }
      playback.start(name, placement);
    }
    for (const target of this.catalog.activationDeactivations?.[name] ?? []) this.deactivate(target);
    const stopRigs = this.catalog.activationSpineStops?.[name];
    if (stopRigs?.length) {
      for (const effect of this.active.values()) {
        effect.spineCues = effect.spineCues?.filter(({ source, rig }) => {
          if (!stopRigs.includes(source.rig)) return true;
          rig?.destroy();
          return false;
        });
      }
    }
    for (const [target, paths] of Object.entries(this.catalog.restartTargetsOnCue?.[name] ?? {})) {
      this.active.get(target)?.restartTargets(paths);
    }
    for (const [target, ids] of Object.entries(this.catalog.stopEvents?.[name] ?? {})) {
      this.stopTargets(target, ids);
    }
    for (const [target, ids] of Object.entries(this.catalog.stopRunningOnCue?.[name] ?? {})) {
      this.stopTargets(target, ids, true);
    }
    if (Object.hasOwn(this.catalog.events, name)) this.startEffect(name, placement);
    for (const target of this.catalog.activationStarts?.[name] ?? []) this.startEffect(target, placement);
    for (const target of this.catalog.activationStartsIfInactive?.[name] ?? []) {
      if (!this.active.has(target)) this.startEffect(target, placement);
    }
    this.queueActivations(this.catalog.activationTimeline?.[name], placement);
  }

  private queueActivations(cues: readonly TimedActivation[] | undefined, placement: Placement) {
    if (!cues) return;
    for (const cue of cues) {
      if (!Number.isFinite(cue.time) || cue.time < 0) throw new Error("Invalid source Spine effect cue time");
      if (cue.time === 0) this.applyActivation(cue, placement);
      else this.pendingActivations.push({ ...cue, time: this.elapsed + cue.time });
    }
    this.pendingActivations.sort((first, second) => first.time - second.time);
  }

  private applyActivation(cue: TimedActivation, placement: Placement) {
    if (cue.deactivate) this.deactivate(cue.effect);
    else if (cue.stopIds) this.stopTargets(cue.effect, cue.stopIds);
    else if (cue.stopParticles) this.active.get(cue.effect)?.stopParticles?.();
    else if (cue.restartPaths) this.active.get(cue.effect)?.restartTargets(cue.restartPaths, cue.restartOnlyIfStopped);
    else {
      const emission = this.catalog.bodyEmission?.events[cue.effect];
      this.applyBodyEmission(emission);
      if (!emission || Object.hasOwn(this.catalog.events, cue.effect)) this.startEffect(cue.effect, placement);
    }
  }

  claimVisualTag(tag: string, getPlacement: () => Placement): (() => CharacterFxmVec3) | undefined {
    const entry = this.visualTags.get(tag);
    if (!entry || entry.connected || entry.expires <= this.elapsed) return;
    entry.connected = true;
    return () => {
      const placement = getPlacement();
      const scale = this.catalog.parentScale;
      const [x, y, z] = entry.source.localPosition;
      const right = placement.actorFacingRight !== false;
      return [Math.fround(placement.position[0] + x * scale[0] * placement.spriteScale * (right ? 1 : -1)),
        Math.fround(placement.position[1] + y * scale[1] * placement.spriteScale),
        Math.fround(placement.position[2] + z * scale[2] * placement.spriteScale)];
    };
  }

  startAnimation(animation: string, placement: Placement) {
    this.applyBodyEmission(this.catalog.bodyEmission?.starts[animation]);
    if (animation !== this.interruptedAnimation && !this.catalog.animationChange?.ignoredAnimations?.includes(animation)) {
      for (const [target, ids] of Object.entries(this.catalog.animationChange?.stopRunning ?? {})) {
        this.stopTargets(target, ids, true);
      }
      for (const target of this.catalog.animationChange?.deactivate ?? []) this.deactivate(target);
    }
    for (const target of this.catalog.animationDeactivations?.[animation] ?? []) this.deactivate(target);
    for (const [target, ids] of Object.entries(this.catalog.animationStops?.[animation] ?? {})) this.stopTargets(target, ids);
    for (const target of this.catalog.animationStarts?.[animation] ?? []) this.startEffect(target, placement);
    for (const target of this.catalog.animationStartsIfInactive?.[animation] ?? []) {
      if (!this.active.has(target)) this.startEffect(target, placement);
    }
    this.queueActivations(this.catalog.animationTimeline?.[animation], placement);
  }

  private startEffect(name: string, placement: Placement) {
    if (!Object.hasOwn(this.catalog.events, name)) throw new Error(`Missing source Spine effect: ${name}`);
    const externalStopIds = [this.catalog.stopEvents, this.catalog.stopRunningOnCue, this.catalog.animationStops, this.catalog.interruptStops]
      .flatMap(cues => Object.values(cues ?? {}).flatMap(cue => cue[name] ?? []));
    externalStopIds.push(...(this.catalog.animationChange?.stopRunning[name] ?? []));
    for (const cues of Object.values(this.catalog.activationTimeline ?? {})) {
      for (const cue of cues) if (cue.effect === name && cue.stopIds) externalStopIds.push(...cue.stopIds);
    }
    for (const cues of Object.values(this.catalog.animationTimeline ?? {})) {
      for (const cue of cues) if (cue.effect === name && cue.stopIds) externalStopIds.push(...cue.stopIds);
    }
    if ([this.catalog.activationDeactivations, this.catalog.animationDeactivations, this.catalog.interruptDeactivations]
      .some(cues => Object.values(cues ?? {}).some(targets => targets.includes(name)))) {
      for (const component of this.catalog.otherComponents) {
        if (component.type === 'NKC_FX_DELAY_EXECUTER'
          && (component.nodePath === name || component.nodePath.startsWith(name + '/'))) {
          externalStopIds.push(component.id);
        }
      }
    }
    const externalRestartPaths = Object.values(this.catalog.restartTargetsOnCue ?? {}).flatMap(cue => cue[name] ?? []);
    for (const timeline of [this.catalog.activationTimeline, this.catalog.animationTimeline]) {
      for (const cues of Object.values(timeline ?? {})) {
        for (const cue of cues) if (cue.effect === name && cue.restartPaths) externalRestartPaths.push(...cue.restartPaths);
      }
    }
    this.active.get(name)?.releaseParticles?.();
    const playback = this.catalog.worldEvents?.includes(name)
      ? this.worldEffect(name, placement, externalStopIds, externalRestartPaths)
      : this.localEffect(name, placement, externalStopIds, externalRestartPaths);
    const cues = this.catalog.worldSpineCues?.[name];
    if (this.createRig && cues?.length) {
      playback.spineCues = [];
      try {
        for (const source of cues) {
          const cue = { source, initialPlacement: placement };
          playback.spineCues.push(cue);
          if (!(source.startTime ?? 0)) this.startSpineCue(cue, placement);
        }
      } catch (error) {
        for (const { rig } of playback.spineCues) rig?.destroy();
        throw error;
      }
    }
    for (const { rig } of this.active.get(name)?.spineCues ?? []) rig?.destroy();
    this.active.set(name, playback);
  }

  private startSpineCue(cue: ActiveSpineCue, placement: Placement) {
    const { source, initialPlacement } = cue;
    const rig = this.createRig!(source.rig, source.behindActor, Boolean(source.outsideBoneMasks));
    try {
      cue.transform = spineCueTransform(source, source.followActor ? placement : initialPlacement);
      rig.place(cue.transform);
      if (source.tint) {
        if (!rig.setTint || ("duration" in source.tint && !(source.tint.duration > 0)))
          throw new Error(`Missing source Spine tint support for ${source.rig}`);
        rig.setTint("color" in source.tint ? source.tint.color : nativeCharacterFxmGradientColor(source.tint.gradient, 0));
      }
      if (source.emissionColor) {
        if (!rig.setEmissionColor || !(source.emissionColor.duration > 0))
          throw new Error(`Missing source Spine emission color support for ${source.rig}`);
        rig.setEmissionColor(nativeCharacterFxmGradientColor(source.emissionColor.gradient, 0));
      }
      if (source.blendFactor) {
        if (!rig.setBlendFactor || !(source.blendFactor.duration > 0)) throw new Error(`Missing source Spine material blend support for ${source.rig}`);
        rig.setBlendFactor(Math.fround(source.blendFactor.constant * nativeCharacterFxmCurve(source.blendFactor.curve, "CurveX", 0)));
      }
      if (source.visibleUntil !== undefined) {
        if (!rig.setVisible || !(source.visibleUntil > 0) || source.visibleUntil > source.duration)
          throw new Error(`Missing source Spine renderer lifetime support for ${source.rig}`);
        rig.setVisible(true);
      }
      rig.play(source.clip, false);
      applySpineCueMask(rig, source, cue.transform);
      if (source.queuedClip) {
        if (!rig.queueAnimation) throw new Error(`Missing Spine cue queue for ${source.rig}`);
        rig.queueAnimation(source.queuedClip);
      }
      cue.rig = rig;
    } catch (error) {
      rig.destroy();
      throw error;
    }
    return rig;
  }

  interrupt(animation: string) {
    this.interruptedAnimation = animation;
    if (this.catalog.bodyOutsideMask?.interruptAnimations.includes(animation)) this.bodyMaskActive = false;
    this.applyBodyEmission(this.catalog.bodyEmission?.interrupts[animation]);
    for (const playback of this.externalParticles.values()) playback.interrupt(animation);
    for (const target of this.catalog.interruptDeactivations?.[animation] ?? []) this.deactivate(target);
    for (const [target, ids] of Object.entries(this.catalog.interruptStops?.[animation] ?? {})) {
      this.stopTargets(target, ids);
    }
    for (const target of this.catalog.interruptParticleStops?.[animation] ?? []) {
      this.active.get(target)?.stopParticles?.();
    }
  }

  private deactivate(name: string) {
    const instance = this.active.get(name);
    instance?.releaseParticles?.();
    for (const { rig } of instance?.spineCues ?? []) rig?.destroy();
    this.active.delete(name);
  }

  private stopTargets(target: string, ids: readonly string[], onlyIfRunning = false) {
    for (const playback of this.externalParticles.values()) playback.stopTargets(target, ids);
    const effect = this.active.get(target);
    if (!effect) return;
    const emitterIds = this.externalSources.map(source => source.cues[target]?.playerId);
    const stopped = effect.stopTargets(ids.filter(id => !emitterIds.includes(id)), onlyIfRunning);
    effect.spineCues = effect.spineCues?.filter(({ source, rig }) => {
      if (!source.playerId || !stopped.includes(source.playerId)) return true;
      rig?.destroy();
      return false;
    });
  }

  private localEffect(name: string, placement: Placement, externalStopIds: readonly string[],
    externalRestartPaths: readonly string[]): ActiveEffect {
    const [sx, sy, sz] = this.catalog.parentScaleByEffect?.[name] ?? this.catalog.parentScale;
    const [rootX, rootY] = placement.rootTransform?.localScale ?? [placement.spriteScale, placement.spriteScale];
    let rootYaw: 0 | 180 = placement.rootTransform?.localEulerAngles[1] === 180 ? 180 : 0;
    const context: CharacterSpineEffectPrefabContext = {
      random: this.random, sourceRootEulerY: rootYaw,
      animatorSyncAdjustTimeScale: 1, maximumParticleDeltaTime: .03,
      externalStopIds, externalRestartPaths, attachedParentScale: [sx * rootX, sy * rootY],
      // SE_ACTIVE makes the named GameObject active before enabling its children.
      activateRoot: true,
    };
    const worldParticles = this.catalog.worldParticleContracts?.[name]?.branch === "spine-event-world-v1";
    const environment = worldParticles ? this.particleEnvironment : undefined;
    if (worldParticles && !environment) throw new Error("World Spine particles require the viewer particle environment");
    const particles = worldParticles || this.catalog.localParticleEvents?.includes(name)
      ? new CharacterSpineWorldParticlePlayback(this.catalog, name, {
        ...context, reseedCache: this.particleReseeds,
        maximumParticleDeltaTime: environment?.maximumParticleDeltaTime ?? context.maximumParticleDeltaTime,
        gravity: environment?.gravity ?? { x: 0, y: Math.fround(-9.81), z: 0 },
      })
      : null;
    const prefab = particles?.prefab ?? new CharacterSpineEffectPrefab(this.catalog, name, context);
    const source = { ...this.catalog, nodes: prefab.source.nodes };
    const trails = CharacterSpineTrail.fromScene(source);
    const binding = this.catalog.boneFollowers?.[name];
    const followers = !binding ? [] : "path" in binding ? [binding] : binding;
    const fit = this.catalog.orthographicFits?.[name];
    const constraints = this.catalog.positionConstraints?.[name] ?? [];
    const axisHolders = this.catalog.axisHolders?.[name] ?? [];
    const heldAxes = new Map<string, { parent: ArrayLike<number>; rotation: CharacterFxmVec4 }>();
    const parentMatrix = ({ position: [x, y, z], spriteScale, rootTransform }: Placement) => rootTransform
      ? Array.from(characterEffectTrs(rootTransform.localPosition, characterEffectEulerQuaternion(rootTransform.localEulerAngles),
        [sx * rootTransform.localScale[0], sy * rootTransform.localScale[1], sz * rootTransform.localScale[2]]))
      : [sx * spriteScale, 0, 0, 0, 0, sy * spriteScale, 0, 0, 0, 0, sz * spriteScale, 0, x, y, z, 1];
    const followBones = (frame: CharacterFxmFrame, parent: readonly number[], placement: Placement, boneGetter?: BoneGetter,
      drawNodes: CharacterFxmFrame['nodes'] = frame.nodes): CharacterFxmFrame => {
      if (!followers.length) return drawNodes === frame.nodes ? frame : { ...frame, nodes: drawNodes };
      const nodes = { ...drawNodes };
      const [x, y] = placement.position;
      for (const follower of followers) {
        const node = frame.nodes[follower.path], root = frame.nodes[name];
        // Direct children of the identity effect root share the skeleton's XY scale.
        if (!node || node.parentPath !== name || sx !== sy || root.localPosition.some(value => value !== 0)
          || root.localScale.some(value => value !== 1) || root.localRotation.some((value, index) => value !== (index === 3 ? 1 : 0)))
          throw new Error(`Unsupported Spine bone follower: ${follower.path}`);
        const bone = boneGetter?.(follower.bone);
        if (!bone || (follower.followRotation !== false && !bone.worldEulerAngles)) {
          hideBranch(nodes, node.path);
          continue;
        }
        const follow: CharacterFxmVec3 = [(bone.position[0] - x) / parent[0], (bone.position[1] - y) / parent[5], node.localPosition[2]];
        nodes[node.path] = { ...node, localPosition: follow,
          localRotation: follower.followRotation === false ? node.localRotation : characterEffectEulerQuaternion(bone.worldEulerAngles!),
          localScale: follower.followSkeletonFlip ? [1, bone.skeletonFlip ?? 1, 1] : node.localScale };
      }
      return { ...frame, nodes };
    };
    if (particles) particles.startOnAwake(particles.enable(0));
    else prefab.enable(0);
    return {
      time: 0,
      ...(particles ? { stopParticles: () => particles.stopEmitting(),
        releaseParticles: () => particles.releaseReseedGroups() } : {}),
      stopTargets: (ids, onlyIfRunning) => prefab.stopTargets(ids, onlyIfRunning),
      restartTargets: (paths, onlyIfStopped) => { prefab.restartTargets(paths, onlyIfStopped); },
      update: (delta, placement, boneGetter, viewProjection) => {
        const yaw = placement.rootTransform?.localEulerAngles[1] === 180 ? 180 : 0;
        if (yaw !== rootYaw) {
          rootYaw = yaw;
          prefab.setSourceRootEulerY(yaw);
        }
        trails?.advance(delta);
        if (!particles) prefab.advance(delta);
        else if (worldParticles && (constraints.length || followers.length)) {
          const rootParents = { [prefab.source.rootPath]: parentMatrix(placement) };
          prefab.advance(delta);
          // Distance emitters must sample the same animated anchors used for drawing.
          const followed = followBones(prefab.snapshot(), rootParents[prefab.source.rootPath], placement, boneGetter);
          const pose = applyPositionConstraints(followed, constraints, rootParents, placement, boneGetter,
            viewProjection, this.particleEnvironment?.viewerWorldToCamera);
          particles.advanceFrame(pose, delta, 1, 1, rootParents);
        } else particles.advance(delta, { [prefab.source.rootPath]: parentMatrix(placement) });
        if (!axisHolders.length || !delta) return;
        const frame = prefab.snapshot();
        const parent = parentMatrix(placement);
        const world = characterEffectWorldMatrix(frame, { [prefab.source.rootPath]: parent });
        const rootRotation = characterEffectEulerQuaternion(placement.rootTransform?.localEulerAngles ?? [0, 0, 0]);
        for (const { path, angles } of axisHolders) {
          const node = frame.nodes[path];
          if (!node.activeInHierarchy) continue;
          const previous = heldAxes.get(path);
          const basis = node.parentPath ? world(node.parentPath) : parent;
          if (previous && Array.from(basis).every((value, i) => value === previous.parent[i])) continue;
          const parents: CharacterFxmVec4[] = [];
          for (let p = node.parentPath; p !== null; p = frame.nodes[p].parentPath) {
            parents.push(heldAxes.get(p)?.rotation ?? frame.nodes[p].localRotation);
          }
          parents.push(rootRotation);
          const [x, y, z, w] = characterEffectWorldQuaternion(parents);
          // HoldAxis writes world Euler angles. Its unlocked values come from
          // local quaternion components, as in the client's HoldAxis method.
          const local = previous?.rotation ?? node.localRotation;
          const fixed = characterEffectEulerQuaternion(angles.map((value, i) => value ?? local[i]));
          const rotation = characterEffectStoredQuaternion(characterEffectWorldQuaternion([fixed, [-x, -y, -z, w]]));
          heldAxes.set(path, { parent: basis, rotation });
        }
      },
      draw: (time, placement, boneGetter, viewProjection, rigBone) => {
        const { position: [x, y], rootTransform } = placement;
        const parent = parentMatrix(placement);
        const frame = prefab.snapshot();
        const nodes = { ...frame.nodes };
        for (const [path, { rotation }] of heldAxes) nodes[path] = { ...nodes[path], localRotation: rotation };
        if (fit?.nested && !viewProjection) {
          nodes[fit.path] = { ...nodes[fit.path], activeInHierarchy: false };
        } else if (fit) {
          const node = nodes[fit.path], root = nodes[name];
          const wrongDirectRoot = !fit.nested && (node?.parentPath !== name || rootTransform
            || !root || root.localPosition.some(value => value !== 0) || root.localScale.some(value => value !== 1)
            || root.localRotation.some((value, index) => value !== (index === 3 ? 1 : 0)));
          if (!viewProjection || !node || !node.parentPath || wrongDirectRoot
            || !(fit.referenceSize > 0) || viewProjection[1] !== 0 || viewProjection[4] !== 0
            || !viewProjection[0] || !viewProjection[5]) throw new Error(`Unsupported orthographic effect fit: ${fit.path}`);
          const centerX = -viewProjection[12] / viewProjection[0];
          const centerY = -viewProjection[13] / viewProjection[5];
          const ratio = Math.abs(1 / viewProjection[5]) / fit.referenceSize;
          // NKC_FX_ORTHO_RATIO_FITTER.AdjustScaleByAspect scales width by the
          // viewport aspect divided by its reference aspect. Height only follows size.
          const widthFactor = fit.referenceResolution
            ? Math.abs(viewProjection[5] / viewProjection[0]) * fit.referenceResolution[1] / fit.referenceResolution[0]
            : 1;
          if (!(widthFactor > 0) || !Number.isFinite(widthFactor))
            throw new Error(`Invalid orthographic effect aspect: ${fit.path}`);
          let localPosition: CharacterFxmVec3 = [(centerX - x) / parent[0], (centerY - y) / parent[5], node.localPosition[2]];
          if (fit.nested) {
            // Unity sets the fitted world XY and preserves Z, while applying the authored scale locally.
            const world = characterEffectWorldMatrix({ ...frame, nodes }, { [name]: parent });
            const nestedPosition = inverseTransformPoint(world(node.parentPath), [centerX, centerY, world(fit.path)[14]]);
            if (!nestedPosition) throw new Error(`Singular orthographic effect parent: ${fit.path}`);
            localPosition = nestedPosition;
          }
          nodes[fit.path] = { ...node, localPosition,
            localScale: [fit.referenceScale[0] * ratio * widthFactor, fit.referenceScale[1] * ratio, fit.referenceScale[2]] };
        }
        const rootParents = { [prefab.source.rootPath]: parent };
        const pose = applyPositionConstraints(followBones(frame, parent, placement, boneGetter, nodes), constraints, rootParents, placement, boneGetter,
          viewProjection, this.particleEnvironment?.viewerWorldToCamera);
        // The latest bone pose is available here, after Spine updates. Behind
        // and front passes share the same trail sample for this effect frame.
        const output = characterEffectSpriteFrame(source, pose, time, rootParents, rigBone, undefined, trails, false,
          this.spriteMasks(placement));
        if (particles) {
          const camera = environment?.viewerWorldToCamera
            ?? (particles.usesCameraStretchedBillboards ? this.particleEnvironment?.viewerWorldToCamera : undefined);
          const viewWidth = camera && viewProjection ? 2 / Math.abs(viewProjection[0]) : undefined;
          const drawCount = output.draws.length;
          appendCharacterSpineParticleDraws(this.catalog, particles, prefab.source.nodes, output, pose, rootParents, camera, viewWidth);
          if (camera && output.draws.length > drawCount) output.sortWorldToCamera = camera;
        }
        return output;
      },
    };
  }

  private worldEffect(name: string, placement: Placement, externalStopIds: readonly string[],
    externalRestartPaths: readonly string[]): ActiveEffect {
    const source = selectCharacterSpineEffectPrefab(this.catalog, name, true, false, externalStopIds, true, false, false, externalRestartPaths);
    const detachWindow = this.catalog.worldDetachWindows?.[name];
    if (detachWindow && (!detachWindow.every(Number.isFinite) || detachWindow[0] < 0 || detachWindow[1] <= detachWindow[0]))
      throw new Error(`Invalid world Spine detach window: ${name}`);
    const constraints = this.catalog.positionConstraints?.[name] ?? [];
    const spawnConstraints = constraints.filter(constraint => constraint.updateBeforeWorldSpawn);
    const parentScale = this.catalog.parentScaleByEffect?.[name] ?? this.catalog.parentScale;
    const scale = (spriteScale: number) => parentScale.map(axis => axis * spriteScale) as CharacterFxmVec3;
    const parentPose = ({ position, spriteScale, rootTransform }: Placement) => ({
      position,
      rotation: characterEffectEulerQuaternion(rootTransform?.localEulerAngles ?? [0, 0, 0]),
      scale: rootTransform ? parentScale.map((axis, index) => axis * rootTransform.localScale[index]) as CharacterFxmVec3
        : scale(spriteScale),
    });
    const delays = source.effectDelays ?? [];
    const callbacks = new Set([...source.players, ...source.distanceSorters, ...delays].map(component => component.id));
    const callbackOrder = source.nodes.flatMap(node => node.componentIds.filter(id => callbacks.has(id)));
    const nodes = source.nodes.map(node => node.path === name ? { ...node, parentPath: actorPath, activeSelf: true } : node);
    const binding = this.catalog.boneFollowers?.[name];
    if (binding && !("path" in binding)) throw new Error(`Unsupported multiple world Spine bone followers: ${name}`);
    const follower: SpineBoneFollower | undefined = binding;
    const followerNode = follower && nodes.find(node => node.path === follower.path);
    const root = nodes[0];
    if (follower && (follower.followSkeletonFlip || !followerNode || followerNode.parentPath !== name || root.path !== name
      || parentScale[0] !== parentScale[1] || root.localPosition.some(value => value !== 0)
      || root.localScale.some(value => value !== 1) || root.localRotation.some((value, i) => value !== (i === 3 ? 1 : 0))))
      throw new Error(`Unsupported world Spine bone follower: ${follower.path}`);
    function follow(actor: Placement, boneGetter?: BoneGetter) {
      if (!follower || !followerNode) return null;
      const bone = boneGetter?.(follower.bone);
      if (!bone || (follower.followRotation !== false && !bone.worldEulerAngles)) return null;
      const [sx, sy] = scale(actor.spriteScale);
      return {
        position: [(bone.position[0] - actor.position[0]) / sx, (bone.position[1] - actor.position[1]) / sy, followerNode.localPosition[2]] as CharacterFxmVec3,
        rotation: follower.followRotation === false ? followerNode.localRotation : characterEffectEulerQuaternion(bone.worldEulerAngles!),
      };
    }
    const initialPose = parentPose(placement);
    const worldParticles = this.catalog.worldParticleContracts?.[name]?.branch === "spine-event-world-v1";
    const environment = worldParticles ? this.particleEnvironment : undefined;
    if (worldParticles && !environment) throw new Error("World Spine particles require the viewer particle environment");
    const particles = worldParticles || this.catalog.localParticleEvents?.includes(name)
      ? new CharacterSpineParticleSimulation(this.catalog, name, {
        random: this.random, reseedCache: this.particleReseeds, sourceRootEulerY: 0, animatorSyncAdjustTimeScale: 1,
        maximumParticleDeltaTime: environment?.maximumParticleDeltaTime ?? .03,
        gravity: environment?.gravity ?? { x: 0, y: Math.fround(-9.81), z: 0 },
      })
      : null;
    const lifecycle = new CharacterSpineEffectLifecycle({
      ...source, nodes: [{ path: actorPath, parentPath: null, activeSelf: true,
        localPosition: initialPose.position, localRotation: initialPose.rotation, localScale: initialPose.scale }, ...nodes],
      callbackOrder, delays,
    }, {
      worldParentPath: null, maximumParticleDeltaTime: .03, animatorSyncAdjustTimeScale: 1,
      randomSamples: characterEffectRandomSamples(this.random), eventRandomValue: () => this.random.value(),
      particleBurstRange: (minimum, maximum) => this.random.rangeInt(minimum, maximum),
      externalRestartPaths,
      externalDelayRestarts: Object.fromEntries((this.catalog.externalDelayRestarts?.[name] ?? []).map(route => [route.targetPath,
        () => this.active.get(route.targetEffect)?.restartTargets([route.targetPath])])),
      ...particles?.fxmContext,
    });
    const startup = source.restartEvents ?? [];
    const startupTargets = startup.map(event => {
      const hasTarget = source.players.some(value => value.nodePath === event.targetPath)
        || delays.some(value => value.nodePath === event.targetPath);
      if (event.nodePath !== name || event.operation !== undefined || !hasTarget)
        throw new Error(`Unsupported world Spine startup event: ${event.nodePath}`);
      return event.targetPath;
    });
    let started = startupTargets.length === 0;
    lifecycle.activate();
    lifecycle.delayedCalls();
    let frame: CharacterFxmFrame = lifecycle.snapshot();
    particles?.startOnAwake(frame);
    let detached: Placement | undefined;
    const playback: ActiveEffect = {
      time: 0,
      ...(particles ? { stopParticles: () => particles.stopEmitting(),
        releaseParticles: () => particles.releaseReseedGroups() } : {}),
      stopTargets: (ids, onlyIfRunning) => {
        const stopped = lifecycle.stopTargets(ids, onlyIfRunning);
        frame = lifecycle.snapshot();
        return stopped;
      },
      restartTargets: (paths, onlyIfStopped) => {
        for (const path of paths) lifecycle.restartTarget(path, onlyIfStopped);
        frame = lifecycle.snapshot();
      },
      update: (delta, actor, boneGetter, viewProjection) => {
        if (detachWindow && playback.time >= detachWindow[0] && playback.time < detachWindow[1]) {
          detached ??= { ...actor, position: [...actor.position] };
        } else {
          detached = undefined;
        }
        const parentPlacement = detached ?? actor;
        lifecycle.fxm.setNodePose(actorPath, parentPose(parentPlacement));
        const pose = follow(parentPlacement, boneGetter);
        if (follower && pose) lifecycle.fxm.setNodePose(follower.path, pose);
        if (spawnConstraints.length) {
          const resolved = applyPositionConstraints(lifecycle.snapshot(), spawnConstraints, {}, parentPlacement, boneGetter,
            viewProjection, this.particleEnvironment?.viewerWorldToCamera);
          for (const { path } of spawnConstraints) {
            const node = resolved.nodes[path];
            if (!node.activeInHierarchy) continue;
            lifecycle.fxm.setNodePose(path, { position: node.localPosition, rotation: node.localRotation, scale: node.localScale });
          }
        }
        lifecycle.setFrameClock(delta, 1);
        lifecycle.update(() => {
          if (started || this.random.value() >= 1) return;
          started = true;
          for (const path of startupTargets) lifecycle.restartTarget(path);
        });
        lifecycle.delayedCalls();
        lifecycle.lateUpdate();
        lifecycle.delayedCalls();
        frame = lifecycle.snapshot();
        particles?.advanceFrame(frame, delta);
      },
      draw: (time, actor, boneGetter, viewProjection) => {
        // Detached players have their own root in the FXM snapshot. Moving the
        // actor parent here only changes the parts which are still attached.
        const parentPlacement = detached ?? actor;
        const { position, rotation, scale } = parentPose(parentPlacement);
        const parent = { ...frame.nodes[actorPath], localPosition: position, localRotation: rotation, localScale: scale };
        const nodes = { ...frame.nodes };
        nodes[actorPath] = parent;
        const pose = follow(parentPlacement, boneGetter);
        if (follower && pose) {
          nodes[follower.path] = { ...frame.nodes[follower.path], localPosition: pose.position, localRotation: pose.rotation };
        }
        const resolved = applyPositionConstraints({ ...frame, nodes }, constraints, {}, parentPlacement, boneGetter,
          viewProjection, this.particleEnvironment?.viewerWorldToCamera);
        const output = characterEffectSpriteFrame({ ...this.catalog, nodes: source.nodes }, resolved, time,
          undefined, undefined, undefined, undefined, false, this.spriteMasks(actor));
        if (particles) {
          const camera = environment?.viewerWorldToCamera
            ?? (particles.usesCameraStretchedBillboards ? this.particleEnvironment?.viewerWorldToCamera : undefined);
          const viewWidth = camera && viewProjection ? 2 / Math.abs(viewProjection[0]) : undefined;
          const drawCount = output.draws.length;
          appendCharacterSpineParticleDraws(this.catalog, particles, source.nodes, output, resolved, {}, camera, viewWidth);
          if (camera && output.draws.length > drawCount) output.sortWorldToCamera = camera;
        }
        return output;
      },
    };
    return playback;
  }

  advance(delta: number, placement: Placement, boneGetter?: BoneGetter, viewProjection?: ArrayLike<number>) {
    const end = this.elapsed + delta;
    if (!this.pendingActivations.length || this.pendingActivations[0].time > end) {
      this.advanceActive(delta, placement, boneGetter, viewProjection);
      this.elapsed = end;
      return;
    }
    while (this.pendingActivations.length && this.pendingActivations[0].time <= end) {
      const cue = this.pendingActivations.shift()!;
      this.advanceActive(cue.time - this.elapsed, placement, boneGetter, viewProjection);
      this.elapsed = cue.time;
      this.applyActivation(cue, placement);
    }
    this.advanceActive(end - this.elapsed, placement, boneGetter, viewProjection);
    this.elapsed = end;
  }

  private advanceActive(delta: number, placement: Placement, boneGetter?: BoneGetter, viewProjection?: ArrayLike<number>) {
    for (const [name, instance] of this.active) {
      instance.time += delta;
      const lifetime = this.catalog.events[name];
      instance.spineCues = instance.spineCues?.filter(cue => {
        const { source } = cue;
        if (instance.time >= source.duration || (lifetime !== null && instance.time >= lifetime)) {
          cue.rig?.destroy();
          return false;
        }
        const startTime = source.startTime ?? 0;
        if (instance.time < startTime) return true;
        const rig = cue.rig;
        if (rig && source.followActor) {
          cue.transform = spineCueTransform(source, placement);
          rig.place(cue.transform);
        }
        const activeRig = rig ?? this.startSpineCue(cue, placement);
        const age = instance.time - startTime;
        if (source.tint && "gradient" in source.tint)
          activeRig.setTint?.(nativeCharacterFxmGradientColor(source.tint.gradient, Math.min(1, age / source.tint.duration)));
        if (source.emissionColor)
          activeRig.setEmissionColor!(nativeCharacterFxmGradientColor(source.emissionColor.gradient,
            Math.min(1, age / source.emissionColor.duration)));
        if (source.blendFactor) activeRig.setBlendFactor?.(Math.fround(source.blendFactor.constant
          * nativeCharacterFxmCurve(source.blendFactor.curve, "CurveX", Math.min(1, age / source.blendFactor.duration))));
        if (source.visibleUntil !== undefined) activeRig.setVisible?.(age < source.visibleUntil);
        activeRig.advance(Math.min(delta, age) * source.timeScale);
        if (source.outsideBoneMasks) applySpineCueMask(activeRig, source, cue.transform!);
        return true;
      });
      if (lifetime !== null && instance.time >= lifetime) this.deactivate(name);
      else instance.update(delta, placement, boneGetter, viewProjection);
    }
    for (const playback of this.externalParticles.values()) playback.advance(delta, placement, boneGetter);
  }

  frame(time: number, x: number, y: number, z: number, spriteScale: number, boneGetter?: BoneGetter,
    viewProjection?: ArrayLike<number>, layer?: EffectLayer): CharacterEffectFrame {
    return this.frameAt(time, { position: [x, y, z], spriteScale }, boneGetter, viewProjection, layer);
  }

  frameAt(time: number, placement: Placement, boneGetter?: BoneGetter,
    viewProjection?: ArrayLike<number>, layer?: EffectLayer): CharacterEffectFrame {
    const draws: CharacterEffectFrame["draws"] = [];
    let sortWorldToCamera: number[] | undefined;
    for (const [name, effect] of this.active) {
      const fit = this.catalog.orthographicFits?.[name];
      const background = fit?.path;
      const behindPaths = this.catalog.behindActorPaths?.[name];
      if (!background && !behindPaths?.length && layer === "behind") continue;
      const frame = effect.draw(time, placement, boneGetter, viewProjection,
        (rig, bone) => effect.spineCues?.find(cue => cue.source.rig === rig && cue.rig)?.rig?.bonePose?.(bone));
      sortWorldToCamera ??= frame.sortWorldToCamera;
      for (const draw of frame.draws) {
        const behindActor = (background && (draw.path === background || draw.path.startsWith(`${background}/`))
          && !fit?.frontPaths?.some(path => draw.path === path || draw.path.startsWith(`${path}/`)))
          || behindPaths?.some(path => draw.path === path || draw.path.startsWith(`${path}/`));
        if (!layer || (layer === "behind") === Boolean(behindActor)) draws.push(draw);
      }
    }
    const frame: CharacterEffectFrame = { time, draws, ...(sortWorldToCamera ? { sortWorldToCamera } : {}) };
    if (layer !== "behind") {
      for (const playback of this.externalParticles.values()) playback.appendDraws(frame, placement, viewProjection, boneGetter);
    }
    return frame;
  }

  clear() {
    this.bodyMaskActive = false;
    this.activeActorMasks.clear();
    this.bodyEmissionPlayer = undefined;
    for (const name of this.active.keys()) this.deactivate(name);
    this.externalParticles.clear();
    this.visualTags.clear();
    this.pendingActivations.length = 0;
    this.interruptedAnimation = undefined;
    this.elapsed = 0;
  }
}
