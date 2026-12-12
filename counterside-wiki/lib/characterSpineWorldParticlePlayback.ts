import { CharacterSpineEffectPrefab, type CharacterSpineEffectPrefabCatalog, type CharacterSpineEffectPrefabContext } from './characterSpineEffectPrefab';
import { CharacterSpineParticleController, type CharacterParticleSystemControl, type CharacterParticleControllerSource } from './characterSpineParticleController';
import { isLocalTiltedSpriteSequence, isWorldPlanarEdgeRadiusPingPongView, isLoopingWorldTumblingHalfAtlas, isLocalTumblingHalfAtlas, isLocalWorldTrailStretch, isWorldLoopingConeLocalBillboard, CharacterSpineWorldParticles, isLocalCircleViewRotationAtlas, isWorldEllipseLocalAtlas, isWorldBoxLocalScalarAtlas, isWorldViewRepeatedAtlas, hasExternalWorldMaskedRectangle, hasLoopingCircleDistanceBursts, hasWorldLifetimeRotationCurves, hasWorldConstantMediumNoiseBurst, isWorldLocalCurveGridBillboard, hasWorldEdgeMeshRotation, hasWorldEdgeBirthParent, hasWorldRectangleBirthParent, hasWorldCircleMeshRotation, isWorldLocalStreamBillboard, isWorldGridCustomStreamBillboard,
  hasWorldEllipticConeYOrbit, isWorldEdgeGridLengthStretch, isWorldForceSpriteViewMesh, isWorldMediumNoiseBillboard, isWorldShapeOnlyMediumCircleBillboard, isWorldCircleLengthStretch, isWorldCircleHeadPivotStretch, hasWorldEdgeNullForceBursts, hasWorldLoopingNoiseSprite, isWorldLoopingCircleViewStretch, isWorldCircleProjectileTrail, isWorldCircleTwoCurveHalfAtlas, isWorldEdgeRadiusLoopBillboard, isWorldControlledCircleView, isWorldCircleOrbitViewStretch, isWorldDualCustomBillboard, hasWorldConeRandomDirection, isWorldPlanarEdgeBurstLoopBillboard, hasLocalInwardCircleKillStretch, isLocalCombinedStretch, isLocalPlanarNoiseStretch, isLocalPlanarFreeformLengthStretch, isWorldHemisphereParticleTrail, isWorldHemisphereBurstBillboard, isWorldLoopingRadialCircleView, isWorldPlanarRampBurstBillboard, isWorldFlatCircleParticleTrail, isWorldEdgeRangeParticleTrail, hasWorldCircleParticleRibbon,
  hasUnboundedWorldRangeBursts, hasWorldExternalLoopingBoxBillboard, hasWorldExternalLoopingCircleVelocityMesh, isWorldParticleRotationMesh, isWorldBoxBurstView, isWorldLocalAtlasBillboard, isLocalViewEdgeMesh, hasCylinderForceConeVolume, hasWorldShapeOnlySphereDistance, isWorldCircleBurstAxes, isLocalWorldGridBillboard, isWorldCircleFixedLengthPlanarStretch,
  isWorldAxisDistanceCircleLengthStretch, isWorldShapeOnlyConeVelocityMesh, hasWorldShapeOnlyCircleVelocityMesh, isWorldFixedLengthScalarStretch, isWorldDistanceCircleLengthStretch, hasTumblingViewAtlas, isWorldRectangleViewStreamAtlas, isWorldRadialRectangleBurstBillboard, isLocalCircleTrailBillboard, isLocalCircleRotationBurst, hasWorldAwakePathBurst,
  isLocalPlanarCircleJitterBillboard, isWorldCircleViewShortCycleAtlas, type CharacterWorldParticleSource, type CharacterWorldParticleRenderer,
  type CharacterWorldParticleShapeMask, type CharacterWorldParticleSprite, type CharacterWorldParticleMode,
  type CharacterWorldParticle } from './characterSpineWorldParticles';
import { isLocalRectangleLoopBillboard, isLocalCircleWorldBurstAtlas, isLocalCircleDissolveView, isWorldLocalCurveFixedGridBillboard, isWorldLocalAxisCircleVelocityStretch, isLocalConeWorldBillboard, isWorldConeDistanceNoiseBillboard, isWorldOriginDistanceStreamMesh, isWorldPrewarmedCircleDistanceBillboard, isWorldViewCircleSpriteSequence, isWorldMediumNoiseStretch, isWorldEmptyCollisionLoopView, hasWorldEmptyCollisionStationaryCircle, isLocalInwardCircleDebris, isLocalAwakeMinSpeedCircleKill, hasWorldParticleKillCollision } from './characterSpineWorldParticles';
import { hasWorldCirclePaperDistance, hasLocalLoopingConeParticles, hasLocalOriginDissolveMesh, hasLocalCirclePaperMeshAtlas, isWorldLoopingRampStream, isWorldShapeOnlyDistanceSprite, isWorldShapeOnlyDistanceNoiseMesh, isWorldCircleLocalRoll, isWorldCircleMeshAtlas } from './characterSpineWorldParticles';
import { isLocalControlledRectangleAxisSize, isWorldCircleLocalOrbitalBillboard, isWorldCircleRadialBurstBillboard, isWorldPointCircleHitBurst, isWorldLifetimeAtlasBillboard, isWorldLoopingCircleSpriteDebris, isLocalRectangleAxisSizeBillboard, isWorldEdgeRepeatedCurveOrbitStretch } from './characterSpineWorldParticles';
import { characterEffectWorldMatrix, characterEffectRigBoneFrame, type CharacterEffectRigBoneGetter } from './characterSpineEffectPose';
import { sampleCharacterFxmAnimatorCurve, type CharacterFxmEvaluator, type CharacterFxmFrame, type CharacterFxmVec3, type CharacterFxmVec4 } from './characterSpineEffectFxm';
import { inverseTransformPoint } from './characterSpineEffectMesh';
import { emitCharacterParticlesOverDistance, type CharacterParticleDistanceState } from './characterSpineParticleMath';
import type { CharacterEffectMeshAssets, EffectGeometry } from './characterSpineEffectMesh';
import { CharacterSpineStaticParticlePhysics, CharacterSpineWorldParticleCircleCollision,
  type CharacterStaticParticlePhysicsSource, type CharacterSpineWorldParticleCollision } from './characterSpineStaticParticlePhysics';
import { CharacterSpineWorldParticleBoxCollision } from './characterSpineStaticParticlePhysics';
import { CharacterSpineSphereDragField, type CharacterSphereDragSource } from './characterSpineSphereDragField';
import { isWorldAlphaMaskedRectangleView, isWorldGrayscaleRectangleStream, isWorldSphereDragStretch, isWorldViewPaperMesh, isWorldBoxDragBillboard } from './characterSpineWorldParticles';
import type { CharacterCylinderForceBinding } from './characterSpineCylinderForceField';
import type { CharacterParticleShapeMesh } from './characterSpineMeshEmission';
import { isLocalMeshEdgePingPongView } from './characterSpineWorldParticles';
import { hasWorldMaskedRectangleAwake, isWorldMaskedRectangleLocalMesh, isWorldRotatedSphereDistanceAtlas, isWorldOriginDistanceAxisSprite } from './characterSpineWorldParticles';
import { worldBirthEmission, hasEmptyBirthForceList, CharacterSpineWorldBirthEmitter } from './characterSpineWorldBirthSubEmitter';

type Vector = { x: number; y: number; z: number };

type ParticleAnimator = NonNullable<NonNullable<CharacterSpineEffectPrefabCatalog['worldParticleContracts']>[string]['particleAnimator']>;
type ParticleAnimatorTrack = ParticleAnimator['tracks'][number];

// The masked Rectangle fireburst keeps its original world velocity and split-size mesh.
function isWorldMaskedRectangleVelocityMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, VelocityModule: velocity, ForceModule: force, UVModule: uv, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  return hasWorldMaskedRectangleAwake(source) && initial.size3D && !initial.rotation3D
    && velocity.enabled && velocity.inWorldSpace && force.enabled && !force.inWorldSpace && !force.randomizePerFrame
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar === 0
    && emission.rateOverDistance.minMaxState === 0 && emission.rateOverDistance.scalar === 0
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 3 && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0
    && uv.enabled && uv.mode === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 1 && uv.rowMode === 0 && uv.rowIndex === 3 && uv.cycles === 1
    && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 4 && !renderer.m_AllowRoll
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

const particleAnimatorProperties: Record<ParticleAnimatorTrack['property'], (source: CharacterWorldParticleSource, value: number) => void> = {
  'EmissionModule.rateOverTime.scalar': (s, value) => Object.assign(s.EmissionModule.rateOverTime, { scalar: value }),
  'NoiseModule.sizeAmount.scalar': (s, value) => Object.assign(s.NoiseModule.sizeAmount, { scalar: value }),
  'InitialModule.startSpeed.scalar': (s, value) => Object.assign(s.InitialModule.startSpeed, { scalar: value }),
  'InitialModule.startLifetime.scalar': (s, value) => Object.assign(s.InitialModule.startLifetime, { scalar: value }),
  'InitialModule.startLifetime.minScalar': (s, value) => Object.assign(s.InitialModule.startLifetime, { minScalar: value }),
  'VelocityModule.speedModifier.minScalar': (s, value) => Object.assign(s.VelocityModule.speedModifier, { minScalar: value }),
  'ShapeModule.radius.value': (s, value) => Object.assign(s.ShapeModule.radius, { value }),
};

function animatedParticleSource(source: CharacterWorldParticleSource): CharacterWorldParticleSource {
  return {
    ...source,
    EmissionModule: { ...source.EmissionModule, rateOverTime: { ...source.EmissionModule.rateOverTime } },
    NoiseModule: { ...source.NoiseModule, sizeAmount: { ...source.NoiseModule.sizeAmount } },
    InitialModule: { ...source.InitialModule, startSpeed: { ...source.InitialModule.startSpeed },
      startLifetime: { ...source.InitialModule.startLifetime } },
    VelocityModule: { ...source.VelocityModule, speedModifier: { ...source.VelocityModule.speedModifier } },
    ShapeModule: { ...source.ShapeModule, radius: { ...source.ShapeModule.radius } },
  };
}
type ParticleContext = Omit<CharacterSpineEffectPrefabContext, 'particleControllers' | 'particleStopTargets' | 'syncParticleSpeed'>
  & { gravity: Vector; initialGameTimeScale?: number; externalEmission?: true; distanceEmission?: true;
    reseedCache?: Map<string, number>; staticWorldEmission?: true };
type ParticleCatalog = CharacterSpineEffectPrefabCatalog & Partial<Pick<CharacterEffectMeshAssets, 'geometries'>>;
type LocalDistanceEmitter = CharacterParticleDistanceState & {
  readonly source: NonNullable<ParticleCatalog['localDistanceEmitters']>[string][number];
  time?: number;
};
type BirthSubEmitter = {
  readonly parentPath: string;
  readonly targetPath: string;
  readonly rate: number;
  readonly tracks: WeakMap<CharacterWorldParticle, { point: readonly [number, number, number]; remainder: number }>;
};
const identityRotation = [0, 0, 0, 1] as const;

function isLocalAwakeStreamMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.ShapeModule.enabled
    && source.playOnAwake === true && source.InitialModule.startSpeed.minMaxState === 0 && source.InitialModule.startSpeed.scalar === 0
    && source.InitialModule.rotation3D && source.RotationModule.enabled && source.RotationModule.separateAxes && !source.UVModule.enabled
    && source.CustomDataModule.mode0 === 1 && [3, 4].includes(source.CustomDataModule.vectorComponentCount0)
    && source.CustomDataModule.mode1 === 0 && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
    && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

function isWorldLocalForceCircleBurst(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const force = source.ForceModule;
  const { rateOverTime, rateOverDistance, m_Bursts } = source.EmissionModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 0
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.NoiseModule.enabled
    && force.enabled && !force.inWorldSpace && !force.randomizePerFrame
    && [force.x, force.z].every(axis => axis.minMaxState === 1 && axis.maxCurve.m_Curve.length > 0
      && axis.maxCurve.m_Curve.every(key => key.value === 0 && key.inSlope === 0 && key.outSlope === 0))
    && force.y.minMaxState === 1
    && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace && source.ClampVelocityModule.enabled
    && rateOverTime.minMaxState === 0 && rateOverTime.scalar === 0
    && rateOverDistance.minMaxState === 0 && rateOverDistance.scalar === 0
    && m_Bursts.length === 1 && m_Bursts[0].time === 0 && m_Bursts[0].cycleCount === 1
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isWorldLocalScalarCircleRoll(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv=source.UVModule, rotation=source.RotationModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isWorldShapeDistanceCircle(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const shape = source.ShapeModule;
  const emission = source.EmissionModule;
  const uv = source.UVModule;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && source.playOnAwake === true
    && !source.looping && !source.prewarm && shape.enabled && shape.type === 10
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !shape.alignToDirection && (['x', 'y', 'z'] as const).every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar === 0
    && emission.rateOverDistance.minMaxState === 0 && emission.rateOverDistance.scalar > 0
    && Number.isFinite(emission.rateOverDistance.scalar) && emission.m_Bursts.length === 1
    && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0
    && uv.startFrame.minMaxState === 0 && [0, .75].includes(uv.startFrame.scalar)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

// A controlled World circle can emit once and then along its animated Local transform.
function isControlledShapeDistanceCircle(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar === 0
    && emission.rateOverDistance.minMaxState === 0 && Number.isFinite(emission.rateOverDistance.scalar)
    && emission.rateOverDistance.scalar > 0 && emission.m_Bursts.length === 1
    && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isViewBillboard(renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0;
}

function isWorldDistanceConeViewAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 4 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.VelocityModule.enabled
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar === 0
    && emission.rateOverDistance.minMaxState === 0 && emission.rateOverDistance.scalar > 0
    && !emission.m_Bursts.length && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 3
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === Math.fround(1 / 6)
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar === 0 && uv.frameOverTime.scalar === .5
    && isViewBillboard(renderer) && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isLoopingDistanceBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const alignment = renderer.m_RenderAlignment;
  return isLoopingWorldTumblingHalfAtlas(source, renderer) || hasLoopingCircleDistanceBursts(source) && renderer.m_RenderMode === 0
    && ((alignment === 1 && !renderer.m_AllowRoll) || (alignment === 0 && renderer.m_AllowRoll)
      || (alignment === 0 && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
        && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
        && source.ShapeModule.m_Rotation.x === 0 && source.ShapeModule.m_Rotation.y === 0
        && source.ShapeModule.m_Rotation.z === 90 && source.UVModule.enabled && source.UVModule.mode === 0
        && source.UVModule.tilesX === 2 && source.UVModule.tilesY === 2 && source.UVModule.frameOverTime.scalar === 0
        && source.UVModule.startFrame.minMaxState === 0 && [0, .75].includes(source.UVModule.startFrame.scalar)
        && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'))
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10;
}

function isWorldDebrisBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return source.moveWithTransform === 1 && source.scalingMode === 0 && [10, 18].includes(source.ShapeModule.type)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.NoiseModule.enabled
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 1 && source.UVModule.tilesY === 2;
}

function particleTransform(world: Float32Array, localScale: CharacterFxmVec3, source: CharacterWorldParticleSource) {
  if (source.scalingMode !== 1 || (source.moveWithTransform !== 0 && !hasWorldEdgeBirthParent(source))) return world;
  // Local scaling retains the world translation and rotation, using the emitter's own scale.
  const result = world.slice();
  for (const [axis, scale] of localScale.entries()) {
    const offset = axis * 4;
    const hierarchyScale = Math.hypot(world[offset], world[offset + 1], world[offset + 2]);
    if (!hierarchyScale) continue;
    for (let index = offset; index < offset + 3; index++) result[index] = world[index] * Math.abs(scale) / hierarchyScale;
  }
  return result;
}

/** Owns the current simulation for one source ParticleSystem. */
class WorldParticleControl implements CharacterParticleSystemControl {
  kernel: CharacterSpineWorldParticles | null = null;
  awakeActive = false;
  playOnAwake: boolean;
  private autoRandomSeed: boolean;
  readonly worldBirthChildren: WorldParticleControl[] = [];
  randomSeed: number;
  seedAfterStop?: number;
  constructor(readonly sourceId: string, readonly source: CharacterWorldParticleSource, private readonly gravity: Vector,
    readonly mode: CharacterWorldParticleMode | undefined, private readonly shapeMask?: CharacterWorldParticleShapeMask,
    private readonly localKillCircleRadius?: number, private readonly shapeMesh?: CharacterParticleShapeMesh, readonly forceField?: CharacterCylinderForceBinding, readonly staticPhysics?: CharacterSpineStaticParticlePhysics,
    readonly manualWorldBirth = false, readonly manualDistance = false, readonly sphereDrag?: CharacterSpineSphereDragField,
    private readonly emptyCollisionLayer = false, readonly worldCollision?: CharacterSpineWorldParticleCollision,
    private readonly awakePathBursts = false, readonly hasAnimatorScalars = false) {
    // Asset files serialize the bits as int32, while ParticleSystem.randomSeed reads uint32.
    const seed = source.randomSeed;
    this.randomSeed = Number.isInteger(seed) && seed < 0 && seed >= -0x80000000 ? seed >>> 0 : seed;
    this.playOnAwake = source.playOnAwake === true && mode !== 'external-local';
    this.autoRandomSeed = source.autoRandomSeed === true;
  }
  get isStopped() { return !this.kernel || this.kernel.stopped; }
  get isEmitting() { return this.kernel?.emitting ?? false; }
  stop(withChildren: true, clear: boolean) {
    if (!withChildren) throw new Error('Original END controller always includes children');
    if (clear) this.kernel = null;
    else this.kernel?.stopEmitting();
    for (const child of this.worldBirthChildren) child.stop(true, clear);
  }
  play(withChildren: true) {
    if (!withChildren) throw new Error('Original END controller always includes children');
    if (this.source.looping && (this.source.moveWithTransform === 0 || this.mode === 'spine-event')) {
      if (this.kernel && !this.kernel.stopped) {
        this.kernel.resumeEmitting();
        return;
      }
      this.kernel = null;
    }
    if (this.kernel && !this.kernel.stopped) return;
    if (this.kernel && (this.mode !== 'spine-event' || this.autoRandomSeed))
      throw new Error('Completed World ParticleSystem reuse requires native verification');
    // Play on a stopped system starts at zero and keeps the authored seed when Auto Random Seed is off.
    const source = this.hasAnimatorScalars ? animatedParticleSource(this.source) : this.source;
    this.kernel = new CharacterSpineWorldParticles(source, this.randomSeed, this.gravity, this.mode, this.shapeMask, this.awakePathBursts,
      this.localKillCircleRadius, this.shapeMesh, this.forceField, this.staticPhysics, this.manualWorldBirth, this.sphereDrag, this.emptyCollisionLayer, this.worldCollision);
    for (const child of this.worldBirthChildren) child.startWorldBirth();
  }
  playFromInertParent() {
    if (!this.isStopped) return;
    this.stop(true, true);
    // Native automatic particle seeds are independent of the FXM random stream.
    if (this.autoRandomSeed) this.setRandomSeed(globalThis.crypto.getRandomValues(new Uint32Array(1))[0]);
    this.play(true);
  }
  emitWorldAt(position: readonly [number, number, number], emitter: ArrayLike<number>, count: number,
    shapeRotation?: Readonly<CharacterFxmVec4>) {
    if (!this.kernel || this.kernel.stopped) {
      if ((this.manualDistance || this.seedAfterStop !== undefined) && this.autoRandomSeed)
        this.randomSeed = globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
      this.kernel = new CharacterSpineWorldParticles(this.source, this.randomSeed, this.gravity,
        shapeRotation ? this.mode : 'external', this.shapeMask, !!shapeRotation, undefined, this.shapeMesh, this.forceField, this.staticPhysics);
    }
    this.kernel.emitWorldAt(position, emitter, count, shapeRotation);
  }
  emitLocalAt(position: Readonly<CharacterFxmVec3>, shapeRotation: Readonly<CharacterFxmVec4>, count: number) {
    if (!this.kernel || this.kernel.stopped)
      this.kernel = new CharacterSpineWorldParticles(this.source, this.randomSeed, this.gravity, 'external-local');
    this.kernel.emitLocalAt(position, shapeRotation, count);
  }
  private startWorldBirth() {
    if (!this.manualWorldBirth) throw new Error('Missing original World Birth target');
    // Native Auto Random Seed uses an independent engine source; it does not
    // consume UnityEngine.Random, which is shared with the original FXM.
    if (this.autoRandomSeed) this.randomSeed = globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
    this.kernel = new CharacterSpineWorldParticles(this.source, this.randomSeed, this.gravity, this.mode,
      this.shapeMask, false, undefined, this.shapeMesh, this.forceField, undefined, true);
  }
  emitBirthWorldAt(point: readonly [number, number, number], emitter: ArrayLike<number>, age: number) {
    if (!this.manualWorldBirth || !this.kernel) throw new Error('World Birth target was not started by its parent');
    this.kernel.emitBirthWorldAt(point, emitter, age);
  }
  setUseAutoRandomSeed(value: false) { this.autoRandomSeed = value; }
  setPlayOnAwake(value: false) { this.playOnAwake = value; }
  startAutomatically(random: ParticleContext['random']) {
    // A Birth parent has already enabled its child's manual kernel. Do not
    // replace that kernel when the child's own awake notification follows.
    if (this.manualWorldBirth && this.kernel) {
      this.awakeActive = true;
      return;
    }
    this.stop(true, true);
    if (this.autoRandomSeed) this.setRandomSeed(random.rangeInt(-2147483647, 2147483647) >>> 0);
    this.play(true);
    this.awakeActive = true;
  }
  setRandomSeed(value: number) {
    if (this.kernel || !Number.isInteger(value) || value < 0 || value > 0xffffffff) throw new Error('Invalid stopped World particle seed assignment');
    this.randomSeed = value;
  }
}

/** Particle simulation and FXM bindings for either prefab lifecycle. */
export class CharacterSpineParticleSimulation {
  readonly fxmContext: Pick<CharacterSpineEffectPrefabContext,
    'particleControllers' | 'particleStopTargets' | 'syncParticleSpeed' | 'emitParticleBurst' | 'emitParticleDistance'>;
  readonly localSpace: boolean;
  private readonly ports = new Map<string, WorldParticleControl>();
  private readonly pendingBursts: { emitter: string; targets: readonly string[]; count: number }[] = [];
  private readonly pendingDistances: { evaluator: CharacterFxmEvaluator; targets: readonly string[]; restart: boolean }[] = [];
  private readonly distanceStates = new Map<string, CharacterParticleDistanceState>();
  private readonly renderers = new Map<string, { fields: CharacterWorldParticleRenderer; mesh?: EffectGeometry;
    sprite?: CharacterWorldParticleSprite; worldAlignedBurst: boolean }>();
  private readonly reseedGroups: { id: string; path: string; ports: WorldParticleControl[]; active: boolean }[] = [];
  private readonly animatorParticleSpeeds = new Map<string, number | null>();
  private readonly localDistanceEmitters: readonly LocalDistanceEmitter[];
  private readonly birthSubEmitters: BirthSubEmitter[] = [];
  private readonly worldBirthSubEmitters: {
    parentPath: string; targetPath: string; emitter: CharacterSpineWorldBirthEmitter;
  }[] = [];
  private birthEmissionStopped = false;
  private readonly spineEvent: boolean;
  private readonly autoStartWorld: boolean;
  private readonly carryParticlesFrom?: string | readonly string[];
  private readonly particleAnimatorId?: string;
  private readonly particleAnimatorTracks = new Map<string, ParticleAnimatorTrack[]>();
  protected readonly usesViewBillboards: boolean;
  protected readonly usesWorldHierarchyScale: boolean;
  protected readonly allowsPlanarDamageRoot: boolean;
  constructor(catalog: ParticleCatalog, private readonly name: string, protected readonly context: ParticleContext) {
    const localEnabled = catalog.localParticleEvents?.includes(name) ?? false;
    const phaseLocalParticles = context.damageEffectPhase && localEnabled;
    const worldContract = catalog.worldParticleContracts?.[name];
    this.spineEvent = worldContract?.branch === 'spine-event-world-v1' || context.staticWorldEmission === true;
    this.autoStartWorld = this.spineEvent || worldContract?.branch === 'fresh-base-world-v1';
    const damagePhase = worldContract?.branch === 'damage-phase-world-v1';
    this.carryParticlesFrom = damagePhase ? worldContract.carryParticlesFrom : undefined;
    const worldEnabled = this.autoStartWorld
      || (damagePhase && context.damageEffectPhase)
      || catalog.particleControlOnly || context.externalEmission || context.distanceEmission;
    // Damage phases can attach authored Transform children whose catalog paths have their own root name.
    const roots = damagePhase ? [name, ...(catalog.nodes.find(node => node.path === name)?.children ?? [])] : [name];
    const inPrefab = (path: string) => roots.some(root => path === root || path.startsWith(`${root}/`));
    const systems = catalog.otherComponents.filter(row => inPrefab(row.nodePath) && row.type === 'ParticleSystem');
    const particleAnimator = worldContract?.particleAnimator;
    if (particleAnimator) {
      const animator = catalog.animators.find(a => a.id === particleAnimator.id && a.nodePath === name);
      if (!damagePhase || !animator || !particleAnimator.tracks.length)
        throw new Error('Original particle Animator binding is required');
      this.particleAnimatorId = particleAnimator.id;
      for (const track of particleAnimator.tracks) {
        const owner = systems.find(system => system.nodePath === track.targetPath);
        const target = this.particleAnimatorTracks.get(track.targetPath) ?? [];
        if (!owner?.fields.playOnAwake || !owner.fields.looping || !animator.layers.some(layer => layer.layer === track.layer)
          || !Object.hasOwn(particleAnimatorProperties, track.property)
          || target.some(previous => previous.property === track.property)
          || !Number.isFinite(track.stopTime) || track.stopTime <= 0 || track.keys[0]?.time !== 0
          || track.keys.some((key, index) => ![key.time, key.value, ...key.coefficients].every(Number.isFinite)
            || (index > 0 && key.time <= track.keys[index - 1].time)))
          throw new Error('Unsupported original particle Animator curve');
        target.push(track);
        this.particleAnimatorTracks.set(track.targetPath, target);
      }
    }
    const phasePathEmitters = new Set<string>();
    if (damagePhase) {
      const animator = catalog.animators.find(row => row.id === worldContract.sourcePointer && inPrefab(row.nodePath));
      const pathTargets = new Set<string>();
      for (const evaluator of catalog.evaluators.filter(row => inPrefab(row.nodePath) && row.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT'
        && Number(row.fields.RateOverDistance) > 0 && row.fields.RateOverTime === 0 && Array.isArray(row.fields.BurstSequence)
        && row.fields.BurstSequence.length === 0 && row.fields.UseTransformAsEmitter === 1 && row.fields.ApplyShapeToPosition === 1)) {
        const owner = catalog.players.find(player => inPrefab(player.nodePath) && player.memberIds.includes(evaluator.id)
          && player.fields.SimulationSpace === 1 && player.fields.m_Enabled === 1 && !player.fields.AutoStart && !player.fields.Loop
          && animator?.syncGroups.some(group => group.playerIds.includes(player.id))
          && catalog.evaluators.some(walker => inPrefab(walker.nodePath) && walker.type === 'NKC_FXM_PATH_WALKER'
            && walker.targetPath && walker.fields.ForwardSync === 1 && evaluator.nodePath.startsWith(walker.targetPath + '/')
            && player.memberIds.indexOf(walker.id) >= 0 && player.memberIds.indexOf(walker.id) < player.memberIds.indexOf(evaluator.id)));
        if (!owner || !catalog.phaseRestartEvents?.some(event => event.targetPath === owner.nodePath && animator?.activeTracks.some(track =>
          track.targetPath === event.nodePath && track.keys.some(key => key.value === 1)))) continue;
        phasePathEmitters.add(evaluator.id);
        for (const target of evaluator.targetPaths ?? []) if (target) pathTargets.add(target);
      }
      const authoredAnimator = catalog.animators.some(animator => animator.id === worldContract.sourcePointer
        && (animator.nodePath === name || (inPrefab(animator.nodePath) && animator.activeTracks.some(track =>
          track.targetPath.startsWith(animator.nodePath + '/') && (systems.some(system => system.nodePath.startsWith(track.targetPath + '/'))
            // A Spine-bone branch can emit into a separate, persistent World Sphere.
            || catalog.evaluators.some(evaluator => evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT'
              && evaluator.nodePath.startsWith(track.targetPath + '/')
              && evaluator.fields.UseTransformAsEmitter === 1 && evaluator.fields.ApplyShapeToPosition === 1
              && catalog.nodes.some(node => node.rigBone && evaluator.nodePath.startsWith(node.path + '/'))
              && systems.some(system => evaluator.targetIds?.includes(system.id) && evaluator.targetPaths?.includes(system.nodePath)
                && (Number(evaluator.fields.RateOverDistance) > 0 && hasWorldShapeOnlySphereDistance(system.fields as unknown as CharacterWorldParticleSource)
                  || evaluator.fields.BurstCount === 1 && Array.isArray(evaluator.fields.BurstSequence) && evaluator.fields.BurstSequence.length > 0
                    && (hasWorldExternalLoopingCircleVelocityMesh(system.fields as unknown as CharacterWorldParticleSource)
                      || hasWorldExternalLoopingBoxBillboard(system.fields as unknown as CharacterWorldParticleSource))))))))));
      const authoredPlayer = catalog.players.some(player => player.id === worldContract.sourcePointer && inPrefab(player.nodePath)
        && player.fields.m_Enabled === 1 && player.fields.AutoStart === 1 && player.fields.SimulationSpace === 1
        && (!player.fields.Loop || (systems.length > 0 && systems.every(system => {
          const renderer = catalog.otherComponents.find(row => row.type === 'ParticleSystemRenderer' && row.nodePath === system.nodePath);
          return renderer && isWorldLoopingRadialCircleView(system.fields as unknown as CharacterWorldParticleSource,
            renderer.fields as unknown as CharacterWorldParticleRenderer)
            && catalog.evaluators.some(evaluator => evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER'
              && player.memberIds.includes(evaluator.id) && evaluator.fields.ActionType === 0
              && evaluator.fields.StartTime === 0 && evaluator.fields.SeedType === 1
              && evaluator.targetPaths?.includes(system.nodePath));
        }))));
      const phaseSync = catalog.animators.find(animator => animator.id === worldContract.sourcePointer && animator.nodePath === name);
      // ParticleSystem targets may be siblings of the FXM players invoked by
      // the original phase activation tracks, and share their Animator clock.
      const phaseEventTargets = new Set(catalog.phaseRestartEvents?.filter(event =>
        phaseSync?.activeTracks.some(track => track.targetPath === event.nodePath && track.keys[0]?.value === 1))
        .map(event => event.targetPath));
      const syncedPhaseTargets = systems.length > 0 && phaseSync?.syncGroups.some(group => {
        const members = new Set(catalog.players.filter(player => inPrefab(player.nodePath)
          && group.playerIds.includes(player.id) && phaseEventTargets.has(player.nodePath)).flatMap(player => player.memberIds));
        const bindings = catalog.evaluators.filter(evaluator => inPrefab(evaluator.nodePath) && members.has(evaluator.id)
          && (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' || evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT'));
        return systems.every(system => group.particlePaths?.includes(system.nodePath)
          && bindings.some(evaluator => evaluator.targetPaths?.includes(system.nodePath)));
      });
      const authoredPathEmit = systems.length > 0 && systems.every(system => pathTargets.has(system.nodePath)
        && hasWorldAwakePathBurst(system.fields as unknown as CharacterWorldParticleSource));
      if (!context.damageEffectPhase || (!authoredAnimator && !authoredPlayer && !syncedPhaseTargets && !authoredPathEmit))
        throw new Error('World particle phase does not match the original activation source');
    }
    if (!localEnabled && !worldEnabled)
      throw new Error('World particle playback requires an audited original prefab contract');
    const systemsById = new Map(systems.map(row => [row.id, row]));
    const burstBindings = new Map<string, readonly string[]>();
    const burstTargets = new Set<string>();
    const awakePathBurstTargets = new Set<string>();
    const localEmitTargets = new Set<string>();
    const distanceEmitTargets = new Set<string>();
    const movingBurstTargets = new Set<string>();
    for (const evaluator of catalog.evaluators.filter(row => inPrefab(row.nodePath) && row.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT')) {
      const targets = evaluator.targetIds?.map(id => id === null ? undefined : systemsById.get(id));
      if (!targets?.length || targets.length !== evaluator.targetPaths?.length)
        throw new Error(`Missing original FXM burst targets ${evaluator.id}`);
      const paths = targets.map((system, index) => {
        const localRate = system?.fields.moveWithTransform === 0 && typeof evaluator.fields.RateOverTime === 'number'
          && evaluator.fields.RateOverTime > 0 && Array.isArray(evaluator.fields.BurstSequence) && evaluator.fields.BurstSequence.length === 0;
        const localBurst = system?.fields.moveWithTransform === 0 && evaluator.fields.RateOverTime === 0
          && evaluator.fields.RateOverDistance === 0 && Array.isArray(evaluator.fields.BurstSequence)
          && evaluator.fields.BurstSequence.length > 0;
        const source = system?.fields as unknown as CharacterWorldParticleSource | undefined;
        const mixedDistanceBurst = source && this.spineEvent && source.moveWithTransform === 1 && source.scalingMode === 0
          && !source.autoRandomSeed && !source.looping && source.ShapeModule.enabled && source.ShapeModule.type === 10
          && source.EmissionModule.rateOverTime.scalar === 0 && source.EmissionModule.rateOverDistance.scalar === 0
          && evaluator.fields.BurstCount === 1 && Array.isArray(evaluator.fields.BurstSequence)
          && evaluator.fields.BurstSequence.length === 1;
        // The FXM walker owns both the timed and distance emissions. No
        // ParticleSystem.Play is called, so the kernel's rates stay dormant.
        const movingBurst = source && this.spineEvent && source.moveWithTransform === 1 && source.scalingMode === 0
          && source.playOnAwake === false && source.autoRandomSeed === false && !source.looping && source.stopAction === 3
          && source.ShapeModule.enabled && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 0
          && source.ShapeModule.arc.value === 360 && source.EmissionModule.enabled
          && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverDistance.minMaxState === 0
          && source.EmissionModule.rateOverTime.scalar > 0 && source.EmissionModule.rateOverDistance.scalar > 0
          && !source.EmissionModule.m_Bursts.length && evaluator.fields.BurstCount === 1
          && Array.isArray(evaluator.fields.BurstSequence) && evaluator.fields.BurstSequence.length === 1
          && evaluator.fields.UseTransformAsEmitter === 1 && evaluator.fields.ApplyShapeToPosition === 1
          && !catalog.evaluators.some(control => inPrefab(control.nodePath) && control.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER'
            && control.targetIds?.includes(system!.id))
          && catalog.evaluators.some(walker => inPrefab(walker.nodePath) && walker.type === 'NKC_FXM_PATH_WALKER'
            && walker.targetPath && evaluator.nodePath.startsWith(walker.targetPath + '/') && walker.fields.ForwardSync === 0
            && walker.fields.StartTime === evaluator.fields.StartTime
            && catalog.players.some(player => player.id === worldContract?.sourcePointer && player.nodePath === walker.nodePath
              && player.fields.AutoStart === 1 && player.fields.SimulationSpace === 1
              && player.memberIds.indexOf(walker.id) >= 0 && player.memberIds.indexOf(walker.id) < player.memberIds.indexOf(evaluator.id)));
        const awakePathDistance = source && phasePathEmitters.has(evaluator.id) && hasWorldAwakePathBurst(source);
        const distance = source && typeof evaluator.fields.RateOverDistance === 'number' && evaluator.fields.RateOverDistance > 0
          && evaluator.fields.RateOverTime === 0 && Array.isArray(evaluator.fields.BurstSequence)
          && (awakePathDistance || mixedDistanceBurst || movingBurst || (evaluator.fields.BurstSequence.length === 0 && evaluator.fields.BurstCount === 0
            && hasWorldShapeOnlySphereDistance(source)
            && (source.autoRandomSeed || (damagePhase && evaluator.fields.UseTransformAsEmitter === 1
              && evaluator.fields.ApplyShapeToPosition === 1 && catalog.nodes.some(node => node.rigBone
                && evaluator.nodePath.startsWith(node.path + '/'))))));
        const awakePathBurst = source && worldContract?.branch === 'fresh-base-world-v1' && hasWorldAwakePathBurst(source)
          && evaluator.fields.RateOverTime === 0 && evaluator.fields.RateOverDistance === 0 && evaluator.fields.BurstCount === 1
          && evaluator.fields.UseTransformAsEmitter === 1 && evaluator.fields.ApplyShapeToPosition === 1
          && catalog.evaluators.some(walker => inPrefab(walker.nodePath) && walker.type === 'NKC_FXM_PATH_WALKER'
            && walker.targetPath === evaluator.nodePath && walker.fields.ForwardSync === 1
            && catalog.players.some(player => player.nodePath === walker.nodePath && player.fields.AutoStart === 1
              && player.memberIds.includes(walker.id) && player.memberIds.includes(evaluator.id)));
        const reseededWorldMesh = damagePhase && source?.autoRandomSeed === true && source.stopAction === 3
          && evaluator.fields.RateOverTime === 0 && evaluator.fields.RateOverDistance === 0
          && catalog.otherComponents.some(row => row.nodePath === system!.nodePath && row.type === 'NKC_FX_PARTICLE_SYSTEM_STOP_ACTION'
            && row.fields.m_Enabled === 1 && row.fields.EnableReseed === 1 && row.fields.IsRandomSeed === 0)
          && catalog.otherComponents.some(row => row.nodePath === system!.nodePath && row.type === 'ParticleSystemRenderer'
            && row.fields.m_RenderAlignment === 1
            && isWorldParticleRotationMesh(source, row.fields as unknown as CharacterWorldParticleRenderer));
        if (!system || system.nodePath !== evaluator.targetPaths![index] || (!localRate && !localBurst && system.fields.moveWithTransform !== 1)
          || (system.fields.playOnAwake !== false && !awakePathBurst && !awakePathDistance)
          || (system.fields.autoRandomSeed !== false && !distance && !reseededWorldMesh))
          throw new Error(`Unsupported original FXM burst target ${evaluator.id}`);
        if (awakePathBurst || awakePathDistance) awakePathBurstTargets.add(system.nodePath);
        if (distance) distanceEmitTargets.add(system.nodePath);
        if (distance && movingBurst) movingBurstTargets.add(system.nodePath);
        if (localRate || localBurst) localEmitTargets.add(system.nodePath);
        burstTargets.add(system.nodePath);
        return system.nodePath;
      });
      burstBindings.set(evaluator.id, paths);
    }
    const birthTargets = new Map<string, string>();
    const worldBirthTargets = new Set<string>();
    for (const component of systems) {
      const source = component.fields as unknown as CharacterWorldParticleSource;
      if (!source.SubModule?.enabled) continue;
      if (!this.spineEvent || source.moveWithTransform !== 1) throw new Error('Unsupported parent particle simulation space');
      source.SubModule.subEmitters.forEach((emitter, index) => {
        const ref = component.references.find(ref => ref.resolved && ref.field === `SubModule.subEmitters[${index}].emitter`);
        const target = ref && systemsById.get(`${ref.cab.toLowerCase()}:${ref.pathId}`);
        if (!target || !target.nodePath.startsWith(component.nodePath + '/') || birthTargets.has(target.nodePath)
          || emitter.type !== 0 || emitter.properties !== 0 || emitter.emitProbability !== 1)
          throw new Error('Unverified birth sub-emitter binding');
        const child = target.fields as unknown as CharacterWorldParticleSource;
        const emission = child.EmissionModule;
        const rate = emission.rateOverDistance.scalar;
        const worldBirth = context.staticWorldEmission || hasWorldEdgeBirthParent(source) || hasWorldRectangleBirthParent(source) ? worldBirthEmission(child) : undefined;
        if (worldBirth) {
          birthTargets.set(target.nodePath, component.nodePath);
          worldBirthTargets.add(target.nodePath);
          this.worldBirthSubEmitters.push({ parentPath: component.nodePath, targetPath: target.nodePath,
            emitter: new CharacterSpineWorldBirthEmitter(worldBirth, rate) });
          return;
        }
        if (child.moveWithTransform !== 0 || child.SubModule?.enabled || child.ShapeModule.enabled || child.looping
          || !emission.enabled || emission.rateOverTime.minMaxState !== 0 || emission.rateOverTime.scalar !== 0
          || emission.m_Bursts.length || emission.rateOverDistance.minMaxState !== 0 || !(rate > 0) || !Number.isFinite(rate))
          throw new Error('Unsupported birth sub-emitter settings');
        birthTargets.set(target.nodePath, component.nodePath);
        this.birthSubEmitters.push({ parentPath: component.nodePath, targetPath: target.nodePath, rate, tracks: new WeakMap() });
      });
    }
    if (this.spineEvent && !context.staticWorldEmission && !catalog.players.some(player => inPrefab(player.nodePath) && player.id === worldContract?.sourcePointer)
      && !systems.some(system => system.id === worldContract?.sourcePointer && system.fields.playOnAwake === true))
      throw new Error('World Spine particles require their authored activation source');
    const isDirectDistanceBurstCircle = (source: CharacterWorldParticleSource, fields: CharacterWorldParticleRenderer) =>
      worldContract?.branch === 'fresh-base-world-v1' && source.moveWithTransform === 1 && source.scalingMode === 0
      && source.ShapeModule.enabled && source.ShapeModule.type === 10
      && !source.looping && !source.InitialModule.size3D && !source.InitialModule.rotation3D
      && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverTime.scalar === 0
      && source.EmissionModule.rateOverDistance.minMaxState === 0 && source.EmissionModule.rateOverDistance.scalar > 0
      && source.EmissionModule.m_Bursts.length > 0 && isViewBillboard(fields)
      && !fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10;
    const localInertParentChildren = new Map<string, string>();
    const phaseLoopBurstSheets = new Set<string>();
    let onlyDirectEdgeBillboards = systems.length > 0;
    for (const component of systems) {
      if (this.ports.has(component.nodePath)) throw new Error('Multiple particle systems on one source node');
      const source = component.fields as unknown as CharacterWorldParticleSource;
      if (!(source.moveWithTransform === 0 ? localEnabled : worldEnabled))
        throw new Error('Particle simulation space does not match its prefab');
      const renderers = catalog.otherComponents.filter(row => row.nodePath === component.nodePath && row.type === 'ParticleSystemRenderer');
      if (renderers.length !== 1) throw new Error('Original World particle renderer binding is required');
      const [renderer] = renderers;
      const fields = renderer.fields as unknown as CharacterWorldParticleRenderer;
      if (isLocalWorldTrailStretch(source, fields)) {
        for (let ancestor: string | null = component.nodePath; ancestor; ancestor = catalog.nodes.find(node => node.path === ancestor)?.parentPath ?? null) {
          const node = catalog.nodes.find(node => node.path === ancestor);
          if (!node || node.localScale[0] <= 0 || !Number.isFinite(node.localScale[0]) || node.localScale[0] !== node.localScale[1]
            || node.localScale[2] !== 1 || node.localRotation[0] !== 0 || node.localRotation[1] !== 0
            || (ancestor === name && node.localScale[0] !== 1)
            || catalog.evaluators.some(evaluator => evaluator.type === 'NKC_FXM_SCALE'
              && (evaluator.targetPath === ancestor || evaluator.targetPaths?.includes(ancestor))))
            throw new Error('World particle trail requires its original static planar hierarchy');
        }
      }
      // A disabled, non-emitting parent is still an original Play(withChildren) target.
      if (this.spineEvent && localEnabled && fields.m_RenderMode === 5 && renderer.fields.m_Enabled === false
        && source.moveWithTransform === 0 && source.scalingMode === 1 && !source.playOnAwake && !source.autoRandomSeed
        && !source.looping && source.stopAction === 0 && !source.ShapeModule.enabled && !source.EmissionModule.enabled
        && !source.SubModule?.enabled && !source.TrailModule?.enabled
        && catalog.evaluators.some(evaluator => inPrefab(evaluator.nodePath) && evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER'
          && evaluator.fields.ActionType === 0 && evaluator.fields.SeedType === 0 && evaluator.targetPaths?.length === 1
          && evaluator.targetPaths[0] === component.nodePath && evaluator.targetIds?.[0] === component.id)) {
        const children = systems.filter(child => child.nodePath.startsWith(component.nodePath + '/'));
        const [child] = children;
        const childRenderer = child && catalog.otherComponents.find(row => row.nodePath === child.nodePath
          && row.type === 'ParticleSystemRenderer');
        if (children.length !== 1 || !childRenderer || childRenderer.fields.m_Enabled !== true
          || !catalog.nodes.some(node => node.path === child.nodePath && node.activeSelf && node.parentPath === component.nodePath)
          || !isLocalTiltedSpriteSequence(child.fields as unknown as CharacterWorldParticleSource,
            childRenderer.fields as unknown as CharacterWorldParticleRenderer, child.particleSprite))
          throw new Error('Missing original Local particle child sequence');
        localInertParentChildren.set(component.nodePath, child.nodePath);
        continue;
      }
      if (fields.m_RenderMode === 5 && (!this.spineEvent
        || (!isWorldHemisphereParticleTrail(source, fields) && !isWorldFlatCircleParticleTrail(source, fields) && !isWorldEdgeRangeParticleTrail(source, fields))))
        throw new Error('Unsupported original particle trail renderer');
      const phaseSphereDragStretch = damagePhase && source.ExternalForcesModule?.enabled
        && source.ExternalForcesModule.influenceFilter === 1 && source.ExternalForcesModule.influenceList.length === 1
        && isWorldSphereDragStretch(source, fields);
      const phaseBoxDragBillboard = damagePhase && isWorldBoxDragBillboard(source, fields);
      const fixedCircleStretch = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && isWorldCircleFixedLengthPlanarStretch(source, fields);
      const worldAlignedBurst = !fixedCircleStretch && (worldContract?.branch === 'fresh-base-world-v1' || worldContract?.branch === 'damage-phase-world-v1'
        || (this.spineEvent && fields.m_AllowRoll))
        && source.moveWithTransform === 1
        && source.ShapeModule.type === 10 && !source.VelocityModule.enabled
        && (fields.m_RenderMode === 0 || (fields.m_RenderMode === 1
          && (this.spineEvent || worldContract?.branch === 'fresh-base-world-v1')))
        && fields.m_RenderAlignment === 1 && (fields.m_MaxParticleSize === 2
          || (this.spineEvent && fields.m_AllowRoll && fields.m_MaxParticleSize === 1
            && !source.looping && !source.InitialModule.size3D && !source.InitialModule.rotation3D))
        && (!fields.m_AllowRoll || this.spineEvent || worldContract?.branch === 'fresh-base-world-v1');
      const distance = !distanceEmitTargets.has(component.nodePath)
        && (context.damageEffectPhase || worldContract?.branch === 'fresh-base-world-v1') && source.moveWithTransform === 1
        && source.EmissionModule.rateOverDistance.scalar > 0;
      const worldRectangle = damagePhase && source.moveWithTransform === 1 && source.ShapeModule.type === 18
        && ((fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && !fields.m_AllowRoll)
          || (isViewBillboard(fields) && fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10));
      const phaseWorldAxisForceBillboard = damagePhase && source.moveWithTransform === 1 && source.scalingMode === 0
        && !source.looping && source.ShapeModule.type === 10 && !source.InitialModule.size3D && !source.InitialModule.rotation3D
        && !source.NoiseModule.enabled && source.ForceModule.enabled && source.VelocityModule.enabled
        && source.ForceModule.inWorldSpace && source.ForceModule.randomizePerFrame === false && source.VelocityModule.inWorldSpace
        && [source.ForceModule.x, source.ForceModule.y, source.ForceModule.z,
          source.VelocityModule.x, source.VelocityModule.y, source.VelocityModule.z].every(axis => axis.minMaxState === 3)
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 2 && source.UVModule.tilesY === 2
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && !fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 2 && !fields.m_ApplyActiveColorSpace;
      const phaseWorldForceBillboard = phaseWorldAxisForceBillboard || (damagePhase && source.moveWithTransform === 1 && source.ShapeModule.type === 10
        && source.ForceModule.enabled && isViewBillboard(fields) && !fields.m_AllowRoll);
      const phaseCircleAtlas = damagePhase && (isWorldCircleLocalRoll(source, fields) || isWorldCircleMeshAtlas(source, fields));
      const phaseLoopingDistanceBillboard = damagePhase && (isLoopingDistanceBillboard(source, fields)
        || isWorldLoopingRampStream(source, fields) || isWorldLoopingRadialCircleView(source, fields));
      const phaseViewDistanceCircle = damagePhase && distance && source.scalingMode === 0
        && source.ShapeModule.enabled && source.ShapeModule.type === 10 && isViewBillboard(fields) && !fields.m_AllowRoll
        && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverTime.scalar === 0
        && !source.EmissionModule.m_Bursts.length;
      const phaseWorldRectangleMesh = (damagePhase && source.moveWithTransform === 1 && source.scalingMode === 2
        && source.ShapeModule.type === 18 && fields.m_RenderMode === 4 && fields.m_RenderAlignment === 4 && !fields.m_AllowRoll)
        || ((damagePhase || this.spineEvent) && isWorldMaskedRectangleLocalMesh(source, fields))
        || (this.spineEvent && isWorldMaskedRectangleVelocityMesh(source, fields));
      const localBillboard = context.damageEffectPhase && localEnabled && source.moveWithTransform === 0
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 2 && !fields.m_AllowRoll;
      const phaseLocalWorldGrid = context.damageEffectPhase && localEnabled
        && (isLocalWorldGridBillboard(source, fields) || isLocalRectangleAxisSizeBillboard(source, fields));
      const phaseLocalCombinedStretch = localEnabled && isLocalCombinedStretch(source, fields);
      const freshBaseMediumForce = worldContract?.branch === 'fresh-base-world-v1' && source.scalingMode === 0
        && source.ForceModule.enabled && source.ForceModule.randomizePerFrame === false && !source.ForceModule.inWorldSpace
        && source.NoiseModule.enabled && source.NoiseModule.quality === 1 && source.NoiseModule.octaves === 1
        && source.NoiseModule.separateAxes && !fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10
        && fields.m_UseCustomVertexStreams && fields.m_VertexStreams.join(',') === '0,3,4,32';
      const freshBaseLocalStreamMesh = worldContract?.branch === 'fresh-base-world-v1' && localEnabled
        && isLocalAwakeStreamMesh(source, fields);
      const phaseAlignedBillboard = (damagePhase || freshBaseMediumForce
        || (worldContract?.branch === 'fresh-base-world-v1' && isWorldLocalForceCircleBurst(source, fields))
        || (worldContract?.branch === 'fresh-base-world-v1' && isWorldLocalStreamBillboard(source, fields)))
        && source.moveWithTransform === 1 && (source.ShapeModule.type === 10 || isWorldLocalStreamBillboard(source, fields))
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 2
        && ((!fields.m_AllowRoll && ([1, 3].includes(fields.m_SortMode) || isWorldLocalStreamBillboard(source, fields)))
          || (fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 1
            && !source.InitialModule.rotation3D && (!source.RotationModule.enabled
              || (!source.RotationModule.separateAxes && source.RotationModule.curve.minMaxState === 1))));
      const phaseWorldCircleRoll = damagePhase && source.moveWithTransform === 1 && source.ShapeModule.type === 10
        && !source.looping && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationBySpeedModule?.enabled
        && (!source.RotationModule.enabled || (!source.RotationModule.separateAxes && source.RotationModule.curve.minMaxState === 1))
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 1;
      const phaseWorldCurveBillboard = damagePhase && hasWorldLifetimeRotationCurves(source)
        && ((fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && !fields.m_AllowRoll
          && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10) || isWorldLocalCurveGridBillboard(source, fields));
      const phaseBoxVelocityMesh = damagePhase && source.ShapeModule.type === 5 && source.InitialModule.size3D
        && !source.VelocityModule.enabled && hasUnboundedWorldRangeBursts(source) && fields.m_RenderMode === 4
        && fields.m_RenderAlignment === 4 && fields.m_AllowRoll;
      const phaseCircleLocalMesh = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && hasWorldCircleMeshRotation(source) && [0, 4].includes(fields.m_RenderMode)
        && fields.m_RenderAlignment === 2 && fields.m_AllowRoll;
      const phaseSingleSprite = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && hasWorldLifetimeRotationCurves(source) && source.UVModule.enabled && source.UVModule.mode === 1
        && source.UVModule.sprites?.length === 1 && component.particleSprite && !component.particleSprite.frameRects
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 2 && fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 1;
      const directLifetimeAxesBillboard = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.type === 10
        && !source.looping && !source.InitialModule.rotation3D && !source.InitialModule.size3D
        && source.RotationModule.enabled && source.RotationModule.separateAxes
        && [source.RotationModule.x, source.RotationModule.y, source.RotationModule.curve].every(axis => axis?.minMaxState === 3)
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 2 && fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10;
      const phaseLocalJitterBillboard = damagePhase && localEnabled && isLocalPlanarCircleJitterBillboard(source, fields);
      const phaseTumblingView = damagePhase && source.moveWithTransform === 1
        && isViewBillboard(fields) && hasTumblingViewAtlas(source);
      const phaseViewCircleBurstSpread = damagePhase && source.moveWithTransform === 1 && source.scalingMode === 0
        && !source.looping && !source.playOnAwake && !source.prewarm && source.ShapeModule.enabled
        && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 3 && source.ShapeModule.arc.spread === 0
        && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
        && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
        && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverTime.scalar === 0
        && source.EmissionModule.rateOverDistance.scalar === 0 && source.EmissionModule.m_Bursts.length > 0
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 3 && source.UVModule.tilesY === 3
        && isViewBillboard(fields) && !fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === .5;
      const phaseViewPlanarShape = damagePhase && source.moveWithTransform === 1 && source.scalingMode === 0
        && [10, 12].includes(source.ShapeModule.type) && !source.InitialModule.size3D && !source.InitialModule.rotation3D
        && !source.playOnAwake && !source.prewarm && isViewBillboard(fields) && fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === .5;
      const phaseViewRepeatedCircle = damagePhase && source.moveWithTransform === 1 && source.scalingMode === 0
        && !source.looping && !source.playOnAwake && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 0
        && !source.InitialModule.size3D && !source.InitialModule.rotation3D
        && source.RotationModule.enabled && !source.RotationModule.separateAxes && source.RotationModule.curve.minMaxState === 0
        && source.EmissionModule.rateOverTime.scalar === 0 && source.EmissionModule.rateOverDistance.scalar === 0
        && source.EmissionModule.m_Bursts.length > 1 && source.EmissionModule.m_Bursts.every(burst =>
          burst.countCurve.minMaxState === 0 && burst.cycleCount > 0 && burst.repeatInterval > 0)
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 1 && source.UVModule.tilesY === 2
        && isViewBillboard(fields) && fields.m_AllowRoll && fields.m_ApplyActiveColorSpace && fields.m_SortMode === 0 && fields.m_MaxParticleSize === 10;
      const phaseLocalViewEdgeMesh = damagePhase && isLocalViewEdgeMesh(source, fields);
      const phaseLocalMeshEdgePingPong = damagePhase && isLocalMeshEdgePingPongView(source, fields);
      const phaseRotationMesh = (damagePhase || worldContract?.branch === 'fresh-base-world-v1') && isWorldParticleRotationMesh(source, fields);
      const phaseViewCircleBurst = damagePhase && source.moveWithTransform === 1 && source.scalingMode === 0
        && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 3 && !source.looping
        && !source.InitialModule.size3D && !source.InitialModule.rotation3D
        && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
        && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverTime.scalar === 0
        && source.EmissionModule.rateOverDistance.minMaxState === 0 && source.EmissionModule.rateOverDistance.scalar === 0
        && source.EmissionModule.m_Bursts.length === 1 && isViewBillboard(fields) && !fields.m_AllowRoll
        && fields.m_MaxParticleSize === .5 && (fields.m_SortMode === 0 || (fields.m_SortMode === 1
          && fields.m_UseCustomVertexStreams && fields.m_VertexStreams.join(',') === '0,3,4,32'
          && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 4 && source.UVModule.tilesY === 4
          && source.UVModule.animationType === 0 && source.UVModule.rowMode === 1 && source.UVModule.cycles === Math.fround(.0001)
          && source.UVModule.startFrame.minMaxState === 3 && source.UVModule.startFrame.minScalar === 0
          && source.UVModule.startFrame.scalar === .25 && source.UVModule.frameOverTime.minMaxState === 3
          && source.UVModule.frameOverTime.minScalar === 0 && source.UVModule.frameOverTime.scalar === Math.fround(.9999)));
      const phaseRollingNoise = damagePhase && source.moveWithTransform === 1 && source.ShapeModule.type === 10
        && source.NoiseModule.enabled && source.NoiseModule.quality === 2 && source.NoiseModule.separateAxes && source.NoiseModule.octaves === 2
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10;
      const phaseFixedLocalAtlasFlip = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.ShapeModule.type === 10
        && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.ForceModule.enabled && !source.NoiseModule.enabled
        && source.RotationModule.enabled && !source.RotationModule.separateAxes
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.timeMode === 0 && source.UVModule.animationType === 0
        && source.UVModule.tilesX === 2 && source.UVModule.tilesY === 2 && source.UVModule.cycles === 1
        && source.UVModule.frameOverTime.minMaxState === 0 && source.UVModule.frameOverTime.scalar === 0
        && source.UVModule.startFrame.minMaxState === 3 && source.UVModule.startFrame.minScalar === 0 && source.UVModule.startFrame.scalar === Math.fround(.9999)
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 2 && !fields.m_AllowRoll && fields.m_SortMode === 1
        && fields.m_MaxParticleSize === 10 && fields.m_Flip.x === 1 && !fields.m_Flip.y && !fields.m_Flip.z;
      const phaseMediumNoise = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && (isWorldMediumNoiseBillboard(source, fields) || isWorldShapeOnlyMediumCircleBillboard(source, fields));
      const phaseConeDistanceNoise = damagePhase && isWorldConeDistanceNoiseBillboard(source, fields);
      const phaseOriginDistanceStream = damagePhase && isWorldOriginDistanceStreamMesh(source, fields);
      const phaseHighAxesNoise = damagePhase && source.moveWithTransform === 1 && source.scalingMode === 0
        && !source.looping && source.ShapeModule.type === 10 && source.ShapeModule.enabled
        && source.NoiseModule.enabled && source.NoiseModule.quality === 2 && source.NoiseModule.octaves === 1
        && source.NoiseModule.separateAxes && !source.InitialModule.rotation3D && !source.InitialModule.size3D
        && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
        && isViewBillboard(fields) && !fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10;
      const phaseShapeOnlyDistanceSprite = damagePhase && isWorldShapeOnlyDistanceSprite(source, fields);
      const phaseShapeOnlyDistanceNoiseMesh = damagePhase && isWorldShapeOnlyDistanceNoiseMesh(source, fields);
      const phaseGridCustom = damagePhase && isWorldGridCustomStreamBillboard(source, fields);
      const phaseDualCustom = damagePhase && isWorldDualCustomBillboard(source, fields);
      const phaseDirectionalBillboard = damagePhase && source.moveWithTransform === 1 && source.ShapeModule.type === 10
        && source.ShapeModule.sphericalDirectionAmount === 1 && isViewBillboard(fields) && !fields.m_AllowRoll
        && fields.m_MaxParticleSize === 10 && fields.m_SortMode === 1 && fields.m_UseCustomVertexStreams
        && JSON.stringify(fields.m_VertexStreams) === '[0,3,4,8,21,5,24,34,38]';
      // The original phase PS__ON/PS_OFF pair controls this repeating burst sheet.
      const phaseLoopBurstSheet = damagePhase && source.moveWithTransform === 1 && source.scalingMode === 0
        && source.looping && !source.playOnAwake && !source.prewarm && !source.autoRandomSeed
        && source.ShapeModule.enabled && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 0
        && !source.InitialModule.size3D && !source.InitialModule.rotation3D
        && source.InitialModule.startSpeed.minMaxState === 0 && source.InitialModule.startSpeed.scalar === 0
        && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
        && !source.RotationBySpeedModule?.enabled && !source.TrailModule?.enabled && !source.ExternalForcesModule?.enabled
        && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
        && [source.VelocityModule.x, source.VelocityModule.y, source.VelocityModule.z].every(value => value.minMaxState === 2)
        && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverTime.scalar === 0
        && source.EmissionModule.rateOverDistance.minMaxState === 0 && source.EmissionModule.rateOverDistance.scalar === 0
        && source.EmissionModule.m_Bursts.length === 1 && source.EmissionModule.m_Bursts.every(burst => burst.time === 0
          && burst.cycleCount === 0 && burst.probability === 1 && burst.repeatInterval > 0
          && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0)
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.timeMode === 0
        && source.UVModule.animationType === 0 && source.UVModule.cycles === 1 && source.UVModule.uvChannelMask === -1
        && source.UVModule.tilesX === 2 && source.UVModule.tilesY === 3 && !source.UVModule.flipU && !source.UVModule.flipV
        && source.UVModule.startFrame.minMaxState === 3 && source.UVModule.startFrame.minScalar === 0 && source.UVModule.startFrame.scalar === .5
        && source.UVModule.frameOverTime.minMaxState === 0 && source.UVModule.frameOverTime.scalar === Math.fround(1 / 6)
        && isViewBillboard(fields) && !fields.m_AllowRoll && !fields.m_ApplyActiveColorSpace
        && fields.m_SortMode === 1 && fields.m_MinParticleSize === 0 && fields.m_MaxParticleSize === 10
        && fields.m_UseCustomVertexStreams && fields.m_VertexStreams.join(',') === '0,3,4,32';
      if (phaseLoopBurstSheet) phaseLoopBurstSheets.add(component.nodePath);
      const phaseControlledCircleView = phaseLoopBurstSheet || (damagePhase && (isWorldControlledCircleView(source, fields)
        || isWorldLoopingConeLocalBillboard(source, fields)));
      const phaseCircleOrbitStretch = damagePhase && isWorldCircleOrbitViewStretch(source, fields);
      const phaseShapeOnlyConeMesh = damagePhase && isWorldShapeOnlyConeVelocityMesh(source, fields);
      const worldStretch = damagePhase && source.moveWithTransform === 1 && source.ShapeModule.type === 10
        && fields.m_RenderMode === 1 && fields.m_RenderAlignment === 2 && fields.m_AllowRoll;
      // Some direct BASE effects keep their particles in world space while
      // their Circle emitter rotates with the effect.
      const directRotatingCircle = worldContract?.branch === 'fresh-base-world-v1'
        && worldContract.rotatingCircleEmitter === true
        && source.moveWithTransform === 1 && source.ShapeModule.type === 10 && source.scalingMode === 0
        && ((source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace)
          || (!source.VelocityModule.enabled && [1, 5].includes(fields.m_MaxParticleSize)))
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && !fields.m_AllowRoll;
      const directVelocityMesh = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.type === 10
        && !source.VelocityModule.enabled && fields.m_RenderMode === 4 && fields.m_RenderAlignment === 4;
      const directScalarWorldCircle = worldContract?.branch === 'fresh-base-world-v1' && worldContract.rotatingCircleEmitter === true
        && hasWorldCircleMeshRotation(source) && !source.NoiseModule.enabled && !source.RotationModule.enabled
        && !source.RotationBySpeedModule?.enabled && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1
        && fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 1
        && source.UVModule.enabled && source.UVModule.mode === 0
        && [1, 2].includes(source.UVModule.tilesX) && source.UVModule.tilesY === 2;
      const directEdgeBillboard = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.type === 12
        && source.InitialModule.size3D && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && !fields.m_AllowRoll;
      const directViewEdgeBillboard = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.type === 12
        && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.looping
        && isViewBillboard(fields) && !fields.m_AllowRoll;
      const directShapeOnlyEdgeBillboard = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 2 && source.ShapeModule.type === 12
        && !source.looping && !source.InitialModule.size3D && !source.InitialModule.rotation3D
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 2 && !fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10;
      const directEdgeLocalMesh = worldContract?.branch === 'fresh-base-world-v1' && hasWorldEdgeMeshRotation(source)
        && fields.m_RenderMode === 4 && fields.m_RenderAlignment === 2 && fields.m_AllowRoll
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === .5;
      const directWorldDebris = worldContract?.branch === 'fresh-base-world-v1' && isWorldDebrisBillboard(source, fields);
      const directCircleStretch = worldContract?.branch === 'fresh-base-world-v1' && isWorldCircleLengthStretch(source, fields);
      const fixedLengthScalarStretch = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && isWorldFixedLengthScalarStretch(source, fields);
      const phaseCircleOrbitBillboard = damagePhase && source.ShapeModule.type === 10 && !source.playOnAwake
        && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
        && source.VelocityModule.orbitalZ?.minMaxState === 3 && fields.m_MaxParticleSize === 2;
      const worldPhaseBillboard = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
        && source.ShapeModule.enabled && [10, 12].includes(source.ShapeModule.type) && !source.InitialModule.rotation3D
        && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled
        && !source.RotationBySpeedModule?.enabled
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesY === 2
        && [1, 2].includes(source.UVModule.tilesX) && source.UVModule.frameOverTime.minMaxState === 0
        && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 1 && !fields.m_AllowRoll
        && fields.m_SortMode === 1 && (fields.m_MaxParticleSize === 5 || phaseCircleOrbitBillboard)
        && !fields.m_ApplyActiveColorSpace;
      const directCurveViewCircle = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.type === 10 && !source.looping
        && source.EmissionModule.rateOverTime.minMaxState === 1 && source.EmissionModule.m_Bursts.length === 0
        && source.EmissionModule.rateOverDistance.minMaxState === 0 && source.EmissionModule.rateOverDistance.scalar === 0
        && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
        && !source.InitialModule.rotation3D && !source.InitialModule.size3D
        && isViewBillboard(fields) && !fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === .5;
      const directConeViewStretch = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.type === 4
        && !source.looping && (!source.InitialModule.size3D || source.ShapeModule.arc.mode === 2) && fields.m_RenderMode === 1
        && fields.m_RenderAlignment === 0 && (fields.m_AllowRoll || hasWorldConeRandomDirection(source))
        && (fields.m_VelocityScale ?? 0) > 0 && (fields.m_LengthScale ?? 0) > 0;
      const directRangeBurstCircle = worldContract?.branch === 'fresh-base-world-v1'
        && isViewBillboard(fields) && fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10
        && hasUnboundedWorldRangeBursts(source);
      onlyDirectEdgeBillboards &&= directEdgeBillboard;
      const localSpineEvent = source.moveWithTransform === 0 && localEnabled
        && catalog.localSpineParticleEvents?.includes(name);
      const phaseCircleProjectileTrail = damagePhase && distance && isWorldCircleProjectileTrail(source, fields)
        && (burstTargets.has(component.nodePath) || (source.looping && catalog.evaluators.some(evaluator =>
          inPrefab(evaluator.nodePath) && evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER'
          && evaluator.fields.ActionType === 0 && evaluator.fields.SeedType === 1
          && evaluator.targetPaths?.includes(component.nodePath))));
      const awakePathStream = awakePathBurstTargets.has(component.nodePath) && isViewBillboard(fields)
        && fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10
        && fields.m_UseCustomVertexStreams && fields.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38'
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.uvChannelMask === 1
        && source.UVModule.tilesX === 4 && source.UVModule.tilesY === 4;
      const phaseDistanceStreamBillboard = damagePhase && distance && source.scalingMode === 0 && !source.looping
        && !source.playOnAwake && source.ShapeModule.type === 10 && source.EmissionModule.rateOverDistance.minMaxState === 0
        && isWorldLocalStreamBillboard(source, fields);
      const phaseViewDistanceStretch = damagePhase && distance && source.moveWithTransform === 1 && source.scalingMode === 0
        && !source.looping && !source.playOnAwake && source.ShapeModule.enabled && source.ShapeModule.type === 10
        && source.ShapeModule.arc.mode === 0 && source.ShapeModule.arc.value === 360
        && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
        && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverTime.scalar === 0
        && source.EmissionModule.rateOverDistance.minMaxState === 0 && !source.EmissionModule.m_Bursts.length
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 1 && source.UVModule.tilesY === 2
        && source.UVModule.startFrame.minMaxState === 0 && source.UVModule.startFrame.scalar === 0
        && source.UVModule.frameOverTime.minMaxState === 3 && source.UVModule.frameOverTime.scalar === .5
        && fields.m_RenderMode === 1 && fields.m_RenderAlignment === 0 && !fields.m_AllowRoll && !fields.m_ApplyActiveColorSpace
        && fields.m_SortMode === 1 && fields.m_MaxParticleSize === .5 && fields.m_LengthScale === 2
        && fields.m_VelocityScale === Math.fround(.02) && fields.m_CameraVelocityScale === 0
        && fields.m_UseCustomVertexStreams && fields.m_VertexStreams.join(',') === '0,3,4,32';
      const phaseViewDistanceCone = damagePhase && distance && isWorldDistanceConeViewAtlas(source, fields);
      const spineEventDistance = (this.spineEvent && (isWorldRotatedSphereDistanceAtlas(source, fields)
        || isWorldOriginDistanceAxisSprite(source, fields) || isControlledShapeDistanceCircle(source, fields)))
        || phaseDistanceStreamBillboard || awakePathStream || phaseOriginDistanceStream || phaseConeDistanceNoise
        || phaseViewDistanceStretch || phaseViewDistanceCone
        || phaseCircleLocalMesh || phaseWorldForceBillboard || phaseLoopingDistanceBillboard
        || phaseCircleAtlas || phaseViewDistanceCircle || phaseControlledCircleView || phaseShapeOnlyDistanceSprite
        || phaseShapeOnlyDistanceNoiseMesh || (damagePhase && distance && isWorldShapeDistanceCircle(source, fields))
        || phaseCircleProjectileTrail || (damagePhase && distance && isWorldPrewarmedCircleDistanceBillboard(source, fields))
        || (distance && (isDirectDistanceBurstCircle(source, fields)
          || this.spineEvent && (isWorldDistanceCircleLengthStretch(source, fields) || isWorldAxisDistanceCircleLengthStretch(source, fields))));
      const freshLifetimeAtlasBillboard = worldContract?.branch === 'fresh-base-world-v1'
        && isWorldLifetimeAtlasBillboard(source, fields);
      const freshBoxBurstView = worldContract?.branch === 'fresh-base-world-v1' && isWorldBoxBurstView(source, fields);
      const freshViewCircleStream = worldContract?.branch === 'fresh-base-world-v1'
        && source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
        && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 0
        && !source.InitialModule.size3D && !source.InitialModule.rotation3D
        && source.EmissionModule.m_Bursts.length === 1 && source.EmissionModule.m_Bursts[0].cycleCount === 1
        && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.uvChannelMask === 1
        && source.UVModule.tilesX === 4 && source.UVModule.tilesY === 4
        && isViewBillboard(fields) && fields.m_AllowRoll && fields.m_SortMode === 1 && fields.m_MaxParticleSize === 10
        && fields.m_UseCustomVertexStreams && fields.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
      const freshAtlasBillboard = worldContract?.branch === 'fresh-base-world-v1'
        && (isWorldLocalAtlasBillboard(source, fields) || isWorldRectangleViewStreamAtlas(source, fields)
          || isWorldRadialRectangleBurstBillboard(source, fields)
          || (localEnabled && (isLocalCircleTrailBillboard(source, fields) || isLocalCircleRotationBurst(source, fields))));
      const phaseCircleCollision = damagePhase && !!component.particleCircleCollider && hasWorldParticleKillCollision(source);
      const phaseAlphaRectangleView = (damagePhase || this.spineEvent) && !!component.particleShapeMask
        && isWorldAlphaMaskedRectangleView(source, fields);
      const phaseForceSpriteViewMesh = damagePhase && isWorldForceSpriteViewMesh(source, fields);
      const repeatedViewAtlas = worldContract?.branch === 'fresh-base-world-v1' && isWorldViewRepeatedAtlas(source, fields);
      const localBoxAtlas = worldContract?.branch === 'fresh-base-world-v1' && isWorldBoxLocalScalarAtlas(source, fields);
      const localEllipseAtlas = worldContract?.branch === 'fresh-base-world-v1' && isWorldEllipseLocalAtlas(source, fields);
      const circleViewRotationAtlas = localEnabled && isLocalCircleViewRotationAtlas(source, fields);
      const circleOrbitalBurst = (damagePhase || worldContract?.branch === 'fresh-base-world-v1')
        && isWorldCircleLocalOrbitalBillboard(source, fields);
      const phaseEdgeCurveOrbitStretch = damagePhase && isWorldEdgeRepeatedCurveOrbitStretch(source, fields);
      const directCircleRadialBurst = worldContract?.branch === 'fresh-base-world-v1'
        && isWorldCircleRadialBurstBillboard(source, fields);
      const hasAnimatorScalars = this.particleAnimatorTracks.has(component.nodePath);
      const mode = ((damagePhase && isWorldHemisphereBurstBillboard(source, fields)) || hasAnimatorScalars || phaseEdgeCurveOrbitStretch || circleOrbitalBurst || directCircleRadialBurst || circleViewRotationAtlas || localEllipseAtlas || localBoxAtlas || repeatedViewAtlas || (damagePhase && (isWorldViewPaperMesh(source, fields) || isWorldEdgeGridLengthStretch(source, fields) || isWorldCircleHeadPivotStretch(source, fields))) || phaseAlphaRectangleView || phaseFixedLocalAtlasFlip || phaseForceSpriteViewMesh || phaseSphereDragStretch || fixedCircleStretch || freshBoxBurstView || freshLifetimeAtlasBillboard || freshAtlasBillboard || phaseCircleCollision || freshViewCircleStream
        || (worldContract?.branch === 'fresh-base-world-v1' && isWorldPointCircleHitBurst(source, fields))
        || phaseBoxDragBillboard || ((this.spineEvent || worldContract?.branch === 'fresh-base-world-v1') && isWorldCircleBurstAxes(source, fields))
        || (damagePhase && isWorldPlanarEdgeBurstLoopBillboard(source, fields))
        || (this.spineEvent && isWorldMediumNoiseStretch(source, fields))
        || (worldContract?.branch === 'fresh-base-world-v1'
          && (isWorldLocalCurveFixedGridBillboard(source, fields) || isWorldLocalAxisCircleVelocityStretch(source, fields)))) ? 'spine-event'
        : (birthTargets.has(component.nodePath) && !worldBirthTargets.has(component.nodePath)) || localEmitTargets.has(component.nodePath) ? 'external-local'
        : distanceEmitTargets.has(component.nodePath) && awakePathBurstTargets.has(component.nodePath) ? 'path-distance'
        : context.distanceEmission || distance ? spineEventDistance ? 'spine-event' : 'path-distance' : worldAlignedBurst ? 'world-aligned-burst'
        : (phaseLocalParticles && (isLocalCircleWorldBurstAtlas(source, fields) || isLocalCircleDissolveView(source, fields)
          || isLocalTumblingHalfAtlas(source, fields) || isLocalRectangleLoopBillboard(source, fields)))
          || (damagePhase && isWorldLoopingCircleSpriteDebris(source, fields))
          || this.spineEvent || burstTargets.has(component.nodePath) || localSpineEvent || worldRectangle || localBillboard || phaseLocalWorldGrid || phaseLocalCombinedStretch || phaseAlignedBillboard || phaseRollingNoise || phaseMediumNoise || phaseHighAxesNoise || phaseDirectionalBillboard
          || worldStretch || fixedLengthScalarStretch || worldPhaseBillboard
          || (worldContract?.branch === 'fresh-base-world-v1' && isWorldLocalScalarCircleRoll(source, fields))
          || phaseCircleOrbitStretch || phaseControlledCircleView || phaseShapeOnlyConeMesh
          || (damagePhase && isWorldLoopingCircleViewStretch(source, fields))
          || directRotatingCircle || directVelocityMesh || directEdgeBillboard || directConeViewStretch
          || (damagePhase && hasWorldConeRandomDirection(source) && fields.m_RenderMode === 1 && fields.m_RenderAlignment === 0)
          || (damagePhase && isWorldCircleViewShortCycleAtlas(source, fields))
          || directCircleStretch || phaseWorldForceBillboard || directScalarWorldCircle || directCurveViewCircle || phaseViewCircleBurst || directRangeBurstCircle || phaseRotationMesh || phaseLocalViewEdgeMesh || phaseLocalMeshEdgePingPong
          || (damagePhase && (isWorldCircleTwoCurveHalfAtlas(source, fields) || isWorldEdgeRadiusLoopBillboard(source, fields)
            || isWorldPlanarEdgeRadiusPingPongView(source, fields)))
          || phaseWorldRectangleMesh || phaseTumblingView || phaseLocalJitterBillboard || phaseViewCircleBurstSpread || phaseViewPlanarShape || phaseViewRepeatedCircle || phaseWorldCurveBillboard || phaseCircleLocalMesh || phaseSingleSprite || directLifetimeAxesBillboard || phaseWorldCircleRoll || directViewEdgeBillboard || directShapeOnlyEdgeBillboard
          || directEdgeLocalMesh || directWorldDebris || phaseBoxVelocityMesh || phaseDualCustom || phaseGridCustom || phaseShapeOnlyDistanceSprite
          || phaseCircleAtlas || freshBaseLocalStreamMesh
          || (worldContract?.branch === 'fresh-base-world-v1' && isWorldViewCircleSpriteSequence(source, fields, component.particleSprite)) ? 'spine-event'
          : isViewBillboard(fields) ? 'view-billboard' : undefined;
      let shapeMask: CharacterWorldParticleShapeMask | undefined;
      const mask = component.particleShapeMask ?? component.particleShapeRedMask;
      if (mask) {
        const { sourceId, width, height } = mask;
        const binding = component.references.find(ref => ref.resolved && ref.field === 'ShapeModule.m_Texture');
        const rgbMatchesAlpha = 'rgbMatchesAlpha' in mask && mask.rgbMatchesAlpha === true;
        const supported = 'red' in mask ? burstTargets.has(component.nodePath) && hasExternalWorldMaskedRectangle(source)
          : rgbMatchesAlpha ? damagePhase && isWorldGrayscaleRectangleStream(source, fields) : phaseWorldRectangleMesh || phaseAlphaRectangleView;
        if (!supported || !binding || sourceId !== `${binding.cab.toLowerCase()}:${binding.pathId}`
          || ![width, height].every(length => Number.isSafeInteger(length) && length > 0))
          throw new Error('Missing original World Rectangle texture binding');
        const pixels = Uint8Array.from(atob('red' in mask ? mask.red : mask.alpha), char => char.charCodeAt(0));
        if (pixels.length !== width * height) throw new Error('Invalid World Rectangle texture alpha');
        shapeMask = { width, height, alpha: pixels, ...(rgbMatchesAlpha ? { rgbMatchesAlpha: true } : {}) };
      }
      const emptyCollisionLayer = component.particleEmptyCollisionLayer;
      if (emptyCollisionLayer !== undefined) {
        const collision = source.CollisionModule;
        if (!(phaseLocalWorldGrid || (this.spineEvent && isWorldEmptyCollisionLoopView(source, fields))
          || (damagePhase && worldPhaseBillboard && hasWorldEmptyCollisionStationaryCircle(source))) || !Number.isInteger(emptyCollisionLayer) || emptyCollisionLayer < 0 || emptyCollisionLayer > 31
          || !collision?.enabled || (collision.collidesWith.m_Bits >>> 0) !== 2 ** emptyCollisionLayer
          || component.references.some(ref => ref.resolved && ref.field.startsWith('CollisionModule.'))
          || catalog.otherComponents.some(row => inPrefab(row.nodePath) && /Collider2D$/.test(row.type)))
          throw new Error('Unsupported empty particle collision layer binding');
      }
      let localKillCircleRadius: number | undefined;
      let worldCollision: CharacterSpineWorldParticleCollision | undefined;
      if (component.particleCircleCollider) {
        const { sourceId, layer } = component.particleCircleCollider;
        const collider = catalog.otherComponents.find(row => row.id === sourceId && row.type === 'CircleCollider2D');
        const colliderNode = catalog.nodes.find(node => node.path === collider?.nodePath);
        const systemNode = catalog.nodes.find(node => node.path === component.nodePath);
        const radius = collider?.fields.m_Radius;
        const offset = collider?.fields.m_Offset as { x: number; y: number } | undefined;
        const parentCircle = (localSpineEvent || this.spineEvent || damagePhase) && isLocalAwakeMinSpeedCircleKill(source, fields)
          && colliderNode?.path === systemNode?.parentPath;
        const inwardCircle = this.spineEvent && isLocalInwardCircleDebris(source, fields);
        if (!colliderNode || !systemNode || !inPrefab(colliderNode.path)
          || !colliderNode.activeSelf || collider?.fields.m_Enabled !== 1 || collider.fields.m_IsTrigger !== false
          || offset?.x !== 0 || offset.y !== 0 || typeof radius !== 'number' || !Number.isFinite(radius) || !(radius > 0)
          || !Number.isInteger(layer) || layer < 0 || layer > 31 || source.CollisionModule?.collidesWith.m_Bits !== 2 ** layer)
          throw new Error('Unsupported original particle CircleCollider2D binding');
        const sibling = colliderNode.parentPath === systemNode.parentPath;
        if ((this.spineEvent || phaseCircleCollision) && hasWorldParticleKillCollision(source) && sibling) {
          worldCollision = new CharacterSpineWorldParticleCircleCollision(colliderNode.path, radius, source.CollisionModule!.radiusScale);
        } else {
          const systemParent = catalog.nodes.find(node => node.path === systemNode.parentPath);
          const ancestorCircle = this.spineEvent && phaseLocalCombinedStretch && hasLocalInwardCircleKillStretch(source)
            && systemParent?.activeSelf && systemParent.parentPath === colliderNode.parentPath
            && systemParent.localPosition.every(value => value === 0)
            && systemParent.localRotation.every((value, axis) => value === (axis === 3 ? 1 : 0))
            && systemParent.localScale.every(value => value === 1);
          if ((!phaseLocalCombinedStretch && !parentCircle && !inwardCircle) || (!parentCircle && !sibling && !ancestorCircle)
            || [colliderNode, systemNode].some(node => node.localPosition.some(value => value !== 0)
              || node.localRotation.some((value, axis) => value !== (axis === 3 ? 1 : 0))
              || !(node.localScale[0] > 0) || node.localScale[0] !== node.localScale[1]))
            throw new Error('Unsupported original Local particle CircleCollider2D binding');
          localKillCircleRadius = radius * (parentCircle ? 1 : colliderNode.localScale[0]) / systemNode.localScale[0];
        }
      }
      if (component.particleBoxCollider) {
        const { sourceId, layer } = component.particleBoxCollider;
        const collider = catalog.otherComponents.find(row => row.id === sourceId && row.type === 'BoxCollider2D');
        const colliderNode = catalog.nodes.find(node => node.path === collider?.nodePath);
        const systemNode = catalog.nodes.find(node => node.path === component.nodePath);
        const size = collider?.fields.m_Size as { x: number; y: number } | undefined;
        const offset = collider?.fields.m_Offset as { x: number; y: number } | undefined;
        if (component.particleCircleCollider || !this.spineEvent || !hasWorldParticleKillCollision(source)
          || !colliderNode || !systemNode || !inPrefab(colliderNode.path) || colliderNode.parentPath !== systemNode.parentPath
          || !colliderNode.activeSelf || collider?.fields.m_Enabled !== 1 || collider.fields.m_IsTrigger !== false
          || collider.fields.m_EdgeRadius !== 0 || collider.fields.m_AutoTiling !== false
          || offset?.x !== 0 || offset.y !== 0 || !size || !(size.x > 0) || !(size.y > 0)
          || !Number.isFinite(size.x) || !Number.isFinite(size.y)
          || !Number.isInteger(layer) || layer < 0 || layer > 31 || source.CollisionModule?.collidesWith.m_Bits !== 2 ** layer)
          throw new Error('Unsupported original World particle BoxCollider2D binding');
        worldCollision = new CharacterSpineWorldParticleBoxCollision(colliderNode.path, size.x, size.y, source.CollisionModule!.radiusScale);
      }
      const shapeMesh = component.particleShapeMesh;
      if (shapeMesh) {
        const reference = component.references.find(row => row.resolved && row.field === 'ShapeModule.m_Mesh');
        if (!reference || shapeMesh.sourceId !== `${reference.cab.toLowerCase()}:${reference.pathId}` || source.ShapeModule.type !== 6)
          throw new Error('Missing original particle Shape Mesh binding');
      }
      let staticPhysics: CharacterSpineStaticParticlePhysics | undefined;
      if(component.particleStaticPhysics){
        const {forceSourceId,colliderSourceId,colliderLayer}=component.particleStaticPhysics;
        const field=catalog.otherComponents.find(row=>row.id===forceSourceId&&row.type==='ParticleSystemForceField');
        const collider=catalog.otherComponents.find(row=>row.id===colliderSourceId&&row.type==='CapsuleCollider2D');
        const p=field?.fields.m_Parameters as {m_Shape:number;m_StartRange:number;m_EndRange:number;m_GravityFocus:number;m_GravityCurve:CharacterStaticParticlePhysicsSource['gravity'];[key:string]:unknown}|undefined;
        const reference=component.references.find(ref=>ref.resolved&&ref.field==='ExternalForcesModule.influenceList[0]');
        const collision=source.CollisionModule;
        if(!context.staticWorldEmission||!field||!collider||!p||!reference||reference.cab.toLowerCase()+':'+reference.pathId!==field.id
          ||!inPrefab(field.nodePath)||!inPrefab(collider.nodePath)||field.fields.m_Enabled!==1||collider.fields.m_Enabled!==1
          ||p.m_Shape!==0||p.m_StartRange!==0||p.m_GravityFocus!==0||collider.fields.m_Direction!==0||collider.fields.m_IsTrigger!==false
          ||(p.m_VectorField as {m_PathID:string})?.m_PathID!=='0'
          ||(p.m_RotationRandomness as {x:number;y:number})?.x!==0||(p.m_RotationRandomness as {x:number;y:number})?.y!==0
          ||collision?.collisionMessages||collision?.interiorCollisions!==true||collision?.colliderForce
          ||source.ExternalForcesModule?.influenceFilter!==1||source.ExternalForcesModule.influenceList.length!==1
          ||source.ExternalForcesModule.multiplierCurve.minMaxState!==0||!collision?.enabled||collision.type!==1||collision.collisionMode!==1
          ||collision.quality!==0||collision.m_Bounce.scalar!==0||collision.m_Bounce.minMaxState!==0||collision.m_EnergyLossOnCollision.scalar!==1
          ||collision.m_EnergyLossOnCollision.minMaxState!==0||collision.m_Dampen.minMaxState!==0||collision.collidesWith.m_Bits!==2**colliderLayer)
          throw new Error('Unsupported original static particle force/capsule binding');
        for(const name of ['m_DirectionCurveX','m_DirectionCurveY','m_DirectionCurveZ','m_RotationSpeedCurve','m_RotationAttractionCurve','m_DragCurve']){
          const value=p[name] as {minMaxState:number;scalar:number};if(value.minMaxState!==0||value.scalar!==0)throw new Error('Unsupported static Sphere force channel');
        }
        staticPhysics=new CharacterSpineStaticParticlePhysics({forceId:field.id,colliderId:collider.id,forcePath:field.nodePath,colliderPath:collider.nodePath,
          gravity:p.m_GravityCurve,range:p.m_EndRange,multiplier:source.ExternalForcesModule.multiplierCurve.scalar,
          offset:collider.fields.m_Offset as {x:number;y:number},size:collider.fields.m_Size as {x:number;y:number},radiusScale:collision.radiusScale,dampen:collision.m_Dampen.scalar});
      }
      let sphereDrag: CharacterSpineSphereDragField | undefined;
      if (source.ExternalForcesModule?.enabled && !staticPhysics && source.ExternalForcesModule.influenceFilter === 1
        && source.ExternalForcesModule.influenceList.length === 1) {
        const ref=component.references.find(r=>r.resolved&&r.field==='ExternalForcesModule.influenceList[0]');
        const field=ref&&catalog.otherComponents.find(r=>r.id===ref.cab.toLowerCase()+':'+ref.pathId&&r.type==='ParticleSystemForceField');
        const parameters=field?.fields.m_Parameters as CharacterSphereDragSource['parameters']|undefined;
        if ((parameters?.m_Shape === 0 || (phaseBoxDragBillboard && parameters?.m_Shape === 3))
          && parameters.m_DragCurve.scalar !== 0) {
          const allowed = parameters.m_Shape === 3 ? phaseBoxDragBillboard : this.spineEvent || phaseSphereDragStretch;
          if(!allowed||!field||field.fields.m_Enabled!==1||!inPrefab(field.nodePath)
            ||source.ExternalForcesModule.multiplierCurve.minMaxState!==0)
            throw new Error('Missing original particle drag influence-list binding');
          sphereDrag=new CharacterSpineSphereDragField({sourceId:field.id,forcePath:field.nodePath,parameters,
            multiplier:source.ExternalForcesModule.multiplierCurve.scalar});
        }
      }
      // Lower scopes may have an external field even with an empty source list
      // when Unity is in layer-mask mode. Require this isolated profile to have none.
      const emptyWorldLoopForceMask = this.spineEvent && hasWorldLoopingNoiseSprite(source)
        && !!component.particleSprite && !component.particleSprite.frameRects
        && !catalog.otherComponents.some(row => row.type === 'ParticleSystemForceField')
        && !component.references.some(ref => ref.resolved && ref.field.startsWith('ExternalForcesModule.'));
      let forceField: CharacterCylinderForceBinding | undefined;
      if (source.ExternalForcesModule?.enabled && !staticPhysics && !sphereDrag && !emptyWorldLoopForceMask
        && !(worldBirthTargets.has(component.nodePath) && hasEmptyBirthForceList(source))
        && !(this.spineEvent && hasWorldEdgeNullForceBursts(source)
          && !component.references.some(ref => ref.resolved && ref.field.startsWith('ExternalForcesModule.')))) {
        const reference=component.references.find(ref=>ref.resolved&&ref.field==='ExternalForcesModule.influenceList[0]');
        const field=reference&&catalog.otherComponents.find(row=>row.id===reference.cab.toLowerCase()+':'+reference.pathId&&row.type==='ParticleSystemForceField');
        const node=field&&catalog.nodes.find(row=>row.path===field.nodePath), system=catalog.nodes.find(row=>row.path===component.nodePath);
        if (!hasCylinderForceConeVolume(source)||!reference||!field||!node||!system||field.fields.m_Enabled!==1
          ||!node.activeSelf||node.parentPath!==system.parentPath
          ||system.localPosition.some(value=>value!==0)||system.localScale.some(value=>value!==1)
          ||system.localRotation.some((value,i)=>value!==(i===3?1:0))
          ||catalog.evaluators.some(row=>row.nodePath===node.path||row.targetPath===node.path||row.targetPaths?.includes(node.path)))
          throw new Error('Unsupported original Cylinder influence-list binding');
        forceField={sourceId:field.id,localPosition:node.localPosition,localRotation:node.localRotation,localScale:node.localScale,
          parameters:field.fields.m_Parameters as CharacterCylinderForceBinding['parameters']};
      }
      this.ports.set(component.nodePath, new WorldParticleControl(component.id, source, context.gravity, mode, shapeMask, localKillCircleRadius, shapeMesh, forceField, staticPhysics, worldBirthTargets.has(component.nodePath), distanceEmitTargets.has(component.nodePath), sphereDrag, emptyCollisionLayer !== undefined, worldCollision, awakePathBurstTargets.has(component.nodePath), hasAnimatorScalars));
      const mesh = renderer.particleMesh ? catalog.geometries?.[renderer.particleMesh] : undefined;
      if (fields.m_RenderMode === 4 && (!mesh || mesh.colors || mesh.uv.length !== mesh.positions.length))
        throw new Error('Missing supported original particle mesh');
      this.renderers.set(component.nodePath, { fields, mesh, sprite: component.particleSprite, worldAlignedBurst });
    }
    for (const { parentPath, targetPath } of this.worldBirthSubEmitters) {
      const parent = this.ports.get(parentPath)!;
      parent.worldBirthChildren.push(this.ports.get(targetPath)!);
    }
    for (const action of catalog.otherComponents.filter(row => inPrefab(row.nodePath)
      && (localEmitTargets.has(row.nodePath) || movingBurstTargets.has(row.nodePath) || (burstTargets.has(row.nodePath)
        && !distanceEmitTargets.has(row.nodePath) && !catalog.evaluators.some(evaluator => inPrefab(evaluator.nodePath)
          && evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' && evaluator.targetPaths?.includes(row.nodePath))))
      && row.type === 'NKC_FX_PARTICLE_SYSTEM_STOP_ACTION')) {
      const port = this.ports.get(action.nodePath);
      if (!port || port.source.stopAction !== 3
        || action.fields.m_Enabled !== 1 || action.fields.EnableReseed !== 1 || action.fields.IsRandomSeed !== 0)
        throw new Error('Unsupported original FXM emit StopAction');
      // Emit.SetRandomValue is empty. The source component's private seed stays
      // zero until assigned by a separate renderer controller.
      port.seedAfterStop = 0;
    }
    for (const group of catalog.otherComponents.filter(row => inPrefab(row.nodePath) && row.type === 'NKC_FX_PTC_SELECTED_SEED')) {
      const { m_Enabled, UseRandomSeed, m_Seeds, m_PS } = group.fields;
      if (!m_Enabled) continue;
      const localSpineReseed = !!((context.reseedCache || worldContract?.branch === 'fresh-base-world-v1')
        && localEnabled && catalog.localSpineParticleEvents?.includes(name));
      const worldTargets = group.references.filter(ref => ref.resolved && /^m_PS\[\d+\]$/.test(ref.field))
        .map(ref => systemsById.get(ref.cab.toLowerCase() + ':' + ref.pathId));
      const worldSpineReseed = !!context.reseedCache && this.spineEvent && worldTargets.length > 0
        && worldTargets.every(system => {
          const port = system && this.ports.get(system.nodePath);
          return port?.playOnAwake && port.source.moveWithTransform === 1
            && (port.forceField || hasWorldShapeOnlyCircleVelocityMesh(port.source)
              || isWorldMaskedRectangleVelocityMesh(port.source, this.renderers.get(system!.nodePath)!.fields));
        });
      const controlledLocalReseed = !!context.reseedCache && this.spineEvent && localEnabled && worldTargets.length === 2
        && worldTargets.every(system => {
          if (!system || !system.nodePath.startsWith(group.nodePath + '/')) return false;
          const port = this.ports.get(system.nodePath), renderer = this.renderers.get(system.nodePath);
          return !!port && !!renderer && port.mode === 'spine-event' && isLocalControlledRectangleAxisSize(port.source, renderer.fields);
        })
        && catalog.evaluators.some(evaluator => evaluator.nodePath === group.nodePath
          && evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' && evaluator.fields.ActionType === 0
          && evaluator.fields.StartTime === 0 && evaluator.fields.SeedType === 0
          && evaluator.targetPaths?.length === worldTargets.length
          && worldTargets.every(system => evaluator.targetPaths?.includes(system!.nodePath)));
      if ((!damagePhase && !localSpineReseed && !worldSpineReseed && !controlledLocalReseed) || UseRandomSeed !== 1 || !Array.isArray(m_Seeds) || m_Seeds.length
        || !Array.isArray(m_PS) || !m_PS.length)
        throw new Error('Unsupported source particle reseed group');
      const ports = m_PS.map((_, index) => {
        const ref = group.references.find(ref => ref.resolved && ref.field === `m_PS[${index}]`);
        const system = ref && systemsById.get(`${ref.cab.toLowerCase()}:${ref.pathId}`);
        const port = system && this.ports.get(system.nodePath);
        if (!port || !system.nodePath.startsWith(group.nodePath + '/')
          || (localSpineReseed && !worldSpineReseed && (!port.playOnAwake || port.source.moveWithTransform !== 0)))
          throw new Error('Missing original particle reseed target');
        return port;
      });
      const cachedSeed = context.reseedCache?.get(group.id);
      if (cachedSeed !== undefined) for (const port of ports) {
        port.setUseAutoRandomSeed(false);
        port.setRandomSeed(cachedSeed);
      }
      this.reseedGroups.push({ id: group.id, path: group.nodePath, ports, active: true });
    }
    this.usesViewBillboards = this.renderers.size > 0 && [...this.renderers.values()].every(({ fields }) => isViewBillboard(fields));
    this.usesWorldHierarchyScale = onlyDirectEdgeBillboards || (damagePhase && this.ports.size > 0
      && [...this.ports].every(([path, port]) => {
        if (port.mode === 'spine-event') return true;
        const { fields } = this.renderers.get(path)!;
        // Paths advancing an existing World Circle stream already transform its
        // emission and Local-aligned draw basis through the moving phase root.
        const source = port.source, emission = source.EmissionModule;
        return port.mode === 'path-distance' && source.moveWithTransform === 1 && source.scalingMode === 0
          && source.ShapeModule.enabled && source.ShapeModule.type === 10 && source.looping && !source.playOnAwake
          && fields.m_RenderMode === 0 && fields.m_RenderAlignment === 2 && fields.m_AllowRoll
          && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar === 0
          && emission.rateOverDistance.minMaxState === 0 && emission.rateOverDistance.scalar > 0
          && emission.m_Bursts.length === 0;
      }));
    // Each path already accepts a planar owner rotation on its own. Mixing
    // Local burst billboards with the authored World distance View emitter
    // must retain that same placement, including the airborne firing angle.
    const mixedLocalDistanceCircle = damagePhase && localEnabled
      && [...this.ports.values()].some(port => port.source.moveWithTransform === 0)
      && [...this.ports.values()].some(port => port.source.moveWithTransform === 1)
      && [...this.ports].every(([path, port]) => {
        const source = port.source, { fields } = this.renderers.get(path)!;
        if (source.scalingMode !== 0 || !source.ShapeModule.enabled || source.ShapeModule.type !== 10
          || source.InitialModule.size3D || source.InitialModule.rotation3D || fields.m_RenderMode !== 0
          || fields.m_MaxParticleSize !== 10) return false;
        if (source.moveWithTransform === 0) return fields.m_RenderAlignment === 2 && !fields.m_AllowRoll && fields.m_SortMode === 1;
        return isWorldGridCustomStreamBillboard(source, fields)
          || (isViewBillboard(fields) && !fields.m_AllowRoll && fields.m_SortMode === 1
            && source.EmissionModule.rateOverTime.minMaxState === 0
            && source.EmissionModule.rateOverTime.scalar === 0 && !source.EmissionModule.m_Bursts.length
            && source.EmissionModule.rateOverDistance.minMaxState === 0 && source.EmissionModule.rateOverDistance.scalar > 0);
      });
    // Local particles and the original World streams can share a rotated phase root.
    const mixedLocalWorldStream = damagePhase && localEnabled && [...this.ports].every(([path, port]) => {
      const { fields } = this.renderers.get(path)!;
      return port.source.moveWithTransform === 0 || isWorldPlanarRampBurstBillboard(port.source, fields)
        || (hasWorldCirclePaperDistance(port.source)
          && (isWorldCircleLocalRoll(port.source, fields) || isWorldCircleMeshAtlas(port.source, fields)));
    });
    this.allowsPlanarDamageRoot = damagePhase && this.usesWorldHierarchyScale
      && (mixedLocalDistanceCircle || mixedLocalWorldStream || [...this.ports].every(([path, port]) => {
        const { fields } = this.renderers.get(path)!;
        return isWorldLoopingRadialCircleView(port.source, fields)
          || isWorldParticleRotationMesh(port.source, fields)
          || isWorldConeDistanceNoiseBillboard(port.source, fields)
          || isWorldOriginDistanceStreamMesh(port.source, fields)
          || isWorldShapeOnlyDistanceNoiseMesh(port.source, fields)
          || isWorldShapeOnlyDistanceSprite(port.source, fields)
          || isWorldShapeDistanceCircle(port.source, fields)
          || (phaseLocalParticles && port.mode === 'spine-event' && fields.m_RenderAlignment === 2
            && isLocalCircleWorldBurstAtlas(port.source, fields))
          || isLoopingWorldTumblingHalfAtlas(port.source, fields)
          || (hasWorldConeRandomDirection(port.source) && fields.m_RenderMode === 1 && fields.m_RenderAlignment === 0)
          || port.source.moveWithTransform === 1 && (port.source.ShapeModule.type === 10 || isWorldDualCustomBillboard(port.source, fields)) && fields.m_RenderMode === 0
          && (fields.m_RenderAlignment === 2 || (fields.m_RenderAlignment === 1
            && (hasWorldLifetimeRotationCurves(port.source) || isWorldMediumNoiseBillboard(port.source, fields)
              || isLoopingDistanceBillboard(port.source, fields))));
      }));
    this.localSpace = localEnabled && [...this.ports.values()].every(port => port.source.moveWithTransform === 0);
    this.localDistanceEmitters = (catalog.localDistanceEmitters?.[name] ?? []).map(source => {
      const player = catalog.players.find(row => row.id === source.playerId);
      const layer = catalog.animators.find(row => row.id === source.animatorId)?.layers.find(row => row.layer === source.rate.layer);
      if (!this.localSpace || !inPrefab(source.rate.targetPath) || !player || !inPrefab(player.nodePath)
        || !layer || layer.speed !== 1 || layer.length !== source.rate.stopTime || layer.loop !== source.rate.loopTime
        || !source.targets.length || source.targets.some(path => !this.ports.has(path)))
        throw new Error('Missing source local distance-emitter binding');
      return { source, mileage: 0 };
    });
    const independentAwakePair = (parent: string, child: string) => {
      const maskedWorldPair = (damagePhase || this.spineEvent) && [parent, child].every(path => {
        const source = this.ports.get(path)!.source;
        const record = systems.find(row => row.nodePath === path)!;
        return (damagePhase ? hasWorldMaskedRectangleAwake(source)
          : (isWorldMaskedRectangleLocalMesh(source, this.renderers.get(path)!.fields)
            || isWorldMaskedRectangleVelocityMesh(source, this.renderers.get(path)!.fields))) && !!record.particleShapeMask
          && record.particleShapeMask.sourceId === systems.find(row => row.nodePath === parent)!.particleShapeMask?.sourceId;
      });
      if (maskedWorldPair) return !catalog.evaluators.some(row => inPrefab(row.nodePath)
        && ['NKC_FXM_PARTICLE_SYSTEM_RENDERER', 'NKC_FXM_PARTICLE_SYSTEM_EMIT'].includes(row.type)
        && row.targetPaths?.some(target => target && [parent, child].some(path => path === target || path.startsWith(target + '/'))));
      const localSpinePair = this.localSpace && catalog.localSpineParticleEvents?.includes(name);
      const animatorLocalPair = localEnabled && context.endsWithAnimator === true;
      if (!localSpinePair && !animatorLocalPair) return false;
      for (const path of [parent, child]) {
        const source = this.ports.get(path)!.source;
        const record = systems.find(row => row.nodePath === path)!;
        if (source.moveWithTransform !== 0 || source.playOnAwake !== true || source.looping
          || source.SubModule?.enabled || source.ShapeModule.enabled || record.fields.stopAction !== 0
          || source.InitialModule.startSpeed.minMaxState !== 0 || source.InitialModule.startSpeed.scalar !== 0) return false;
        if (!localSpinePair) {
          const renderer = this.renderers.get(path)!.fields;
          if (!isLocalAwakeStreamMesh(source, renderer)) return false;
        }
      }
      return !catalog.evaluators.some(row => row.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' && inPrefab(row.nodePath)
        && row.targetPaths?.some(target => target && [parent, child].some(path => path === target || path.startsWith(`${target}/`))));
    };
    for (const path of this.ports.keys()) if ([...this.ports.keys()]
      .some(child => child.startsWith(`${path}/`) && birthTargets.get(child) !== path && !independentAwakePair(path, child)))
      throw new Error('Descendant particle control ordering requires native verification');
    const controllers = new Map<string, CharacterSpineParticleController>();
    for (const evaluator of catalog.evaluators.filter(row => inPrefab(row.nodePath) && row.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER')) {
      const seedType = evaluator.fields.SeedType;
      const authoredDirectSeeds = worldContract?.branch === 'fresh-base-world-v1'
        && evaluator.targetPaths?.every(path => path !== null && (this.ports.get(path)?.mode === 'view-billboard'
          || (this.ports.get(path)?.mode === 'spine-event'
            && (isWorldDebrisBillboard(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldLifetimeAtlasBillboard(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldLocalStreamBillboard(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldBoxLocalScalarAtlas(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldCircleRadialBurstBillboard(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldEllipseLocalAtlas(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldLocalScalarCircleRoll(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldLocalCurveFixedGridBillboard(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldLocalAxisCircleVelocityStretch(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldLocalForceCircleBurst(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isDirectDistanceBurstCircle(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isWorldCircleFixedLengthPlanarStretch(this.ports.get(path)!.source, this.renderers.get(path)!.fields)
              || isLocalConeWorldBillboard(this.ports.get(path)!.source, this.renderers.get(path)!.fields)))
          || (this.ports.get(path)?.mode === 'world-aligned-burst' && this.renderers.get(path)?.fields.m_RenderMode === 1)
          || (this.ports.get(path)?.mode === 'spine-event' && hasWorldEdgeMeshRotation(this.ports.get(path)!.source)
            && this.renderers.get(path)?.fields.m_RenderMode === 4 && this.renderers.get(path)?.fields.m_RenderAlignment === 2)
          || (this.ports.get(path)?.mode === 'spine-event' && this.ports.get(path)?.source.moveWithTransform === 1
            && this.ports.get(path)?.source.ShapeModule.type === 10 && this.ports.get(path)?.source.scalingMode === 0
            && !this.ports.get(path)?.source.InitialModule.size3D && !this.ports.get(path)?.source.InitialModule.rotation3D
            && this.renderers.get(path)?.fields.m_RenderMode === 0 && this.renderers.get(path)?.fields.m_RenderAlignment === 2
            && this.renderers.get(path)?.fields.m_AllowRoll && this.renderers.get(path)?.fields.m_MaxParticleSize === 10)));
      const fixedPhaseSeed = damagePhase && seedType === 4 && evaluator.fields.ActionType === 0
        && Array.isArray(evaluator.fields.Seed) && evaluator.fields.Seed.length === 1
        && evaluator.targetPaths?.every(path => {
          const port = path && this.ports.get(path);
          const renderer = path && this.renderers.get(path)?.fields;
          return port && renderer && port.mode === 'spine-event' && hasWorldConstantMediumNoiseBurst(port.source)
            && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll;
        });
      const validSeed = fixedPhaseSeed || seedType === 1 || seedType === 2 || seedType === 3
        || (seedType === 0 && (this.localSpace || this.spineEvent || authoredDirectSeeds || worldContract?.branch === 'damage-phase-world-v1'));
      const action = evaluator.fields.ActionType;
      const stopsManualBursts = damagePhase && action === 3 && seedType === 0 && evaluator.targetPaths?.every(path => {
        const port = path && this.ports.get(path);
        const renderer = path && this.renderers.get(path);
        return port && renderer && burstTargets.has(path) && isWorldLocalCurveFixedGridBillboard(port.source, renderer.fields);
      });
      const validAction = action === 0 || stopsManualBursts || (this.spineEvent && (action === 1
        || (action === 3 && seedType === 1)
        || (action === 2 && evaluator.targetPaths?.every(path => {
          const port = path ? this.ports.get(path) : undefined;
          return port?.source.looping || (port?.mode === 'spine-event' && seedType === 1
            && !port.source.playOnAwake && !port.source.prewarm
            && (port.source.ShapeModule.type === 10 || hasWorldEllipticConeYOrbit(port.source)));
        }))))
        || ((action === 1 || (action === 2 && damagePhase)) && evaluator.targetPaths?.every(path => {
          const port = path ? this.ports.get(path) : undefined;
          return port?.mode === 'path-distance' || (port?.source.moveWithTransform === 0 && port.source.looping)
            || (port?.mode === 'spine-event' && action === 1 && seedType === 1
              && isLocalPlanarNoiseStretch(port.source, this.renderers.get(path!)!.fields))
            || (port?.mode === 'spine-event' && damagePhase && (action === 2
              || (seedType === 1 && (hasLoopingCircleDistanceBursts(port.source) || hasWorldCirclePaperDistance(port.source)
                || isWorldLoopingCircleSpriteDebris(port.source, this.renderers.get(path!)!.fields)
                || (burstTargets.has(path!) && isWorldShapeOnlyMediumCircleBillboard(port.source, this.renderers.get(path!)!.fields))))
              || (seedType === 0 && (phaseLoopBurstSheets.has(path!)
                || isWorldLoopingConeLocalBillboard(port.source, this.renderers.get(path!)!.fields)
                || isWorldConeDistanceNoiseBillboard(port.source, this.renderers.get(path!)!.fields)
                || isWorldDistanceConeViewAtlas(port.source, this.renderers.get(path!)!.fields)
                || isWorldOriginDistanceStreamMesh(port.source, this.renderers.get(path!)!.fields)
                || isLoopingDistanceBillboard(port.source, this.renderers.get(path!)!.fields)))
              || (seedType === 0 && (isWorldLoopingRampStream(port.source, this.renderers.get(path!)!.fields)
                || (burstTargets.has(path!) && (hasWorldExternalLoopingCircleVelocityMesh(port.source)
                  || hasWorldExternalLoopingBoxBillboard(port.source)))))
              || (seedType === 2 && isWorldControlledCircleView(port.source, this.renderers.get(path!)!.fields))));
        }));
      if (!validAction || !validSeed || !evaluator.targetPaths?.length)
        throw new Error('Unverified World particle controller playback branch');
      controllers.set(evaluator.id, new CharacterSpineParticleController(evaluator.fields as unknown as CharacterParticleControllerSource,
        evaluator.targetPaths.map(path => {
          const childPath = path && localInertParentChildren.get(path);
          const child = childPath && this.ports.get(childPath);
          if (child) return {
            // The original parent has no particles or renderer output. Preserve
            // its Seed0 operations on the parent and forward only child-inclusive calls.
            isStopped: true, isEmitting: false,
            stop: (_withChildren, clear) => child.stop(true, clear),
            play: () => child.playFromInertParent(),
            setUseAutoRandomSeed: () => {}, setPlayOnAwake: () => {}, setRandomSeed: () => {},
          };
          const port = path && this.ports.get(path);
          if (!port) throw new Error(`Missing original World particle target ${path}`);
          return port;
        }), context.random, evaluator.omittedParticleTargetIndices));
    }
    const syncFlags = new Set(catalog.otherComponents.filter(row => row.type === 'NKC_FX_PARTICLE_SYSTEM_SYNC_FLAG'
      && row.fields.m_Enabled === 1).map(row => row.nodePath));
    for (const animator of catalog.animators.filter(row => inPrefab(row.nodePath))) for (const group of animator.syncGroups) {
      for (const path of group.particlePaths ?? []) {
        if (!this.ports.has(path) || !syncFlags.has(path) || this.animatorParticleSpeeds.has(path))
          throw new Error('Missing or duplicate original particle sync flag');
        this.animatorParticleSpeeds.set(path, null);
      }
    }
    const particleStopTargets = new Map<string, () => void>();
    for (const [path, port] of this.ports) {
      // The original no-argument Stop call includes all children and lets emitted particles finish.
      if ([...this.ports.keys()].some(child => child.startsWith(`${path}/`))) continue;
      particleStopTargets.set(port.sourceId, () => port.stop(true, false));
    }
    this.fxmContext = {
      emitParticleDistance: (evaluator, restart) => {
        const targets = burstBindings.get(evaluator.id)!;
        if (!targets.length || targets.some(path => !distanceEmitTargets.has(path)))
          throw new Error('Missing original distance-emitter targets');
        this.pendingDistances.push({ evaluator, targets, restart });
      },
      particleControllers: controllers,
      particleStopTargets,
      syncParticleSpeed: (path, speedScale) => this.animatorParticleSpeeds.set(path, speedScale),
      emitParticleBurst: (evaluator: CharacterFxmEvaluator, count) => {
        const targets = burstBindings.get(evaluator.id)!;
        this.pendingBursts.push({ emitter: evaluator.nodePath, targets, count });
      },
    };
  }
  get usesCameraStretchedBillboards(): boolean {
    return [...this.renderers].some(([path, { fields }]) => {
      if (fields.m_RenderMode !== 1) return false;
      const { source } = this.ports.get(path)!;
      return fields.m_RenderAlignment === 0 || isLocalPlanarNoiseStretch(source, fields)
        || isLocalPlanarFreeformLengthStretch(source, fields);
    });
  }

  emitWorldAt(path: string, position: readonly [number, number, number], emitter: ArrayLike<number>, count = 1,
    shapeRotation?: Readonly<CharacterFxmVec4>) {
    const port = this.ports.get(path);
    if (!this.context.externalEmission || !port) throw new Error(`Missing external world particle target ${path}`);
    port.emitWorldAt(position, emitter, count, shapeRotation);
  }
  emitLocalAt(path: string, position: Readonly<CharacterFxmVec3>, shapeRotation: Readonly<CharacterFxmVec4>, count: number) {
    const port = this.ports.get(path);
    if (!this.context.externalEmission || !port || port.source.moveWithTransform !== 0)
      throw new Error(`Missing external local particle target ${path}`);
    port.emitLocalAt(position, shapeRotation, count);
  }
  reseedExternalTargetsAfterStop(targets: readonly string[], seed: number) {
    for (const path of targets) {
      const port = this.ports.get(path);
      if (!this.context.externalEmission || !port) throw new Error(`Missing external world particle target ${path}`);
      port.seedAfterStop = seed;
    }
  }
  startDistanceTargets(targets: readonly string[], source: CharacterParticleControllerSource | null, frame: CharacterFxmFrame,
    rootParents: Readonly<Record<string, ArrayLike<number>>>, omittedTargetIndices: readonly number[] = []) {
    if (!this.context.distanceEmission && !this.context.staticWorldEmission) throw new Error('World ParticleSystem has no managed distance emitter');
    const ports = targets.map(path => {
      const port = this.ports.get(path);
      if (!port) throw new Error(`Missing original distance particle target ${path}`);
      return port;
    });
    if (source) {
      const controller = new CharacterSpineParticleController(source, ports, this.context.random, omittedTargetIndices);
      controller.initialize();
      controller.setRandomValue(true);
      controller.start();
    } else {
      if (!ports.every(port => port.source.playOnAwake)) throw new Error('Missing original automatic particle start');
      for (const port of ports) {
        port.stop(true, true);
        if (port.source.autoRandomSeed) port.setRandomSeed(this.context.random.rangeInt(-2147483647, 2147483647) >>> 0);
        port.play(true);
      }
    }
    const matrix = characterEffectWorldMatrix(frame, rootParents);
    if(this.context.distanceEmission)ports.forEach((port, index) => port.kernel?.setDistanceOrigin(matrix(targets[index])));
  }
  startOnAwake(frame: CharacterFxmFrame) {
    if (!this.autoStartWorld && !this.localSpace) return;
    for (const [path, port] of this.ports)
      if (port.playOnAwake && !port.awakeActive && frame.nodes[path].activeInHierarchy) port.startAutomatically(this.context.random);
  }
  carryWorldParticles(previous: CharacterSpineParticleSimulation): void {
    const sources = this.carryParticlesFrom;
    if (typeof sources === 'string' ? sources !== previous.name : !sources?.includes(previous.name)) return;
    for (const [path, port] of this.ports) {
      const velocity = port.source.VelocityModule;
      // Authored Local emitters under a persistent STATIC subtree keep their
      // current simulation when only the phase alias changes, just like World ports.
      const localStaticOrbit = this.localSpace && port.mode === 'spine-event'
        && port.source.moveWithTransform === 0 && port.source.scalingMode === 0 && !port.source.looping
        && path.startsWith(this.name + '/STATIC/') && port.source.ShapeModule.type === 10
        && velocity.enabled && !velocity.inWorldSpace && velocity.orbitalX?.minMaxState === 0
        && Number.isFinite(velocity.orbitalX.scalar) && velocity.orbitalX.scalar !== 0
        && [velocity.orbitalY, velocity.orbitalZ, velocity.radial, velocity.orbitalOffsetX,
          velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(value => value &&
            ((value.minMaxState === 0 && value.scalar === 0)
              || (value.minMaxState === 3 && value.scalar === 0 && value.minScalar === 0)));
      const localPaperMesh = this.localSpace && port.mode === 'spine-event'
        && (hasLocalCirclePaperMeshAtlas(port.source) || hasLocalLoopingConeParticles(port.source)
          || hasLocalOriginDissolveMesh(port.source));
      const renderer = this.renderers.get(path);
      const localRectangleLoop = this.localSpace && port.mode === 'spine-event' && renderer
        && isLocalRectangleLoopBillboard(port.source, renderer.fields);
      const awakeDistance = port.playOnAwake && port.mode === 'spine-event' && renderer
        && (isWorldOriginDistanceStreamMesh(port.source, renderer.fields)
          || isWorldPrewarmedCircleDistanceBillboard(port.source, renderer.fields));
      if (!path.startsWith(this.name + '/') || (!port.hasAnimatorScalars
        && ((port.source.moveWithTransform !== 1 && !localStaticOrbit && !localPaperMesh && !localRectangleLoop)
          || (port.playOnAwake && !awakeDistance)))) continue;
      const oldPath = previous.name + path.slice(this.name.length);
      const source = previous.ports.get(oldPath);
      if (source?.sourceId !== port.sourceId || !source.kernel
        || (!source.kernel.snapshot().length && !((source.hasAnimatorScalars || awakeDistance) && source.awakeActive))) continue;
      if (port.hasAnimatorScalars !== source.hasAnimatorScalars) throw new Error('Original particle Animator continuity mismatch');
      if (port.kernel || port.mode !== source.mode) throw new Error('Invalid original phase particle continuity');
      // The source Animator does not disable these emitters. Keep their
      // current simulation and seed under the new phase alias without a Play call.
      port.kernel = source.kernel;
      port.randomSeed = source.randomSeed;
      port.seedAfterStop = source.seedAfterStop;
      port.awakeActive = source.awakeActive;
      if (port.hasAnimatorScalars) source.kernel = null;
    }
  }
  /** Natural Unity particle phase after the separate original manager/FXM
   * updates. NKCASEffect writes sourceSpeed * gameScale * finalSpeed. */
  advanceFrame(frame: CharacterFxmFrame, delta: number, gameTimeScale = 1, animationSpeed = 1,
    rootParents?: Readonly<Record<string, ArrayLike<number>>>) {
    this.validatePhase(delta, gameTimeScale, animationSpeed);
    this.clearInactivePorts(frame);
    const matrix = characterEffectWorldMatrix(frame, rootParents);
    for (const { evaluator, targets, restart } of this.pendingDistances.splice(0)) {
      const origin = matrix(evaluator.nodePath);
      const point: CharacterFxmVec3 = [origin[12], origin[13], origin[14]];
      let state = this.distanceStates.get(evaluator.id);
      if (!state) {
        state = { mileage: 0 };
        this.distanceStates.set(evaluator.id, state);
      }
      if (restart) state.previous = point;
      else emitCharacterParticlesOverDistance(state, point, Number(evaluator.fields.RateOverDistance), at => {
        for (const path of targets) {
          const node = frame.nodes[path];
          if (!node.activeInHierarchy) continue;
          const port = this.ports.get(path)!;
          port.emitWorldAt(at, particleTransform(matrix(path), node.localScale, port.source), 1,
            frame.nodes[evaluator.nodePath].localRotation);
        }
      });
    }
    for (const { emitter, targets, count } of this.pendingBursts.splice(0)) {
      const origin = matrix(emitter);
      for (const path of targets) {
        const node = frame.nodes[path];
        if (!node.activeInHierarchy) continue;
        const port = this.ports.get(path)!;
        if (port.source.moveWithTransform === 0) {
          // Original FXM Emit converts the emitter's world point into the
          // shared Local system, then replaces Shape.rotation with localEulerAngles.
          const position = inverseTransformPoint(matrix(path), [origin[12], origin[13], origin[14]]);
          if (!position) throw new Error('Singular original FXM Local target transform');
          port.emitLocalAt(position, frame.nodes[emitter].localRotation, count);
        } else port.emitWorldAt([origin[12], origin[13], origin[14]], particleTransform(matrix(path), node.localScale, port.source),
          count, frame.nodes[emitter].localRotation);
      }
    }
    for (const state of this.localDistanceEmitters) {
      const { playerId, animatorId, targets, rate } = state.source;
      const player = frame.players[playerId];
      if (!player.onUpdate || !frame.nodes[rate.targetPath]?.activeInHierarchy) {
        state.previous = undefined;
        state.time = undefined;
        continue;
      }
      if (state.time === undefined) {
        const seed = Math.trunc(Math.fround(this.context.random.value() * 2147483648)) >>> 0;
        for (const path of targets) this.ports.get(path)!.seedAfterStop = seed;
      } else if (player.playbackTime < state.time) {
        state.previous = undefined;
      }
      state.time = player.playbackTime;
      const origin = matrix(rate.targetPath);
      const layer = frame.animators[animatorId].find(row => row.layer === rate.layer)!;
      const density = sampleCharacterFxmAnimatorCurve(rate, layer.normalizedTime);
      if (!(density >= 0) || !Number.isFinite(density)) throw new Error('Invalid source distance-emitter rate');
      emitCharacterParticlesOverDistance(state, [origin[12], origin[13], origin[14]], density, point => {
        for (const path of targets) {
          const local = inverseTransformPoint(matrix(path), point);
          if (!local) throw new Error('Singular source particle simulation transform');
          this.ports.get(path)!.emitLocalAt(local, identityRotation, 1);
        }
      });
    }
    for (const [path, port] of this.ports) {
      const animatorScale = this.animatorParticleSpeeds.get(path);
      if (animatorScale !== undefined) this.animatorParticleSpeeds.set(path, null);
      if (!frame.nodes[path].activeInHierarchy || animatorScale === null) continue;
      if ((this.context.damageEffectPhase || this.autoStartWorld) && port.playOnAwake && !port.awakeActive) {
        port.startAutomatically(this.context.random);
        if (port.mode === 'path-distance') port.kernel?.setDistanceOrigin(matrix(path));
      }
      // OnStateEnter retains the emitter speed already set by Open.
      const timeScale = animatorScale === undefined ? gameTimeScale : this.context.initialGameTimeScale ?? 1;
      const speedScale = animatorScale ?? animationSpeed;
      const simulationSpeed = Math.fround(Math.fround(port.source.simulationSpeed * Math.fround(timeScale)) * Math.fround(speedScale));
      if (port.worldCollision) {
        const { colliderPath } = port.worldCollision;
        port.worldCollision.setFrame(matrix(colliderPath), frame.nodes[colliderPath].activeInHierarchy);
      }
      if(port.staticPhysics){
        const {forcePath,colliderPath}=port.staticPhysics.source;
        port.staticPhysics.setFrame(matrix(forcePath),frame.nodes[forcePath].activeInHierarchy,matrix(colliderPath),frame.nodes[colliderPath].activeInHierarchy);
      }
      if(port.sphereDrag){
        const path=port.sphereDrag.source.forcePath;
        port.sphereDrag.setFrame(matrix(path),frame.nodes[path].activeInHierarchy);
      }
      const tracks = this.particleAnimatorTracks.get(path);
      if (tracks && port.kernel) {
        const state = frame.animators[this.particleAnimatorId!];
        for (const track of tracks) {
          const time = state?.find(layer => layer.layer === track.layer)?.normalizedTime;
          if (time === undefined) throw new Error('Missing original particle Animator frame');
          const value = sampleCharacterFxmAnimatorCurve(track, time);
          if (!Number.isFinite(value)) throw new Error('Invalid original particle Animator sample');
          particleAnimatorProperties[track.property](port.kernel.source, value);
        }
      }
      const wasStopped = port.isStopped;
      if (port.kernel && (isLocalWorldTrailStretch(port.source, this.renderers.get(path)!.fields)
        || isWorldEdgeRangeParticleTrail(port.source, this.renderers.get(path)!.fields))) {
        const root = matrix(this.name);
        // Original World trails compare world distance and expand width without the emitter hierarchy scale.
        port.kernel.setWorldTrailUnitScale(Math.hypot(root[0], root[1], root[2]));
      }
      port.kernel?.advanceFrame(delta, particleTransform(matrix(path), frame.nodes[path].localScale, port.source),
        simulationSpeed, this.context.maximumParticleDeltaTime);
      if (!wasStopped && port.isStopped && port.seedAfterStop !== undefined) {
        // Unity's stopped callback assigns randomSeed, which also disables automatic reseeding.
        port.setUseAutoRandomSeed(false);
        port.randomSeed = port.seedAfterStop;
      }
    }
    this.advanceBirthSubEmitters(frame, matrix);
    if (!this.birthEmissionStopped) for (const { parentPath, targetPath, emitter } of this.worldBirthSubEmitters) {
      if (!frame.nodes[targetPath].activeInHierarchy) continue;
      const parent = this.ports.get(parentPath)!;
      const target = this.ports.get(targetPath)!;
      if (!parent.kernel || !target.kernel) continue;
      const dt = Math.fround(Math.fround(delta) * Math.fround(parent.source.simulationSpeed * gameTimeScale * animationSpeed));
      emitter.advance(parent.kernel.snapshot(), dt, matrix(targetPath),
        (point, world, age) => target.emitBirthWorldAt(point, world, age));
    }
  }
  private advanceBirthSubEmitters(frame: CharacterFxmFrame, matrix: ReturnType<typeof characterEffectWorldMatrix>) {
    if (this.birthEmissionStopped) return;
    for (const { parentPath, targetPath, rate, tracks } of this.birthSubEmitters) {
      if (!frame.nodes[targetPath].activeInHierarchy) continue;
      const parent = this.ports.get(parentPath)!.kernel, target = this.ports.get(targetPath)!;
      const parentParticles = parent?.snapshot();
      if (!parentParticles?.length) continue;
      const world = matrix(targetPath);
      for (const particle of parentParticles) {
        const { x, y, z } = particle.position;
        const point = [x, y, z] as const;
        const previous = tracks.get(particle) ?? { point: particle.birthPosition!, remainder: 0 };
        const [px, py, pz] = previous.point;
        const dx = x - px, dy = y - py, dz = z - pz;
        const distance = Math.fround(Math.hypot(dx, dy, dz) * rate);
        const accrued = Math.fround(previous.remainder + distance);
        const count = Math.floor(accrued);
        for (let index = 1; index <= count; index++) {
          const progress = Math.min(1, (index - previous.remainder) / distance);
          const local = inverseTransformPoint(world, [px + progress * dx, py + progress * dy, pz + progress * dz]);
          if (!local) throw new Error('Singular birth sub-emitter transform');
          target.emitLocalAt(local, identityRotation, 1);
        }
        tracks.set(particle, { point, remainder: Math.fround(accrued - count) });
      }
    }
  }
  validatePhase(delta: number, gameTimeScale = 1, animationSpeed = 1) {
    if (Math.fround(delta) > 1) throw new Error('World frame exceeds the verified original maximumDeltaTime');
    if (![delta, gameTimeScale, animationSpeed].every(value => Number.isFinite(value) && value >= 0))
      throw new Error('Invalid source World particle phase input');
  }
  /** Animator active tracks invoke Unity's ParticleSystem OnDisable during
   * Animator.Update, before NKCASEffect.DieCheck and the ordinary PS phase. */
  protected clearInactivePorts(frame: CharacterFxmFrame) {
    for (const [path, port] of this.ports) {
      if (frame.nodes[path].activeInHierarchy) continue;
      port.awakeActive = false;
      port.kernel?.clearOnDisable();
    }
    for (const group of this.reseedGroups) {
      const active = frame.nodes[group.path].activeInHierarchy;
      if (!active && group.active) this.reseedStoppedGroup(group);
      group.active = active;
    }
  }
  private reseedStoppedGroup({ id, ports }: (typeof this.reseedGroups)[number]) {
    // OnDisable shares one random seed across the stopped systems.
    const seed = this.context.random.rangeInt(-2147483647, 2147483647) >>> 0;
    for (const port of ports) {
      port.stop(true, true);
      port.setUseAutoRandomSeed(false);
      port.setRandomSeed(seed);
    }
    this.context.reseedCache?.set(id, seed);
  }
  releaseReseedGroups() {
    for (const group of this.reseedGroups) if (group.active) {
      this.reseedStoppedGroup(group);
      group.active = false;
    }
  }
  stopEmitting() {
    this.birthEmissionStopped = true;
    for (const port of this.ports.values()) if (!port.manualWorldBirth) port.stop(true, false);
  }
  /** NKCASEffect.DieCheck IL00FD..0163 also checks particleCount when emission is disabled. */
  get particlesAlive() {
    return [...this.ports.values()].some(port => (port.isEmitting && port.source.EmissionModule.enabled) || !!port.kernel?.snapshot().length);
  }
  particleStates(worldToCamera: readonly number[] | undefined, frame: CharacterFxmFrame,
    rootParents?: Readonly<Record<string, ArrayLike<number>>>, viewWidth?: number) {
    const matrix = characterEffectWorldMatrix(frame, rootParents);
    return [...this.ports].map(([path, port]) => {
      const world = particleTransform(matrix(path), frame.nodes[path].localScale, port.source);
      const local = port.source.moveWithTransform === 0;
      const renderer = this.renderers.get(path)!;
      const rotatedBasis = this.spineEvent || port.mode === 'spine-event' || isViewBillboard(renderer.fields) || renderer.worldAlignedBurst
        || port.mode === 'path-distance';
      if (!local && !rotatedBasis && [1, 4, 6, 9].some(index => world[index] !== 0))
        throw new Error('Unverified World particle matrix decomposition');
      const localViewMesh = local && (isLocalViewEdgeMesh(port.source, renderer.fields) || isWorldViewPaperMesh(port.source, renderer.fields));
      const scale = local && !localViewMesh ? [1, 1, 1] : rotatedBasis
        ? [Math.hypot(world[0], world[1], world[2]), Math.hypot(world[4], world[5], world[6]), Math.hypot(world[8], world[9], world[10])]
        : [Math.abs(world[0]), world[5], Math.abs(world[10])];
      const renderTransform = local || renderer.fields.m_RenderAlignment === 2 ? world : undefined;
      return { path, randomSeed: port.randomSeed, isStopped: port.isStopped, isEmitting: port.isEmitting,
        time: port.kernel?.time ?? 0, particles: port.kernel?.snapshot() ?? [], world,
        // Native inverse world rotation * world matrix (677F10 -> 44C1D0).
        // In the audited 0/180-degree uniform-scale branch its diagonal is positive.
        hasTrail: port.source.TrailModule?.enabled === true,
        trailWorldSpace: isLocalWorldTrailStretch(port.source, renderer.fields),
        particleRibbon: hasWorldCircleParticleRibbon(port.source),
        trail: port.kernel?.trailGeometry('', port.source.TrailModule?.worldSpace && local
          ? Math.hypot(matrix(this.name)[0], matrix(this.name)[1], matrix(this.name)[2]) : scale[0], worldToCamera),
        local, mesh: renderer.fields.m_RenderMode === 5 || (port.hasAnimatorScalars && !local && scale[0] === 0 && scale[1] === 0)
          ? null : port.kernel?.mesh(renderer.fields, scale, worldToCamera, renderTransform,
          renderer.mesh, viewWidth, renderer.sprite) ?? null };
    });
  }
}

export class CharacterSpineWorldParticlePlayback extends CharacterSpineParticleSimulation {
  readonly prefab: CharacterSpineEffectPrefab;
  private frame: CharacterFxmFrame;
  private readonly allowLeftFacing: boolean;
  private rigBone?: CharacterEffectRigBoneGetter;
  private rootTransform: { localPosition: CharacterFxmVec3; localRotation: CharacterFxmVec4; localScale: CharacterFxmVec3 } | null = null;

  constructor(catalog: ParticleCatalog, name: string, context: ParticleContext) {
    super(catalog, name, context);
    this.allowLeftFacing = !!catalog.particleControlOnly || catalog.worldParticleContracts?.[name]?.leftFacingVerified === true;
    const inPrefab = (nodePath: string) => nodePath === name || nodePath.startsWith(name + '/');
    const players = catalog.players.filter(player => inPrefab(player.nodePath));
    const systems = catalog.otherComponents.filter(component => inPrefab(component.nodePath) && component.type === 'ParticleSystem');
    const fixedWorldMesh = catalog.worldParticleContracts?.[name]?.branch === 'fresh-base-world-v1'
      && players.length === 1 && players[0].fields.SimulationSpace === 0 && systems.length > 0
      && systems.every(component => hasWorldEdgeMeshRotation(component.fields as unknown as CharacterWorldParticleSource));
    this.prefab = new CharacterSpineEffectPrefab(catalog, name, { ...context, ...this.fxmContext,
      ...(fixedWorldMesh ? { fixedWorldOrigin: true } : {}) });
    this.frame = this.prefab.snapshot();
  }

  enable(activationDelta: number, playedLayer?: { animatorId: string; layer: number }) {
    this.frame = this.withRoot(this.prefab.enable(activationDelta, playedLayer)); return this.frame;
  }
  /** EffectStart/owner follow writes before the natural particle phase. Existing
   * World particles retain their positions; only subsequent emission uses it. */
  setRootTransform(position: readonly number[], rotation: readonly number[], scale: readonly number[]) {
    const left = this.allowLeftFacing && rotation[0] === 0 && rotation[1] === 1 && rotation[2] === 0
      && (rotation[3] === Math.fround(Math.cos(Math.fround(Math.PI / 2))) || (this.context.damageEffectPhase && rotation[3] === 0));
    const planarBillboard = (this.usesViewBillboards || this.allowsPlanarDamageRoot) && ((rotation[0] === 0 && rotation[1] === 0)
      || (this.allowLeftFacing && rotation[2] === 0 && rotation[3] === 0));
    const validDepthScale = scale[2] === 1 || (this.usesWorldHierarchyScale && scale[2] > 0);
    if (position.length !== 3 || rotation.length !== 4 || scale.length !== 3
      || ![...position, ...rotation, ...scale].every(Number.isFinite)
      || (!this.localSpace && ((!left && !planarBillboard && rotation.some((value, index) => value !== (index === 3 ? 1 : 0)))
        || !(scale[0] > 0) || scale[0] !== scale[1] || !validDepthScale)))
      throw new Error('Unsupported particle effect root placement/rotation/scale');
    this.rootTransform = { localPosition: position.map(Math.fround) as CharacterFxmVec3,
      localRotation: rotation.map(Math.fround) as CharacterFxmVec4, localScale: scale.map(Math.fround) as CharacterFxmVec3 };
    this.frame = this.withRoot(this.prefab.snapshot());
  }
  setRigBoneGetter(rigBone: CharacterEffectRigBoneGetter) { this.rigBone = rigBone; }
  private withRoot(frame: CharacterFxmFrame): CharacterFxmFrame {
    if (this.rigBone) {
      const resolved = characterEffectRigBoneFrame(this.prefab.source.nodes, frame, this.rigBone);
      frame = resolved.frame;
      if (resolved.hidden.size) {
        const nodes = { ...frame.nodes };
        for (const path of resolved.hidden) nodes[path] = { ...nodes[path], activeInHierarchy: false };
        frame = { ...frame, nodes };
      }
    }
    if (!this.rootTransform) return frame;
    const root = this.prefab.source.rootPath;
    return { ...frame, nodes: { ...frame.nodes, [root]: { ...frame.nodes[root], ...this.rootTransform } } };
  }
  advance(delta: number, rootParents?: Readonly<Record<string, ArrayLike<number>>>) {
    this.validatePhase(delta, 1, 1);
    this.prefab.advance(delta);
    return this.advanceParticles(delta, 1, 1, rootParents);
  }

  advanceParticles(delta: number, gameTimeScale = 1, animationSpeed = 1,
    rootParents?: Readonly<Record<string, ArrayLike<number>>>) {
    this.frame = this.withRoot(this.prefab.snapshot());
    this.advanceFrame(this.frame, delta, gameTimeScale, animationSpeed, rootParents);
    return this.frame;
  }

  clearInactiveParticles() {
    this.frame = this.withRoot(this.prefab.snapshot());
    this.clearInactivePorts(this.frame);
  }

  snapshot() { return this.frame; }

  particleStates(worldToCamera?: readonly number[], frame = this.frame,
    rootParents?: Readonly<Record<string, ArrayLike<number>>>, viewWidth?: number) {
    return super.particleStates(worldToCamera, frame, rootParents, viewWidth);
  }
}
