import { SwordTrainingParticleRandom as Random,
  swordParticleLimitRandom, swordParticleMinMaxCurve, swordParticleNoiseOffset, swordParticleNoiseVelocity,
  type SwordNativeParticle, type SwordParticleSystemSource } from './swordTrainingClientParticles';
import { swordClientNoiseDerivative } from './swordTrainingClientParticleNoise';
import { storyOmenPopupMediumNoiseVector } from './storyOmenPopupParticleScene';
import type { CafeStregaCircleParticlesV2 } from './cafeStregaCircleParticlesV2';
import { characterParticleSpeedModifier, characterParticleGradient as gradient, characterParticleReciprocal,
  characterParticleCircleDirection, characterParticleNormalize, characterParticleMinMaxCurve as curve,
  characterParticleRenderGradient, characterParticleCustom1Curve, characterParticleCustom2XCurve, characterParticleCustom2Curve, characterParticleTwoGradientColor } from './characterSpineParticleMath';
import { characterEffectTrs } from './characterSpineEffectPose';
import { characterEffectEulerQuaternion } from './characterSpineEffectRotation';
import { inverseTransformPoint, type EffectGeometry } from './characterSpineEffectMesh';
import { CharacterSpineMeshEdgeEmitter, type CharacterParticleShapeMesh } from './characterSpineMeshEmission';
import { CharacterSpineStaticParticlePhysics, characterParticleCircleKillContact,
  type CharacterSpineWorldParticleCollision } from './characterSpineStaticParticlePhysics';
import { worldBirthEmission, hasEmptyBirthForceList, hasAwakeShapelessWorldBirth } from './characterSpineWorldBirthSubEmitter';
import { CharacterSpineCylinderForceField, type CharacterCylinderForceBinding } from './characterSpineCylinderForceField';
import { CharacterSpineSphereDragField } from './characterSpineSphereDragField';
import { CharacterSpineParticleTrail, buildCharacterParticleRibbon, isPersistentLocalGradientTrail, isSingleParticleRibbon, isSizeScaledTwoColorTrail, type CharacterParticleTrailSource } from './characterSpineParticleTrail';

type Vector = { x: number; y: number; z: number };
type ParticleCurve = Parameters<typeof curve>[0];
const zeroOrbitCurves = ['orbitalX', 'orbitalY', 'orbitalOffsetX', 'orbitalOffsetY', 'orbitalOffsetZ'] as const;
type ParticleBurst = CharacterWorldParticleSource['EmissionModule']['m_Bursts'][number];
export type CharacterWorldParticleSource = ConstructorParameters<typeof CafeStregaCircleParticlesV2>[0]['source'] & {
  moveWithTransform: number; scalingMode: number;
  playOnAwake?: boolean; autoRandomSeed?: boolean; stopAction?: number;
  startDelay?: ParticleCurve;
  VelocityModule: { inWorldSpace: boolean }
    & Partial<Record<typeof zeroOrbitCurves[number] | 'orbitalZ' | 'radial', ParticleCurve>>;
  InitialModule: { randomizeRotationDirection: number; startSizeY?: ParticleCurve; startSizeZ?: ParticleCurve;
    startRotationX?: ParticleCurve; startRotationY?: ParticleCurve };
  ShapeModule: { enabled: boolean; angle?: number; length?: number; donutRadius?: number; boxThickness?: Vector; radius: { spread: number; speed?: ParticleCurve };
    arc: { spread: number; speed?: ParticleCurve };
    m_Texture?: { m_PathID: string }; m_TextureClipChannel?: number; m_TextureClipThreshold?: number;
    m_TextureAlphaAffectsParticles?: boolean; m_TextureColorAffectsParticles?: boolean; m_TextureBilinearFiltering?: boolean;
    placementMode?: number; m_MeshSpawn?: { mode: number; spread: number; speed: ParticleCurve };
    m_MeshNormalOffset?: number; m_UseMeshMaterialIndex?: boolean; m_UseMeshColors?: boolean;
    randomDirectionAmount: number; sphericalDirectionAmount: number; randomPositionAmount: number; alignToDirection: boolean };
  EmissionModule: { rateOverDistance: CharacterWorldParticleSource['EmissionModule']['rateOverTime'] };
  CustomDataModule: { mode0: number; mode1: number; vectorComponentCount0: number; vectorComponentCount1?: number;
    vector0_2?: ParticleCurve; vector0_3?: ParticleCurve; vector1_0?: ParticleCurve; vector1_1?: ParticleCurve; vector1_2?: ParticleCurve };
  SizeModule: { y?: ParticleCurve; z?: ParticleCurve };
  UVModule: { mode: number; timeMode: number; fps?: number; flipU: number; flipV: number; rowMode?: number; rowIndex?: number; uvChannelMask?: number;
    sprites?: readonly { readonly sprite: { readonly m_FileID: number; readonly m_PathID: string } }[] };
  ClampVelocityModule: { inWorldSpace?: boolean; x?: ParticleCurve; y?: ParticleCurve; z?: ParticleCurve;
    multiplyDragByParticleSize?: boolean; multiplyDragByParticleVelocity?: boolean };
  CollisionModule?: { enabled: boolean; type: number; collisionMode: number; quality: number; radiusScale: number;
    m_Dampen: ParticleCurve; m_Bounce: ParticleCurve; m_EnergyLossOnCollision: ParticleCurve;
    collidesWith: { m_Bits: number }; colliderForce: number; collisionMessages: boolean; interiorCollisions: boolean; collidesWithDynamic?: boolean;
    minKillSpeed?: number; maxKillSpeed?: number };
  ExternalForcesModule?: { enabled: boolean; multiplierCurve: ParticleCurve; influenceFilter: number; influenceList: readonly { m_PathID: string }[] };
  ForceModule: Partial<Record<'x' | 'y' | 'z', ParticleCurve>>;
  NoiseModule: SwordParticleSystemSource['source']['NoiseModule'] & { rotationAmount: ParticleCurve; sizeAmount: ParticleCurve;
    strengthY?: ParticleCurve; strengthZ?: ParticleCurve; remap?: ParticleCurve; remapY?: ParticleCurve; remapZ?: ParticleCurve; octaveScale?: number; octaveMultiplier?: number };
  RotationModule: { x?: ParticleCurve; y?: ParticleCurve };
  RotationBySpeedModule?: { enabled: boolean; separateAxes: boolean; curve: ParticleCurve; x?: ParticleCurve; y?: ParticleCurve; range?: { x: number; y: number } };
  SubModule?: { enabled: boolean; subEmitters: readonly { type: number; properties: number; emitProbability: number }[] };
  TrailModule?: CharacterParticleTrailSource;
};
export type CharacterWorldParticleRenderer = {
  m_RenderMode: number; m_SortMode: number; m_RenderAlignment: number; m_AllowRoll: boolean;
  m_Pivot: Vector; m_Flip: Vector; m_UseCustomVertexStreams: boolean; m_VertexStreams: number[];
  m_MinParticleSize: number; m_MaxParticleSize: number; m_ApplyActiveColorSpace: boolean;
  m_VelocityScale?: number; m_LengthScale?: number; m_CameraVelocityScale?: number;
  m_FreeformStretching?: boolean; m_RotateWithStretchDirection?: boolean;
};
/** World-aligned Circle bursts retain their original rolling XYZ lifetime rotation. */
export function isWorldCircleBurstAxes(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const rotation = source.RotationModule, emission = source.EmissionModule, uv = source.UVModule;
  const initial = source.InitialModule;
  const animated = initial.size3D && renderer.m_MaxParticleSize === 2
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(axis =>
      axis?.minMaxState === 0 && Number.isFinite(axis.scalar) && axis.scalar > 0)
    && zeroCurve(initial.startRotation) === true && uv.startFrame.scalar === 0
    && Number.isFinite(uv.frameOverTime.scalar) && uv.frameOverTime.scalar > 0;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !initial.rotation3D && (animated || (!initial.size3D && initial.startRotation.minMaxState === 3
      && renderer.m_MaxParticleSize === 1 && uv.frameOverTime.scalar === 0 && uv.startFrame.scalar === .25))
    && rotation.enabled && rotation.separateAxes
    && [rotation.x, rotation.y, rotation.curve].every(axis => axis
      && (axis.minMaxState === 3 || animated && axis.minMaxState === 2)
      && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.RotationBySpeedModule?.enabled && emission.rateOverTime.minMaxState === 0
    && emission.rateOverTime.scalar === 0 && emission.rateOverDistance.minMaxState === 0
    && emission.rateOverDistance.scalar === 0 && emission.m_Bursts.length === 1
    && emission.m_Bursts[0].time === 0 && emission.m_Bursts[0].cycleCount === 1
    && emission.m_Bursts[0].countCurve.minMaxState === 0 && emission.m_Bursts[0].countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && uv.startFrame.minMaxState === 0 && uv.cycles === 1
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldCircleTumblingGrid(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  if (!burst || source.moveWithTransform !== 1 || source.scalingMode !== 0 || source.looping || source.playOnAwake || source.prewarm
    || !shape.enabled || shape.type !== 10 || shape.radius.mode !== 0 || shape.radiusThickness !== 1
    || shape.arc.mode !== 0 || shape.arc.value !== 360 || shape.randomDirectionAmount || shape.randomPositionAmount
    || shape.alignToDirection || shape.sphericalDirectionAmount
    || !axes.every(axis => shape.m_Scale[axis] === 1 && !shape.m_Position[axis] && !shape.m_Rotation[axis])
    || initial.size3D || initial.rotation3D || initial.startRotation.minMaxState !== 3
    || !rotation.enabled || !rotation.separateAxes || source.VelocityModule.enabled || source.NoiseModule.enabled
    || source.ForceModule.enabled || source.RotationBySpeedModule?.enabled || !source.ClampVelocityModule.enabled
    || !emission.enabled || emission.m_Bursts.length !== 1 || burst.time !== 0 || burst.cycleCount !== 1 || burst.probability !== 1
    || zeroCurve(emission.rateOverTime) !== true || zeroCurve(emission.rateOverDistance) !== true
    || !uv.enabled || uv.mode !== 0 || uv.tilesX !== 5 || uv.tilesY !== 3 || uv.timeMode !== 0 || uv.animationType !== 0
    || uv.cycles !== 1 || uv.uvChannelMask !== -1 || uv.flipU || uv.flipV || zeroCurve(uv.startFrame) !== true) return false;
  const mode = rotation.curve.minMaxState;
  return [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === mode
    && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && burst.countCurve.minMaxState === 0
    && ((mode === 2 && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar === 0 && uv.frameOverTime.scalar === f(.9999)
      && burst.countCurve.scalar === 50 && [f(6.51), f(.0001)].includes(shape.radius.value))
      || (mode === 3 && zeroCurve(uv.frameOverTime) === true && burst.countCurve.scalar === 10 && shape.radius.value === f(1.85)));
}

function isWorldCircleTumblingGrid(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 5
    && !renderer.m_ApplyActiveColorSpace && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && hasWorldCircleTumblingGrid(source);
}

export function isWorldPointCircleHitBurst(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  if (shape.radius.value !== f(.0001) || renderer.m_RenderMode !== 0 || renderer.m_RenderAlignment !== 1
    || renderer.m_AllowRoll || renderer.m_SortMode !== 1 || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== 5
    || renderer.m_ApplyActiveColorSpace || !renderer.m_UseCustomVertexStreams || renderer.m_VertexStreams.join(',') !== '0,3,4,32'
    || axes.some(axis => renderer.m_Pivot[axis] !== 0 || renderer.m_Flip[axis] !== 0)) return false;
  if (source.RotationModule.enabled) return hasWorldCircleTumblingGrid(source);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.playOnAwake && !source.looping && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radiusThickness === 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && !shape.alignToDirection && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Scale[axis] === 1 && !shape.m_Position[axis] && !shape.m_Rotation[axis])
    && !initial.size3D && !initial.rotation3D && [0, 3].includes(initial.startRotation.minMaxState)
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationBySpeedModule?.enabled && source.ClampVelocityModule.enabled
    && emission.enabled && emission.m_Bursts.length === 1 && burst?.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 50
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.timeMode === 0 && uv.animationType === 0
    && uv.cycles === 1 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar) && zeroCurve(uv.frameOverTime) === true;
}

/** Prewarmed World projectile circles keep world particles while scaling only their emission shape. */
function hasWorldPrewarmedCircleDistance(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && source.looping
    && source.playOnAwake === true && source.prewarm === true && source.autoRandomSeed === true && source.stopAction === 0
    && source.lengthInSec > 0 && zeroCurve(source.startDelay) === true
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radiusThickness === 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && !shape.arc.spread
    && axes.every(axis => shape.m_Scale[axis] === 1 && !shape.m_Position[axis] && !shape.m_Rotation[axis])
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.TrailModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && Number.isFinite(emission.rateOverTime.scalar)
    && emission.rateOverTime.scalar >= 0 && emission.rateOverDistance.minMaxState === 0
    && Number.isFinite(emission.rateOverDistance.scalar) && emission.rateOverDistance.scalar > 0 && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && ((uv.tilesX === 2 && uv.tilesY === 3 && uv.startFrame.minMaxState === 3 && zeroCurve(uv.frameOverTime) === true)
      || (uv.tilesX === 4 && uv.tilesY === 2 && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 1))
    && source.CustomDataModule.mode0 === 1 && source.CustomDataModule.vectorComponentCount0 === 2
    && source.CustomDataModule.mode1 === 0;
}

export function isWorldPrewarmedCircleDistanceBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldPrewarmedCircleDistance(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

/** A stopped World Sphere receives FXM emissions while retaining its source Shape scaling. */
export function hasWorldShapeOnlySphereDistance(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, emission = source.EmissionModule, uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && source.looping
    && source.playOnAwake === false && (source.autoRandomSeed === true
      || (source.autoRandomSeed === false && Number.isInteger(source.randomSeed))) && source.lengthInSec > 0
    && shape.enabled && shape.type === 0 && shape.radius.mode === 0 && shape.radiusThickness === 1
    && shape.radius.value > 0 && shape.arc.value === 360 && shape.arc.mode === 0
    && ['x', 'y', 'z'].every(axis => shape.m_Scale[axis as 'x' | 'y' | 'z'] > 0
      && shape.m_Rotation[axis as 'x' | 'y' | 'z'] === 0 && shape.m_Position[axis as 'x' | 'y' | 'z'] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !shape.alignToDirection && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar === 0
    && emission.rateOverDistance.minMaxState === 0 && emission.rateOverDistance.scalar > 0 && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 3
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0
    && uv.startFrame.minMaxState === 3 && uv.cycles === 1
    && source.CustomDataModule.mode0 === 1 && source.CustomDataModule.vectorComponentCount0 === 2
    && source.CustomDataModule.mode1 === 0;
}

/** World Edge whose source particles drive per-parent World birth emitters. */
/** Source Rectangle burst with independent World Birth distance children and local XYZ orbit. */
export function hasWorldRectangleBirthParent(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, VelocityModule: velocity, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.playOnAwake === true
    && !source.looping && !source.prewarm && source.SubModule?.enabled === true && source.SubModule.subEmitters.length === 2
    && source.SubModule.subEmitters.every(binding => binding.type === 0 && binding.properties === 0 && binding.emitProbability === 1)
    && shape.enabled && shape.type === 18 && shape.m_Texture?.m_PathID === '0'
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0 && emission.m_Bursts[0].cycleCount === 1
    && emission.m_Bursts[0].probability === 1 && emission.m_Bursts[0].countCurve.minMaxState === 0 && emission.m_Bursts[0].countCurve.scalar === 5
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 0)
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(value => value?.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(value => zeroCurve(value) === true)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === Math.fround(.9999)
    && zeroCurve(uv.startFrame) === true && uv.cycles === 1;
}

export function hasWorldEdgeBirthParent(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, RotationModule: rotation, VelocityModule: velocity, SubModule: sub, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 1 && !source.looping
    && shape.enabled && shape.type === 12 && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && sub?.enabled === true && sub.subEmitters.length > 0
    && sub.subEmitters.every(binding => binding.type === 0 && binding.properties === 0 && binding.emitProbability === 1)
    && rotation.enabled && rotation.separateAxes
    && [rotation.x, rotation.y, rotation.curve].every(value => value?.minMaxState === 1 && Number.isFinite(value.scalar))
    && velocity.enabled && !velocity.inWorldSpace && velocity.radial !== undefined
    && [0, 3].includes(velocity.radial.minMaxState)
    && [...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 0 && uv.cycles === 1 && uv.frameOverTime.minMaxState === 1
    && zeroCurve(uv.startFrame) === true;
}

export function hasLoopingCircleDistanceBursts(source: CharacterWorldParticleSource): boolean {
  const { enabled, rateOverTime, rateOverDistance, m_Bursts } = source.EmissionModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.enabled
    && source.ShapeModule.type === 10 && source.looping && source.lengthInSec > 0 && enabled
    && !source.playOnAwake && !source.prewarm && rateOverTime.minMaxState === 0 && rateOverTime.scalar === 0
    && rateOverDistance.minMaxState === 0 && Number.isFinite(rateOverDistance.scalar) && rateOverDistance.scalar > 0
    && m_Bursts.length > 0 && m_Bursts.every(burst => burst.time === 0 && burst.cycleCount === 0
      && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.probability === 1
      && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0);
}
function isTiltedWorldCircleBurst(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  const { x, y, z } = shape.m_Rotation;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.spread === 0
    && (x !== 0 || y !== 0) && [x, y, z].every(Number.isFinite)
    && axes.every(axis => shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount;
}
function hasWorldPlanarRampBurstVelocity(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  return !source.playOnAwake && !source.prewarm && !source.ForceModule.enabled && shape.arc.mode === 3
    && shape.arc.value === 180 && !shape.arc.spread && shape.radius.mode === 0 && !shape.radius.spread
    && shape.radiusThickness === 0 && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount && !shape.alignToDirection
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Math.abs(shape.m_Rotation.z) === 180
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Scale[axis] === 1)
    && velocity.enabled && !velocity.inWorldSpace
    && [velocity.x, velocity.y].every(curve => curve.minMaxState === 3 && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const, 'z' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0;
}

function hasWorldRampCustom2(source: CharacterWorldParticleSource): boolean {
  const custom = source.CustomDataModule, uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled
    && (!source.VelocityModule.enabled || isTiltedWorldCircleBurst(source) || hasWorldPlanarRampBurstVelocity(source))
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 1
    && custom.vectorComponentCount0 === 2 && custom.vectorComponentCount1 === 1
    && custom.vector1_0?.minMaxState === 0 && Number.isFinite(custom.vector1_0.scalar)
    && uv.enabled && uv.mode === 0 && uv.tilesX === 4 && uv.tilesY === 4 && uv.uvChannelMask === 1
    && uv.animationType === 0 && uv.frameOverTime.minMaxState === 1;
}
function hasLoopingWorldRampEmission(source: CharacterWorldParticleSource): boolean {
  const { enabled, rateOverTime, rateOverDistance, m_Bursts } = source.EmissionModule;
  return source.looping && source.lengthInSec > 0 && enabled && !source.playOnAwake && !source.prewarm
    && rateOverTime.minMaxState === 0 && Number.isFinite(rateOverTime.scalar) && rateOverTime.scalar >= 0
    && rateOverDistance.minMaxState === 0 && Number.isFinite(rateOverDistance.scalar) && rateOverDistance.scalar > 0
    && m_Bursts.length === 0;
}
function hasWorldRampCustom1(source: CharacterWorldParticleSource): boolean {
  const custom = source.CustomDataModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && (!source.looping || hasLoopingWorldRampEmission(source))
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0
    && [custom.vector0_0, custom.vector0_1].every(value => value?.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && [custom.vector0_2, custom.vector0_3].every(value => value?.minMaxState === 0 && Number.isFinite(value.scalar));
}
function hasWorldPlanarEdgeRadiusPingPong(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation, EmissionModule: emission, UVModule: uv } = source;
  const finiteRange = (value?: ParticleCurve) => value?.minMaxState === 3
    && [value.minScalar, value.scalar].every(Number.isFinite);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 12 && shape.radius.mode === 2 && shape.radius.spread === 0
    && shape.radius.speed?.minMaxState === 0 && Number.isFinite(shape.radius.speed.scalar) && shape.radius.speed.scalar > 0
    && Number.isFinite(shape.radius.value) && shape.radius.value > 0 && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.m_Scale.x > 0 && Number.isFinite(shape.m_Scale.x) && shape.m_Scale.y === 1 && shape.m_Scale.z === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && axes.every(axis => shape.m_Position[axis] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D && zeroCurve(initial.startRotationX) === true && zeroCurve(initial.startRotationY) === true
    && finiteRange(initial.startRotation) && rotation.enabled && !rotation.separateAxes && finiteRange(rotation.curve)
    && velocity.enabled && !velocity.inWorldSpace && finiteRange(velocity.x) && finiteRange(velocity.y) && zeroCurve(velocity.z) === true
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && Number.isFinite(emission.rateOverTime.scalar)
    && emission.rateOverTime.scalar > 0 && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.cycles === 1
    && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true;
}

export function isWorldPlanarEdgeRadiusPingPongView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldPlanarEdgeRadiusPingPong(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === .5 && renderer.m_SortMode === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasTiltedEdgeRadiusLoop(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission } = source;
  return source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 12 && shape.radius.mode === 1 && shape.radius.spread === 0
    && shape.radius.speed?.minMaxState === 0 && Number.isFinite(shape.radius.speed.scalar) && shape.radius.speed.scalar > 0
    && Number.isFinite(shape.radius.value) && shape.radius.value > 0 && shape.arc.spread === 0
    && shape.m_Rotation.x !== 0 && Number.isFinite(shape.m_Rotation.x) && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && axes.every(axis => shape.m_Position[axis] === 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1 && !shape.sphericalDirectionAmount
    && Number.isFinite(shape.randomPositionAmount) && shape.randomPositionAmount > 0 && !shape.alignToDirection
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && Number.isFinite(emission.rateOverTime.scalar) && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length;
}

export function isWorldEdgeRadiusLoopBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule;
  return source.moveWithTransform === 1 && hasTiltedEdgeRadiusLoop(source)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.cycles === f(.0001) && [uv.startFrame, uv.frameOverTime].every(value => value.minMaxState === 3
      && value.minScalar >= 0 && value.scalar >= value.minScalar && value.scalar <= 1)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalEdgeRadiusLoopOrbit(source: CharacterWorldParticleSource): boolean {
  const velocity = source.VelocityModule, uv = source.UVModule;
  return source.moveWithTransform === 0 && hasTiltedEdgeRadiusLoop(source) && velocity.enabled && !velocity.inWorldSpace
    && [velocity.orbitalX, velocity.orbitalY].every(axis => axis?.minMaxState === 3
      && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && [velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve)
    && axes.every(axis => zeroCurve(velocity[axis])) && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.cycles === 1 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true;
}

function isLocalEdgeRadiusLoopStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalEdgeRadiusLoopOrbit(source) && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.02) && renderer.m_LengthScale === 1
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalSphericalEdgeForce(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, uv = source.UVModule, force = source.ForceModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.radius.value > 0
    && Number.isFinite(shape.radius.value) && shape.radius.spread === 0 && shape.arc.mode === 0
    && shape.randomDirectionAmount === 0 && shape.randomPositionAmount === 0 && !shape.alignToDirection
    && shape.sphericalDirectionAmount > 0 && shape.sphericalDirectionAmount < 1
    && (['x', 'y', 'z'] as const).every(axis => shape.m_Position[axis] === 0
      && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.NoiseModule.enabled && !source.VelocityModule.enabled
    && force.enabled && !force.inWorldSpace && force.randomizePerFrame === false
    && [force.x, force.y, force.z].every(axis => axis?.minMaxState === 3
      && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && uv.frameOverTime.minMaxState === 3 && zeroCurve(uv.startFrame) === true;
}
export function isWorldCircleProjectileTrail(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const shape = source.ShapeModule, emission = source.EmissionModule, uv = source.UVModule;
  const velocity = source.VelocityModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.playOnAwake
    && (!source.looping || hasLoopingCircleDistanceBursts(source))
    && source.autoRandomSeed === false && shape.enabled && shape.type === 10 && shape.arc.mode === 0
    && (shape.arc.value === 360 || (source.looping && shape.arc.value === 180
      && shape.m_Rotation.z === 90 && renderer.m_ApplyActiveColorSpace))
    && shape.radiusThickness === 0 && shape.m_Scale.x === 1 && shape.m_Scale.y > 0 && shape.m_Scale.z === 1
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
    && (shape.m_Rotation.z === 0 || (source.looping && shape.m_Rotation.z === 90))
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis]?.minMaxState === 3
      && velocity[axis]?.scalar === 0 && velocity[axis]?.minScalar === 0)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.rateOverDistance.minMaxState === 0
    && emission.rateOverDistance.scalar > 0 && emission.m_Bursts.length === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && [2, 3].includes(uv.tilesY)
    && uv.frameOverTime.minMaxState === 0 && [0, 3].includes(uv.startFrame.minMaxState)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldCircleTwoCurveHalfAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, RotationModule: rotation, InitialModule: initial, UVModule: uv, CustomDataModule: custom } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && !initial.size3D && !initial.rotation3D && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === 2
      && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 1 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 4;
}

export function isWorldCircleTwoCurveHalfAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldCircleTwoCurveHalfAtlas(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasExternalWorldCircleShape(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, emission = source.EmissionModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.spread === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && shape.m_Scale.y === 5 && shape.m_Scale.z === 1 && [5, f(2.53)].includes(shape.m_Scale.x)
    && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !source.InitialModule.rotation3D && !source.NoiseModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && ((shape.arc.mode === 0 && [90, 360].includes(shape.arc.value) && !shape.randomDirectionAmount && !shape.randomPositionAmount)
      || (shape.randomDirectionAmount === .25 && shape.randomPositionAmount === .5
        && ((shape.arc.mode === 3 && shape.arc.value === 45) || (shape.arc.mode === 0 && shape.arc.value === 360))));
}

function hasRadialCircleSpriteBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, EmissionModule: emission, UVModule: uv } = source;
  const local = source.moveWithTransform === 0;
  return source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radius.value > 0
    && shape.radiusThickness === 0 && shape.arc.mode === 3 && shape.arc.spread === 0
    && shape.arc.value === (local ? 240 : 180) && !shape.alignToDirection
    && shape.randomDirectionAmount === 1 && shape.sphericalDirectionAmount === 1 && shape.randomPositionAmount === 1
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && axes.every(axis => shape.m_Position[axis] === 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && initial.size3D && !initial.rotation3D && rotation.enabled && rotation.separateAxes
    && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === (local ? 3 : 2))
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts.every(burst =>
      burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0
      && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0)
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.timeMode === 0
    && uv.animationType === 0 && uv.cycles === 1 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && !uv.flipU && !uv.flipV;
}

function hasCircleShapeMix(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, uv = source.UVModule, custom = source.CustomDataModule;
  const worldSheet = source.moveWithTransform === 1 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.frameOverTime.minMaxState === 1;
  const localSheet = source.moveWithTransform === 0 && shape.arc.value === 180
    && uv.tilesX === 2 && uv.tilesY === 3 && !uv.flipU && !uv.flipV
    && [uv.startFrame, uv.frameOverTime].every(frame => frame.minMaxState === 3
      && frame.minScalar >= 0 && frame.minScalar <= frame.scalar && frame.scalar <= 1);
  return (worldSheet || localSheet) && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.radius.mode === 0
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && shape.sphericalDirectionAmount === 0 && !shape.alignToDirection
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && (['x', 'y', 'z'] as const).every(axis => Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1;
}
function hasWorldPlanarStretchAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, ClampVelocityModule: limit,
    UVModule: uv, EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  const burstEmission = zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 1
    && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0
    && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0;
  const distanceEmission = emission.rateOverDistance.minMaxState === 0 && Number.isFinite(emission.rateOverDistance.scalar)
    && emission.rateOverDistance.scalar > 0 && emission.m_Bursts.length === 0;
  const circle = shape.type === 10 && shape.radius.mode === 0 && shape.radius.spread === 0
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && shape.arc.mode === 3 && shape.arc.value === 360 && !shape.arc.spread
    && shape.m_Scale.x === 1 && shape.m_Scale.y > 0 && shape.m_Scale.y <= 1 && shape.m_Scale.z === 0
    && !velocity.inWorldSpace && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && zeroCurve(emission.rateOverTime) === true && (burstEmission || distanceEmission);
  const rectangle = shape.type === 18 && axes.every(axis => Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && zeroCurve(initial.startSpeed) === true && velocity.inWorldSpace && !limit.enabled
    && emission.rateOverTime.minMaxState === 0 && Number.isFinite(emission.rateOverTime.scalar) && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 0;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && (circle || rectangle)
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1 && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0)
    && !initial.size3D && !initial.rotation3D && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && velocity.enabled && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && emission.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 3 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
    && [0, 3].includes(uv.frameOverTime.minMaxState) && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function isWorldPlanarStretchAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldPlanarStretchAtlas(source) && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10 && renderer.m_CameraVelocityScale === 0
    && renderer.m_VelocityScale === f(.04) && renderer.m_LengthScale === 1
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => !renderer.m_Flip[axis]) && !renderer.m_Pivot.x && !renderer.m_Pivot.z
    && (renderer.m_Pivot.y === 0 || (source.ShapeModule.type === 18 && Math.abs(renderer.m_Pivot.y) <= .5))
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldMixedPlanarDebris(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, UVModule: uv, CustomDataModule: custom, VelocityModule: velocity } = source;
  const circle = shape.type === 10 && shape.randomPositionAmount === 0 && shape.arc.value === 360
    && axes.every(axis => shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && zeroOrbitCurves.every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.orbitalZ?.minMaxState === 3 && [velocity.orbitalZ.scalar, velocity.orbitalZ.minScalar].every(Number.isFinite)
    && zeroCurve(velocity.radial) === true;
  const edgeVelocity = [velocity.orbitalX, velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetZ]
    .every(value => zeroCurve(value) === true)
    && (([velocity.orbitalY, velocity.orbitalOffsetY, velocity.radial].every(value => zeroCurve(value) === true))
      || hasWorldEdgeOffsetOrbit(source));
  const edge = shape.type === 12 && shape.randomPositionAmount === 5
    && axes.every(axis => shape.m_Scale[axis] === 1) && edgeVelocity;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && (circle || edge) && shape.radius.mode === 0 && shape.radius.spread === 0
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && velocity.enabled && !velocity.inWorldSpace && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 3 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0
    && uv.frameOverTime.minScalar <= uv.frameOverTime.scalar && uv.frameOverTime.scalar <= 1;
}

function hasWorldEdgeOffsetOrbit(source: CharacterWorldParticleSource): boolean {
  const velocity = source.VelocityModule;
  return velocity.orbitalY?.minMaxState === 0 && Number.isFinite(velocity.orbitalY.scalar)
    && velocity.orbitalY.scalar !== 0
    && velocity.orbitalOffsetY?.minMaxState === 0 && Number.isFinite(velocity.orbitalOffsetY.scalar)
    && velocity.orbitalOffsetY.scalar !== 0
    && velocity.radial?.minMaxState === 1 && Number.isFinite(velocity.radial.scalar);
}

function hasWorldCircleAxisLeafBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, RotationModule: rotation,
    VelocityModule: velocity, CustomDataModule: custom, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  const finiteRange = (value: ParticleCurve | undefined) => value?.minMaxState === 3
    && [value.minScalar, value.scalar].every(Number.isFinite);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && initial.size3D && !initial.rotation3D && [initial.startSize, initial.startSizeY, initial.startSizeZ, initial.startRotation].every(finiteRange)
    && rotation.enabled && !rotation.separateAxes && [0, 3].includes(rotation.curve.minMaxState)
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.y, velocity.z].every(finiteRange)
    && zeroOrbitCurves.every(axis => zeroCurve(velocity[axis])) && [velocity.orbitalZ, velocity.radial].every(zeroCurve)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && finiteRange(burst.countCurve)
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0
    && (!uv.enabled ? custom.vectorComponentCount0 === 4
      : custom.vectorComponentCount0 === 2 && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0
        && uv.tilesX === 5 && uv.tilesY === 3 && uv.uvChannelMask === -1 && uv.cycles === 1
        && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true && finiteRange(uv.frameOverTime));
}
function hasWorldRectangleRolledBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation,
    EmissionModule: emission, UVModule: uv, CustomDataModule: custom, ClampVelocityModule: limit } = source;
  const [burst] = emission.m_Bursts;
  const finiteRange = (value: ParticleCurve | undefined) => value?.minMaxState === 3
    && [value.minScalar, value.scalar].every(Number.isFinite);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 18 && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && !shape.sphericalDirectionAmount && !shape.alignToDirection && (!shape.m_Texture || shape.m_Texture.m_PathID === '0')
    && axes.every(axis => shape.m_Rotation[axis] === 0 && Number.isFinite(shape.m_Position[axis])
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !initial.rotation3D && initial.randomizeRotationDirection === 0 && finiteRange(initial.startRotation)
    && (initial.size3D ? [initial.startSize, initial.startSizeY, initial.startSizeZ].every(finiteRange) : finiteRange(initial.startSize))
    && initial.startSpeed.minMaxState === 0 && Number.isFinite(initial.startSpeed.scalar) && initial.startSpeed.scalar >= 0
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 0 && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.y, velocity.z].every(finiteRange)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && Number.isSafeInteger(burst.cycleCount) && burst.cycleCount >= 0
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && (!limit.enabled || (!limit.separateAxis && !limit.inWorldSpace))
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0
    && (initial.size3D ? !uv.enabled && custom.vectorComponentCount0 === 4
      : custom.vectorComponentCount0 === 2 && uv.enabled && uv.mode === 0 && uv.timeMode === 0
        && uv.animationType === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.cycles === 1 && uv.uvChannelMask === -1
        && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
        && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar));
}
function hasWorldGridCustomStream(source: CharacterWorldParticleSource): boolean {
  const custom = source.CustomDataModule, uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0
    && [custom.vector0_0,custom.vector0_1,custom.vector0_2,custom.vector0_3].every(curve => curve && [0,1,2,3].includes(curve.minMaxState))
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 3;
}
export function isWorldRectangleViewStreamAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, CustomDataModule: custom, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 18 && !initial.size3D && !initial.rotation3D
    && axes.every(axis => shape.m_Rotation[axis] === 0)
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.uvChannelMask === -1 && uv.tilesX === 2 && uv.tilesY === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 3
    && uv.startFrame.minScalar >= 0 && uv.startFrame.scalar <= 1
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && !renderer.m_ApplyActiveColorSpace
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

export function isWorldGridCustomStreamBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldGridCustomStream(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && renderer.m_SortMode === 3 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

function hasWorldForceCircleStream(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, ForceModule: force, CustomDataModule: custom, EmissionModule: emission } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && force.enabled && force.inWorldSpace && !force.randomizePerFrame
    && [force.x, force.y, force.z].every(curve => curve.minMaxState === 3
      && Number.isFinite(curve.minScalar) && Number.isFinite(curve.scalar))
    && zeroCurve(force.z) === true && emission.enabled && !emission.m_Bursts.length
    && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 4;
}

function hasWorldHalfCircleRadialSmoke(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 180 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.radius.spread === 0 && Number.isFinite(shape.radius.value) && shape.radius.value > 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && velocity.enabled && !velocity.inWorldSpace && velocity.radial?.minMaxState === 1
    && velocity.speedModifier.minMaxState === 0 && Number.isFinite(velocity.speedModifier.scalar) && velocity.speedModifier.scalar > 0
    && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled
    && !source.NoiseModule.enabled && !source.UVModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 1
    && custom.vectorComponentCount0 === 4 && custom.vectorComponentCount1 === 4
    && custom.vector0_0.minMaxState === 2
    && [custom.vector0_2, custom.vector0_3].every(curve => curve?.minMaxState === 0 && Number.isFinite(curve.scalar))
    && [custom.vector1_1, custom.vector1_2].every(curve => curve?.minMaxState === 3
      && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar));
}

function hasWorldMixedCircleRampBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, ClampVelocityModule: limit, ForceModule: force,
    UVModule: uv, EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  const finiteRange = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value > 0 && shape.arc.value <= 360 && !shape.arc.spread
    && shape.radius.mode === 0 && !shape.radius.spread && Number.isFinite(shape.radius.value) && shape.radius.value > 0
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1 && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => Number.isFinite(shape.m_Rotation[axis]) && shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0)
    && !initial.size3D && !initial.rotation3D && finiteRange(initial.startRotation)
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => finiteRange(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && (!force.enabled || (force.inWorldSpace && !force.randomizePerFrame
      && zeroCurve(force.x) === true && zeroCurve(force.z) === true && finiteRange(force.y)))
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === 1
    && uv.tilesX === 4 && uv.tilesY === 4 && !uv.flipU && !uv.flipV && uv.frameOverTime.minMaxState === 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0
    && [custom.vector0_0, custom.vector0_1, custom.vector0_2, custom.vector0_3]
      .every(value => value && [0, 3].includes(value.minMaxState) && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar));
}

function hasWorldRotatedSphereDistanceAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission, InitialModule: initial, UVModule: uv, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 0 && shape.radius.mode === 0 && shape.radius.spread === 0 && shape.radius.value > 0
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && shape.m_Rotation.x === 0 && Math.abs(shape.m_Rotation.y) === 180 && shape.m_Rotation.z === 0
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0)
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1 && shape.randomPositionAmount > 0
    && shape.randomPositionAmount <= 1 && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.ClampVelocityModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.rateOverDistance.minMaxState === 0
    && Number.isFinite(emission.rateOverDistance.scalar) && emission.rateOverDistance.scalar > 0
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.countCurve.minMaxState === 0
    && burst.countCurve.scalar === 1 && burst.cycleCount === 1 && burst.probability === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === 1
    && uv.tilesX === 4 && uv.tilesY === 4 && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && [custom.vector0_0, custom.vector0_1].every(value => value.minMaxState === 0 && Number.isFinite(value.scalar));
}

export function isWorldRotatedSphereDistanceAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldRotatedSphereDistanceAtlas(source)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 2 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_Flip.z === 0 && axes.every(axis => renderer.m_Pivot[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

export function isWorldLocalStreamBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule, custom = source.CustomDataModule;
  const compactRampStream = source.scalingMode === 0 && !source.looping && !source.playOnAwake && source.ShapeModule.enabled
    && source.ShapeModule.type === 10 && source.ShapeModule.arc.mode === 0
    && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0
    && custom.vectorComponentCount0 === 2 && [custom.vector0_0, custom.vector0_1].every(curve => curve.minMaxState === 0);
  const maskedRectangle = hasWorldGrayscaleRectangleStream(source);
  return source.moveWithTransform === 1 && (source.ShapeModule.type === 10 || hasWorldRectangleStreamShapeMix(source) || maskedRectangle)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38'
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
    && ((renderer.m_SortMode === 2 && renderer.m_MaxParticleSize === 2)
      || (renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
        && (hasWorldForceCircleStream(source) || hasWorldMixedCircleRampBurst(source)))
      || (renderer.m_MaxParticleSize === 10 && (hasWorldRampCustom2(source) || hasWorldRampCustom1(source))
        && (renderer.m_SortMode === 2 || (renderer.m_SortMode === 1
          && (isTiltedWorldCircleBurst(source) || hasWorldPlanarRampBurstVelocity(source)))))
      || ((compactRampStream || maskedRectangle) && renderer.m_SortMode === 2 && renderer.m_MaxParticleSize === 10))
    && !renderer.m_ApplyActiveColorSpace
    && uv.enabled && uv.mode === 0 && uv.uvChannelMask === 1 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 0 && uv.frameOverTime.minMaxState === 1;
}
export function isWorldPlanarRampBurstBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldPlanarRampBurstVelocity(source) && hasWorldRampCustom2(source) && isWorldLocalStreamBillboard(source, renderer);
}

export function isWorldLoopingRampStream(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLoopingWorldRampEmission(source) && hasWorldRampCustom1(source) && isWorldLocalStreamBillboard(source, renderer);
}
function isWorldLoopingLocalAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission,
    UVModule: uv, CustomDataModule: custom } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.radius.mode === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === 1
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && (zeroCurve(uv.frameOverTime) === true
      || (uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1))
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 2 && renderer.m_MaxParticleSize === 2 && renderer.m_MinParticleSize === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && renderer.m_Flip.x === .5 && renderer.m_Flip.y === .5 && renderer.m_Flip.z === 0
    && axes.every(axis => renderer.m_Pivot[axis] === 0);
}
function hasWorldEdgeRampBursts(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, UVModule: uv,
    EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 12 && shape.arc.mode === 0 && !shape.arc.spread && shape.radius.mode === 0 && !shape.radius.spread
    && Number.isFinite(shape.radius.value) && shape.radius.value > 0 && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1 && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && !source.ForceModule.enabled && !source.ClampVelocityModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && velocity.inWorldSpace && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis=>zeroCurve(velocity[axis]))
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.countCurve.minMaxState === 3
    && [burst.countCurve.scalar, burst.countCurve.minScalar].every(count=>Number.isSafeInteger(count) && count > 0)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === 1
    && uv.tilesX === 4 && uv.tilesY === 4 && !uv.flipU && !uv.flipV && uv.frameOverTime.minMaxState === 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0;
}

function isOldestStreamBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule;
  return source.scalingMode === 0 && (!source.ShapeModule.enabled || source.ShapeModule.type === 10
    || hasWorldRectangleStreamShapeMix(source) || hasWorldGrayscaleRectangleStream(source) || hasWorldEdgeRampBursts(source))
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38'
    && renderer.m_RenderMode === 0 && [1, 2].includes(renderer.m_RenderAlignment) && !renderer.m_AllowRoll
    && renderer.m_SortMode === 2 && !renderer.m_ApplyActiveColorSpace
    && ([2, 10].includes(renderer.m_MaxParticleSize) || (renderer.m_MaxParticleSize === 5
      && renderer.m_RenderAlignment === 1 && source.moveWithTransform === 1 && !source.looping
      && source.ShapeModule.enabled && source.ShapeModule.type === 10
      && source.CustomDataModule.enabled && source.CustomDataModule.mode0 === 1
      && source.CustomDataModule.vectorComponentCount0 === 2 && source.CustomDataModule.mode1 === 0))
    && uv.enabled && uv.mode === 0 && uv.uvChannelMask === 1 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 0 && uv.frameOverTime.minMaxState === 1;
}
function hasWorldDualCustomCircle(source: CharacterWorldParticleSource): boolean {
  const custom = source.CustomDataModule, uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && custom.enabled && custom.mode0 === 1 && custom.mode1 === 1
    && custom.vectorComponentCount0 === 4 && custom.vectorComponentCount1 === 2
    && [custom.vector0_2, custom.vector0_3].every(value => value && [0, 1, 2, 3].includes(value.minMaxState))
    && [custom.vector1_0, custom.vector1_1].every(value => value && [0, 1].includes(value.minMaxState))
    && uv.enabled && uv.mode === 0 && uv.tilesX === 4 && uv.tilesY === 4 && uv.uvChannelMask === -1
    && uv.animationType === 0 && uv.frameOverTime.minMaxState === 1;
}
function hasWorldDissolveFlameBurst(source: CharacterWorldParticleSource, shapeType: 10 | 12): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, InitialModule: initial, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  const finiteRange = (value: ParticleCurve) => value.minMaxState === 3 && [value.scalar, value.minScalar].every(Number.isFinite);
  return shape.type === shapeType && shape.arc.mode === 3 && shape.arc.value === 360
    && shape.arc.spread === 0 && shape.radius.spread === 0
    && shape.radius.mode === (shapeType === 10 ? 1 : 3)
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0
      && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && !shape.alignToDirection && !shape.sphericalDirectionAmount
    && !source.playOnAwake && !source.prewarm && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && finiteRange(initial.startRotation) && initial.startRotation.minScalar === 0
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && velocity.enabled && zeroOrbitCurves.every(axis => zeroCurve(velocity[axis]))
    && [velocity.orbitalZ, velocity.radial].every(zeroCurve)
    && (shapeType === 10
      ? !velocity.inWorldSpace && shape.randomDirectionAmount === f(.2) && !shape.randomPositionAmount
        && [velocity.x, velocity.y, velocity.z].every(value => value.minMaxState === 2)
      : velocity.inWorldSpace && shape.randomDirectionAmount === 1 && shape.randomPositionAmount === f(1.52)
        && [velocity.x, velocity.y, velocity.z].every(finiteRange))
    && hasWorldDualCustomCircle(shapeType === 10 ? source : { ...source, ShapeModule: { ...shape, type: 10 } });
}
function hasWorldDissolveEdgeStream(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  if (!shape.enabled || shape.type !== 12 || shape.arc.mode !== 0 || shape.arc.value !== 240
    || shape.arc.spread !== 0 || shape.radius.spread !== 0 || !(shape.radius.value > 0)
    || !Number.isFinite(shape.radius.value)
    || !axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0)
    || shape.alignToDirection || shape.randomDirectionAmount || shape.sphericalDirectionAmount
    || source.playOnAwake || source.prewarm || source.NoiseModule.enabled || source.ForceModule.enabled
    || zeroCurve(initial.startSpeed) !== true || initial.startRotation.minMaxState !== 3
    || initial.startRotation.minScalar !== 0 || !Number.isFinite(initial.startRotation.scalar)
    || !velocity.enabled || !velocity.inWorldSpace
    || ![velocity.x, velocity.y, velocity.z].every(input => input.minMaxState === 3
      && [input.scalar, input.minScalar].every(Number.isFinite))
    || ![velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(key => velocity[key])].every(zeroCurve)
    || !emission.enabled || zeroCurve(emission.rateOverTime) !== true || zeroCurve(emission.rateOverDistance) !== true
    || emission.m_Bursts.length !== 1 || burst.time !== 0 || burst.probability !== 1) return false;
  const count = burst.countCurve;
  const swept = shape.radius.mode === 3 && shape.randomPositionAmount === 1 && burst.cycleCount === 1
    && count.minMaxState === 0 && Number.isSafeInteger(count.scalar) && count.scalar > 0;
  const repeated = shape.radius.mode === 0 && shape.randomPositionAmount === 0 && burst.cycleCount === 0
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && count.minMaxState === 3
    && [count.minScalar, count.scalar].every(value => Number.isSafeInteger(value) && value > 0);
  return (swept || repeated) && hasWorldDualCustomCircle({ ...source, ShapeModule: { ...shape, type: 10 } });
}
function hasExternalWorldDissolveCircleBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, VelocityModule: velocity } = source;
  return hasWorldDualCustomCircle(source) && shape.arc.mode === 3 && shape.arc.value === 360
    && shape.radius.mode === 1 && shape.radius.spread === 0 && shape.arc.spread === 0
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0)
    && shape.randomPositionAmount === 1 && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount
    && !source.playOnAwake && !source.prewarm && !shape.alignToDirection
    && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && initial.startRotation.minMaxState === 3 && initial.startRotation.minScalar === 0
    && emission.enabled && !emission.m_Bursts.length
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && velocity.enabled && velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 2)
    && [velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(key => velocity[key])].every(zeroCurve);
}
function hasExternalWorldDissolveEdgeLoop(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, VelocityModule: velocity } = source;
  return shape.type === 12 && shape.radius.mode === 1 && shape.radius.spread === 0 && shape.radius.value > 0
    && shape.radius.speed?.minMaxState === 0 && Number.isFinite(shape.radius.speed.scalar) && shape.radius.speed.scalar > 0
    && shape.arc.mode === 0 && shape.arc.value === 240 && shape.arc.spread === 0
    && shape.randomDirectionAmount === 1 && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !source.playOnAwake && !source.prewarm && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && zeroCurve(initial.startSpeed) === true && initial.startRotation.minMaxState === 3 && initial.startRotation.minScalar === 0
    && emission.enabled && !emission.m_Bursts.length
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && velocity.enabled && velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(key => velocity[key])].every(zeroCurve)
    && hasWorldDualCustomCircle({ ...source, ShapeModule: { ...shape, type: 10 } });
}
export function isWorldDualCustomBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const dissolveEdge = hasWorldDissolveEdgeStream(source);
  const externalEdge = hasExternalWorldDissolveEdgeLoop(source);
  return (externalEdge || hasWorldDualCustomCircle(source) || hasWorldDualCustomEdge(source)) && renderer.m_RenderMode === 0
    && renderer.m_RenderAlignment === 2 && renderer.m_SortMode === 1
    && ((renderer.m_AllowRoll && renderer.m_MaxParticleSize === Math.fround(.07) && !externalEdge)
      || (renderer.m_MaxParticleSize === 100 && !renderer.m_ApplyActiveColorSpace
        && (dissolveEdge ? renderer.m_AllowRoll === (source.ShapeModule.radius.mode === 3)
          : renderer.m_AllowRoll && (externalEdge || hasExternalWorldDissolveCircleBurst(source)
            || hasWorldDissolveFlameBurst(source, 10) || hasWorldDissolveFlameBurst(source, 12)))))
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}
function hasWorldDualCustomEdge(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  return hasWorldDissolveEdgeStream(source) || hasWorldDissolveFlameBurst(source, 12) || (shape.type === 12 && shape.randomDirectionAmount === 0 && shape.randomPositionAmount === 2
    && shape.sphericalDirectionAmount === 0 && !shape.alignToDirection
    && shape.m_Rotation.x === 180 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && (['x', 'y', 'z'] as const).every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0)
    && hasWorldDualCustomCircle({ ...source, ShapeModule: { ...shape, type: 10 } }));
}
export function hasCylinderForceConeVolume(source: CharacterWorldParticleSource): boolean {
  const shape=source.ShapeModule, external=source.ExternalForcesModule;
  return source.moveWithTransform===1 && source.scalingMode===0 && !source.looping && !source.prewarm
    && external?.enabled===true && external.influenceFilter===1 && external.influenceList.length===1
    && external.multiplierCurve.minMaxState===0 && Number.isFinite(external.multiplierCurve.scalar)
    && shape.enabled && shape.type===8 && shape.angle!==undefined && shape.angle>=0 && shape.angle<90
    && shape.radiusThickness===1 && Number.isFinite(shape.length) && shape.length!>0
    && shape.arc.value===360 && shape.arc.mode===0 && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount
    && !shape.randomPositionAmount && !shape.alignToDirection
    && (['x','y','z'] as const).every(axis=>shape.m_Scale[axis]===1 && Number.isFinite(shape.m_Rotation[axis]))
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.NoiseModule.enabled
    && !source.ForceModule.enabled && !source.ClampVelocityModule.enabled;
}
function hasWorldLoopingConeVolume(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission, UVModule: uv } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.playOnAwake
    && !source.prewarm && !source.autoRandomSeed && source.lengthInSec > 0
    && shape.enabled && shape.type === 8 && shape.angle !== undefined && shape.angle > 0 && shape.angle < 90
    && shape.length !== undefined && shape.length > 0 && Number.isFinite(shape.length)
    && shape.radius.mode === 0 && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && !shape.radius.spread
    && shape.radiusThickness === 1 && shape.arc.mode === 0 && shape.arc.value === 360 && !shape.arc.spread
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && Number.isFinite(shape.m_Rotation[axis]))
    && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && range(initial.startSize) && range(initial.startLifetime)
    && range(initial.startSpeed) && range(initial.startRotation) && zeroCurve(initial.gravityModifier) === true
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => range(velocity[axis])) && range(velocity.orbitalY)
    && [velocity.orbitalX, velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve)
    && range(velocity.speedModifier) && source.RotationModule.enabled && !source.RotationModule.separateAxes
    && source.RotationModule.curve.minMaxState === 1 && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ClampVelocityModule.enabled
    && !source.TrailModule?.enabled && !source.ExternalForcesModule?.enabled && !source.CollisionModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && Number.isFinite(emission.rateOverTime.scalar) && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === -1
    && uv.tilesX === 1 && uv.tilesY === 2 && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar)
    && source.CustomDataModule.enabled && source.CustomDataModule.mode0 === 1 && source.CustomDataModule.vectorComponentCount0 === 2
    && source.CustomDataModule.mode1 === 0;
}
export function isWorldLoopingConeLocalBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldLoopingConeVolume(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0);
}

function hasWorldConeVolumeOrbitalBurst(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, velocity = source.VelocityModule, spin = source.RotationBySpeedModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && shape.enabled && shape.type === 8 && shape.angle !== undefined && shape.angle > 0 && shape.angle < 90
    && shape.length !== undefined && Number.isFinite(shape.length) && shape.length > 0
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && shape.radius.mode === 0 && shape.radius.spread === 0
    && shape.radiusThickness >= 0 && shape.radiusThickness <= 1 && shape.arc.value === 360 && shape.arc.mode === 0 && shape.arc.spread === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && Number.isFinite(shape.m_Rotation[axis]))
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => zeroCurve(velocity[axis]))
    && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve)
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(axis =>
      axis?.minMaxState === 1 && Number.isFinite(axis.scalar))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && spin?.enabled === true && !spin.separateAxes && spin.curve.minMaxState === 3
    && Number.isFinite(spin.curve.minScalar) && Number.isFinite(spin.curve.scalar)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled;
}
function hasLocalTiltedCircleBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radiusThickness === 0
    && shape.arc.mode === 3 && shape.arc.spread === 0 && shape.arc.value === 360
    && (shape.m_Rotation.x !== 0 || shape.m_Rotation.y !== 0)
    && axes.every(axis => shape.m_Scale[axis] === 1 && Number.isFinite(shape.m_Rotation[axis]))
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && !source.RotationModule.enabled
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 3;
}

function hasLocalConeVolumeJitter(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 8 && shape.angle === 0 && shape.radiusThickness === 1
    && shape.radius.mode === 0 && shape.length !== undefined && Number.isFinite(shape.length) && shape.length > 0
    && shape.arc.value === 360 && shape.arc.mode === 3 && shape.arc.spread === 0
    && shape.m_Rotation.x === -90 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && axes.every(axis => shape.m_Scale[axis] === 1)
    && Number.isFinite(shape.randomPositionAmount) && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D
    && !source.VelocityModule.enabled && !source.RotationModule.enabled
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true;
}

function hasZeroAngleConeVolume(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 8 && shape.angle === 0 && shape.radiusThickness === 1
    && Number.isFinite(shape.length) && shape.length! > 0 && shape.arc.value === 360 && shape.arc.mode === 0
    && (['x', 'y', 'z'] as const).every(axis => shape.m_Scale[axis] === 1 && shape.m_Rotation[axis] === 0);
}
function hasWorldFlatConeVolumeBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, EmissionModule: emission } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && shape.enabled && shape.type === 8 && shape.angle !== undefined && shape.angle > 0 && shape.angle < 90
    && shape.length !== undefined && Number.isFinite(shape.length) && shape.length > 0
    && Number.isFinite(shape.radius.value) && shape.radius.value > 0 && shape.radius.mode === 0 && shape.radius.spread === 0
    && shape.radiusThickness === 1 && shape.arc.value === 360 && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 0 && shape.m_Scale.z === 1
    && shape.m_Rotation.x === -90 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && velocity.enabled && velocity.inWorldSpace && axes.every(axis => [0, 1].includes(velocity[axis].minMaxState))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length > 0 && !source.NoiseModule.enabled && !source.ForceModule.enabled;
}
function hasWorldFlatConeMeshBurst(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, RotationModule: rotation, CustomDataModule: custom } = source;
  const finiteRange = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(finiteRange)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(finiteRange)
    && !source.RotationBySpeedModule?.enabled && !source.UVModule.enabled && !custom.enabled
    && custom.mode0 === 0 && custom.mode1 === 0;
}
function hasWorldConeXYZMeshBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission } = source;
  return hasWorldFlatConeMeshBurst(source) && source.moveWithTransform === 1 && source.scalingMode === 0
    && !source.looping && !source.prewarm && !source.playOnAwake && shape.enabled && shape.type === 4
    && shape.angle !== undefined && shape.angle > 0 && shape.angle < 90 && shape.radius.mode === 0
    && Number.isFinite(shape.radius.value) && shape.radius.value > 0 && shape.radiusThickness === 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Scale[axis] === 1)
    && shape.m_Rotation.x === -90 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length > 0;
}
function hasWorldConeDistanceNoise(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, NoiseModule: noise, EmissionModule: emission, InitialModule: initial } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 4 && shape.angle !== undefined && shape.angle > 0 && shape.angle < 90
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && shape.radius.mode === 0 && shape.radius.spread === 0
    && shape.arc.value === 360 && shape.arc.mode === 0 && shape.arc.spread === 0 && shape.radiusThickness === 1
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0)
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === -90 && shape.m_Rotation.z === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.rateOverDistance.minMaxState === 0
    && emission.rateOverDistance.scalar > 0 && Number.isFinite(emission.rateOverDistance.scalar) && !emission.m_Bursts.length
    && noise.enabled && noise.quality === 1 && noise.octaves === 2 && noise.separateAxes && !noise.remapEnabled
    && [noise.strength, noise.strengthY, noise.strengthZ].every(value => value?.minMaxState === 2)
    && !initial.rotation3D && !initial.size3D && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled;
}

export function isWorldConeDistanceNoiseBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldConeDistanceNoise(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldConePositionJitter(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, ForceModule: force, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 4 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.radius.spread === 0 && shape.radius.value > 0
    && Number.isFinite(shape.randomPositionAmount) && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && Number.isFinite(shape.m_Rotation[axis]))
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace
    && [velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(axis => velocity[axis])].every(curve => zeroCurve(curve) === true)
    && force.enabled && force.inWorldSpace && !force.randomizePerFrame && zeroCurve(force.x) === true && zeroCurve(force.z) === true
    && force.y?.minMaxState === 3 && [force.y.scalar, force.y.minScalar].every(Number.isFinite)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar);
}

function hasWorldConeOffsetOrbit(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, UVModule: uv } = source;
  const finiteRange = (curve?: ParticleCurve) => curve?.minMaxState === 3
    && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 4 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.radius.spread === 0 && shape.radius.value > 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && Number.isFinite(shape.m_Rotation[axis]))
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && finiteRange(velocity.orbitalY) && finiteRange(velocity.orbitalOffsetY)
    && [velocity.orbitalX, velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetZ].every(curve => zeroCurve(curve) === true)
    && velocity.radial?.minMaxState === 0 && velocity.radial.scalar > 0 && Number.isFinite(velocity.radial.scalar)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar);
}

export function hasWorldConeRandomDirection(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 4 && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && [0, 1].includes(shape.radiusThickness) && shape.arc.value === 360 && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.radius.spread === 0
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && zeroCurve(source.InitialModule.startRotation) === true && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && (['x', 'y', 'z'] as const).every(axis => shape.m_Scale[axis] === 1 && Number.isFinite(shape.m_Rotation[axis]));
}
function hasWorldGrayscaleRectangleStream(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv,
    VelocityModule: velocity, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.playOnAwake && !source.looping && !source.prewarm
    && !source.SubModule?.enabled && source.stopAction === 0 && shape.enabled && shape.type === 18 && shape.placementMode === 0
    && !!shape.m_Texture?.m_PathID && shape.m_Texture.m_PathID !== '0' && shape.m_TextureClipChannel === 3
    && shape.m_TextureClipThreshold === 0 && shape.m_TextureAlphaAffectsParticles === true
    && shape.m_TextureColorAffectsParticles === true && !shape.m_TextureBilinearFiltering
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => Number.isFinite(shape.m_Position[axis]) && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0)
    && !initial.size3D && !initial.rotation3D && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && velocity.enabled && !velocity.inWorldSpace
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 3 && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0
    && [burst.countCurve.minScalar, burst.countCurve.scalar].every(value => Number.isSafeInteger(value) && value >= 0)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.uvChannelMask === 1 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 0 && uv.cycles === 1 && uv.frameOverTime.minMaxState === 1
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 4
    && [custom.vector0_0, custom.vector0_1].every(value => value.minMaxState === 3)
    && [custom.vector0_2, custom.vector0_3].every(value => value?.minMaxState === 0);
}
export function isWorldGrayscaleRectangleStream(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldGrayscaleRectangleStream(source) && isWorldLocalStreamBillboard(source, renderer);
}
function hasWorldRectangleStreamShapeMix(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, uv = source.UVModule, custom = source.CustomDataModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 18 && shape.placementMode === 0
    && shape.randomDirectionAmount >= 0 && shape.randomDirectionAmount <= 1
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && shape.sphericalDirectionAmount === 0 && !shape.alignToDirection
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && axes.every(axis => Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 4 && uv.tilesY === 4 && uv.frameOverTime.minMaxState === 1;
}
export function hasExternalWorldMaskedRectangle(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, noise = source.NoiseModule, uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 18 && shape.placementMode === 0 && shape.m_TextureClipChannel === 0
    && shape.m_Texture?.m_PathID !== '0' && shape.m_TextureClipThreshold === f(.01)
    && shape.m_TextureAlphaAffectsParticles === false && shape.m_TextureColorAffectsParticles === false
    && shape.m_TextureBilinearFiltering === false && shape.randomDirectionAmount === 1
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
    && Number.isFinite(shape.m_Rotation.z) && shape.m_Scale.x === f(14.8) && shape.m_Scale.y === f(13.8) && shape.m_Scale.z === 1
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.VelocityModule.enabled
    && noise.enabled && noise.quality === 1 && noise.octaves === 2 && noise.separateAxes === true
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar);
}

function hasWorldRandomMediumRectangle(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, noise = source.NoiseModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 18 && shape.randomDirectionAmount === 1 && shape.sphericalDirectionAmount === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.z === 0
    && ((shape.randomPositionAmount === 1 && shape.m_Rotation.y === 0)
      || (shape.randomPositionAmount === 0 && [0, 180].includes(shape.m_Rotation.y) && !shape.alignToDirection))
    && axes.every(axis => shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && noise.enabled && noise.quality === 1 && noise.octaves === 2 && noise.separateAxes === true;
}
function hasWorldRadialRectangleBursts(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, emission = source.EmissionModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 18 && shape.m_Texture?.m_PathID === '0'
    && shape.randomDirectionAmount === 1 && shape.sphericalDirectionAmount === 1 && !shape.randomPositionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && Number.isFinite(shape.m_Position[axis])
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 2 && emission.m_Bursts.every(burst => burst.time === 0 && burst.probability === 1
      && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0)
    && emission.m_Bursts[0].cycleCount === 2 && emission.m_Bursts[0].countCurve.minMaxState === 3
    && emission.m_Bursts[1].cycleCount === 0 && emission.m_Bursts[1].countCurve.minMaxState === 0;
}
export function isWorldRadialRectangleBurstBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldRadialRectangleBursts(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function hasWorldForceRandomRectangle(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 18 && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
    && Number.isFinite(shape.m_Rotation.z) && shape.randomDirectionAmount === 1 && shape.randomPositionAmount === .5
    && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !source.InitialModule.rotation3D && !source.NoiseModule.enabled
    && [source.InitialModule.startSize, source.InitialModule.startSizeY, source.InitialModule.startSizeZ]
      .every(size => size && [0, 3].includes(size.minMaxState) && Number.isFinite(size.scalar) && Number.isFinite(size.minScalar))
    && source.ForceModule.enabled && !source.ForceModule.inWorldSpace && !source.ForceModule.randomizePerFrame;
}

function isWorldFacingForceLeaf(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && !source.NoiseModule.enabled
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && source.RotationModule.enabled && source.RotationModule.separateAxes && !source.RotationBySpeedModule?.enabled
    && source.ForceModule.enabled && !source.ForceModule.inWorldSpace && !source.ForceModule.randomizePerFrame
    && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 1 && source.UVModule.tilesY === 2
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 3 && renderer.m_AllowRoll
    && renderer.m_SortMode === 3 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldMediumNoiseBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const noise = source.NoiseModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && ((source.ShapeModule.type === 10 && source.ShapeModule.randomDirectionAmount === 1)
      || hasWorldRandomMediumRectangle(source))
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && noise.enabled && noise.quality === 1 && noise.octaves === 2 && noise.separateAxes
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function hasWorldCircleAxialOrbit(source: CharacterWorldParticleSource): boolean {
  const velocity = source.VelocityModule;
  const orbit = velocity.orbitalZ;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && velocity.enabled && velocity.inWorldSpace
    && orbit?.minMaxState === 3 && [orbit.scalar, orbit.minScalar].every(Number.isFinite)
    // A pivot offset parallel to a single rotation axis leaves the rotation unchanged.
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.radial].every(zeroCurve)
    && velocity.orbitalOffsetZ !== undefined && [0, 3].includes(velocity.orbitalOffsetZ.minMaxState)
    && [velocity.orbitalOffsetZ.scalar, velocity.orbitalOffsetZ.minScalar].every(Number.isFinite);
}

export function isWorldCircleOrbitViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const speed = renderer.m_VelocityScale ?? 0, length = renderer.m_LengthScale ?? 0;
  return hasWorldCircleAxialOrbit(source)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && renderer.m_CameraVelocityScale === 0
    && Number.isFinite(speed) && speed > 0 && Number.isFinite(length) && length > 0
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true;
}

// Authored damage-phase ON/OFF players can drive a looping Circle sheet
// through the existing camera stretch and youngest-first billboard paths.
function hasWorldEmptyCollisionLoop(source: CharacterWorldParticleSource): boolean {
  const collision = source.CollisionModule, uv = source.UVModule, velocity = source.VelocityModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.playOnAwake
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && Number.isFinite(velocity.speedModifier.scalar)
    && collision?.enabled === true && collision.type === 1 && collision.collisionMode === 1
    && collision.quality === 0 && collision.collidesWith.m_Bits === 256
    && !collision.collisionMessages && !collision.colliderForce && !collision.interiorCollisions
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0
    && zeroCurve(source.EmissionModule.rateOverTime) === true && zeroCurve(source.EmissionModule.rateOverDistance) === true
    && source.EmissionModule.m_Bursts.length === 1 && source.EmissionModule.m_Bursts.every(burst => burst.time === 0
      && burst.cycleCount === 0 && burst.countCurve.minMaxState === 3
      && burst.countCurve.scalar === 1 && burst.countCurve.minScalar === 1
      && burst.repeatInterval > 0 && Number.isFinite(burst.repeatInterval));
}
/** A stationary authored World burst whose selected 2D collision layer is empty in the prefab. */
export function hasWorldEmptyCollisionStationaryCircle(source: CharacterWorldParticleSource): boolean {
  const { CollisionModule: collision, ShapeModule: shape, InitialModule: initial, EmissionModule: emission } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.arc.value === 360 && shape.radius.value > 0 && shape.radiusThickness === f(.7)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && zeroCurve(initial.gravityModifier) === true && !source.VelocityModule.enabled && !source.NoiseModule.enabled
    && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && collision?.enabled === true && collision.type === 1 && collision.collisionMode === 1 && collision.quality === 0
    && collision.collidesWith.m_Bits === 256 && collision.collidesWithDynamic === false
    && !collision.collisionMessages && !collision.colliderForce && !collision.interiorCollisions
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts.every(burst => burst.time === 0 && burst.cycleCount === 15
      && burst.repeatInterval === f(.05) && burst.probability === 1
      && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1);
}

export function isWorldEmptyCollisionLoopView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldEmptyCollisionLoop(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function isIdentityParticleNoiseRemap(value: ParticleCurve | undefined): boolean {
  const keys = value?.maxCurve?.m_Curve;
  return value?.minMaxState === 1 && value.scalar === 1 && keys?.length === 2
    && value.maxCurve.m_PreInfinity === 2 && value.maxCurve.m_PostInfinity === 2
    && keys[0].time === 0 && keys[0].value === 0 && keys[0].outSlope === 1 && keys[0].weightedMode === 0
    && keys[1].time === 1 && keys[1].value === 1 && keys[1].inSlope === 1 && keys[1].weightedMode === 0;
}

function hasLoopingWorldCircleSizeNoise(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, NoiseModule: noise, EmissionModule: emission, InitialModule: initial } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.playOnAwake === true && source.looping
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && shape.m_Scale.z === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0) && !initial.size3D && !initial.rotation3D
    && emission.enabled && [0, 1].includes(emission.rateOverTime.minMaxState)
    && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && !noise.separateAxes && noise.remapEnabled
    && [noise.remap, noise.remapY, noise.remapZ].every(isIdentityParticleNoiseRemap)
    && noise.strength.minMaxState === 2 && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && noise.sizeAmount.minMaxState === 0 && noise.sizeAmount.scalar >= 0 && Number.isFinite(noise.sizeAmount.scalar)
    && zeroCurve(noise.rotationAmount) === true && noise.scrollSpeed.minMaxState === 0 && Number.isFinite(noise.scrollSpeed.scalar);
}

function hasLocalPlanarIdentityRemapNoise(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, NoiseModule: noise } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.m_Position.z === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && noise.separateAxes && noise.remapEnabled
    && [noise.remap, noise.remapY, noise.remapZ].every(isIdentityParticleNoiseRemap)
    && [noise.strength, noise.strengthY].every(value => value?.minMaxState === 0 && Number.isFinite(value.scalar))
    && zeroCurve(noise.strengthZ) === true
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && [noise.rotationAmount, noise.sizeAmount].every(value => zeroCurve(value) === true);
}

function hasWorldShapeOnlyDistanceNoiseMesh(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, initial = source.InitialModule, velocity = source.VelocityModule;
  const emission = source.EmissionModule, noise = source.NoiseModule, uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && !source.looping && source.playOnAwake === true
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && shape.m_Scale.x > 0 && shape.m_Scale.y === shape.m_Scale.x && shape.m_Scale.z === shape.m_Scale.x
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true && zeroCurve(initial.startRotation) === true
    && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.rateOverDistance.minMaxState === 0
    && emission.rateOverDistance.scalar > 0 && !emission.m_Bursts.length
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && noise.separateAxes && noise.remapEnabled
    && [noise.strength, noise.strengthY, noise.strengthZ].every(value => value?.minMaxState === 3)
    && [noise.remap, noise.remapY, noise.remapZ].every(isIdentityParticleNoiseRemap)
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && [noise.rotationAmount, noise.sizeAmount].every(value => zeroCurve(value) === true)
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.timeMode === 0 && uv.animationType === 0
    && uv.tilesX === 1 && uv.tilesY === 1 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && zeroCurve(uv.startFrame) === true;
}

export function isWorldShapeOnlyDistanceNoiseMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldShapeOnlyDistanceNoiseMesh(source) && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 4
    && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalPlanarEdgeBurst(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, initial = source.InitialModule, velocity = source.VelocityModule;
  const emission = source.EmissionModule, uv = source.UVModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && source.playOnAwake === false
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 90
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0 && emission.m_Bursts[0].cycleCount === 1
    && emission.m_Bursts[0].countCurve.minMaxState === 0 && emission.m_Bursts[0].countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.cycles === 1 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar);
}

function hasWorldAlphaMaskedRectangleBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv, VelocityModule: velocity } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.playOnAwake && !source.looping
    && !source.prewarm && !source.SubModule?.enabled && source.stopAction === 0
    && shape.enabled && shape.type === 18 && shape.placementMode === 0
    && !!shape.m_Texture?.m_PathID && shape.m_Texture.m_PathID !== '0' && shape.m_TextureClipChannel === 3
    && shape.m_TextureClipThreshold === 0 && shape.m_TextureAlphaAffectsParticles === true
    && !shape.m_TextureColorAffectsParticles && !shape.m_TextureBilinearFiltering
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar);
}

export function isWorldAlphaMaskedRectangleView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldAlphaMaskedRectangleBurst(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 0 && renderer.m_MaxParticleSize === 10
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function hasWorldMaskedRectangleAwake(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && source.playOnAwake === true
    && !source.looping && !source.prewarm && !source.SubModule?.enabled && source.stopAction === 0
    && shape.enabled && shape.type === 18 && !!shape.m_Texture?.m_PathID && shape.m_Texture.m_PathID !== '0'
    && shape.m_TextureClipChannel === 3 && shape.m_TextureAlphaAffectsParticles === true
    && !shape.m_TextureColorAffectsParticles && !shape.m_TextureBilinearFiltering;
}

function hasWorldMaskedRectangleRate(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, emission = source.EmissionModule, uv = source.UVModule;
  const velocity = source.VelocityModule;
  return hasWorldMaskedRectangleAwake(source) && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && zeroCurve(source.InitialModule.startSpeed) === true
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0 && shape.m_Scale[axis] > 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && Number.isFinite(emission.rateOverTime.scalar) && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 0
    && (!velocity.enabled || (!velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 0)
      && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
      && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1))
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 1 && uv.rowMode === 0
    && uv.tilesX === 4 && uv.tilesY === 4 && Number.isInteger(uv.rowIndex) && uv.rowIndex! >= 0 && uv.rowIndex! < 4
    && [0, 1].includes(uv.frameOverTime.minMaxState) && [0, 3].includes(uv.startFrame.minMaxState) && uv.cycles === 1;
}

export function isWorldMaskedRectangleLocalMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldMaskedRectangleRate(source) && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 2
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldShapeOnlyDistanceSprite(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule, velocity = source.VelocityModule, emission = source.EmissionModule;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && !source.looping && source.playOnAwake === true
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startSpeed) === true
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.rateOverDistance.minMaxState === 0
    && emission.rateOverDistance.scalar > 0 && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 1 && (uv.sprites?.length ?? 0) > 1 && uv.timeMode === 0 && uv.animationType === 0
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 3 && uv.cycles === 1
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2 && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
export function isWorldControlledCircleView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule;
  if (source.moveWithTransform !== 1 || source.scalingMode !== 0 || source.playOnAwake || source.prewarm
    || source.autoRandomSeed || !source.ShapeModule.enabled || source.ShapeModule.type !== 10
    || source.InitialModule.rotation3D || source.RotationModule.enabled || source.RotationBySpeedModule?.enabled
    || source.NoiseModule.enabled || source.ForceModule.enabled || source.EmissionModule.m_Bursts.length
    || !uv.enabled || uv.mode !== 0 || uv.timeMode !== 0 || uv.animationType !== 0 || uv.cycles !== 1
    || uv.uvChannelMask !== -1 || uv.flipU || uv.flipV
    || !renderer.m_UseCustomVertexStreams || renderer.m_VertexStreams.join(',') !== '0,3,4,32'
    || renderer.m_RenderAlignment !== 0 || renderer.m_AllowRoll) return false;
  if (renderer.m_RenderMode === 1) return source.looping && !source.InitialModule.size3D
    && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
    && renderer.m_CameraVelocityScale === 0 && [Math.fround(.03), Math.fround(.06)].includes(renderer.m_VelocityScale ?? NaN)
    && renderer.m_LengthScale === 4 && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && uv.tilesX === 2 && uv.tilesY === 3;
  return renderer.m_RenderMode === 0 && renderer.m_SortMode === 3 && renderer.m_MaxParticleSize === 10
    && source.EmissionModule.rateOverDistance.minMaxState === 0 && source.EmissionModule.rateOverDistance.scalar > 0
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 3
    && ((uv.tilesX === 2 && uv.tilesY === 2 && !source.looping && source.InitialModule.size3D && !source.VelocityModule.enabled)
      || (uv.tilesX === 3 && uv.tilesY === 3 && source.looping && !source.InitialModule.size3D && source.VelocityModule.enabled));
}

// Shape-only World particles retain emitter scale at birth, while
// their initial speed and velocity-aligned mesh size use world units.
function hasWorldShapeOnlyCircleStretch(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv, VelocityModule: velocity } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.value === 360 && shape.arc.mode === 0 && shape.radius.mode === 0
    && shape.radiusThickness === .5 && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && shape.m_Scale.z === 5
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && initial.startSpeed.minMaxState === 3 && Number.isFinite(initial.startSpeed.scalar) && initial.startSpeed.scalar < 0
    && Number.isFinite(initial.startSpeed.minScalar) && initial.startSpeed.minScalar < 0
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && velocity.inWorldSpace && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.radial?.minMaxState === 0 && velocity.radial.scalar === 1
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.repeatInterval === f(.1) && burst.countCurve.minMaxState === 3
    && Number.isSafeInteger(burst.countCurve.minScalar) && burst.countCurve.minScalar > 0
    && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar >= burst.countCurve.minScalar
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 1 && uv.rowMode === 0 && uv.rowIndex === 3 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar)
    && uv.cycles === 1 && !uv.flipU && !uv.flipV;
}

export function hasWorldExternalLoopingCircleVelocityMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv, VelocityModule: velocity } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && source.playOnAwake === false
    && !source.prewarm && source.autoRandomSeed === false && source.stopAction === 3
    && Number.isFinite(source.lengthInSec) && source.lengthInSec > 0
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && [initial.startSpeed, initial.startSize, initial.startSizeY, initial.startSizeZ, initial.gravityModifier].every(curve =>
      curve?.minMaxState === 3 && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar))
    && velocity.enabled && velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(key => velocity[key])].every(zeroCurve)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.repeatInterval > 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 3 && burst.countCurve.scalar === 1 && burst.countCurve.minScalar === 1
    && uv.enabled && uv.mode === 0 && uv.animationType === 0 && uv.timeMode === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar)
    && uv.cycles === 1 && !uv.flipU && !uv.flipV;
}

export function hasWorldExternalLoopingBoxBillboard(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv,
    VelocityModule: velocity, RotationModule: rotation } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.playOnAwake
    && !source.prewarm && source.autoRandomSeed === false && source.stopAction === 3 && source.lengthInSec > 0
    && shape.enabled && shape.type === 5 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.m_Scale.x > 0 && shape.m_Scale.y > 0 && shape.m_Scale.z === 0
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.boxThickness?.[axis] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(curve =>
      curve?.minMaxState === 3 && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar))
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 2)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.repeatInterval > 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 3 && burst.countCurve.scalar === 1 && burst.countCurve.minScalar === 1
    && uv.enabled && uv.mode === 0 && uv.animationType === 0 && uv.timeMode === 0 && uv.tilesX === 4 && uv.tilesY === 2
    && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 1 && uv.cycles === 1 && !uv.flipU && !uv.flipV;
}

export function hasWorldShapeOnlyCircleVelocityMesh(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, initial = source.InitialModule, uv = source.UVModule;
  const emission = source.EmissionModule;
  const burst = emission.m_Bursts[0];
  const repeatingBurst = !source.playOnAwake && zeroCurve(emission.rateOverTime) === true
    && initial.startSpeed.minMaxState === 3 && initial.startSpeed.minScalar > 0 && initial.startSpeed.scalar > 0
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 100
    && burst.repeatInterval === Math.fround(.01) && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1;
  const singleBurst = !source.playOnAwake && zeroCurve(emission.rateOverTime) === true
    && initial.startSpeed.minMaxState === 3 && initial.startSpeed.minScalar > 0 && initial.startSpeed.scalar > 0
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0;
  const continuous = source.playOnAwake === true && initial.startSpeed.minMaxState === 1
    && Number.isFinite(initial.startSpeed.scalar) && initial.startSpeed.scalar > 0
    && emission.rateOverTime.minMaxState === 0 && Number.isFinite(emission.rateOverTime.scalar)
    && emission.rateOverTime.scalar > 0 && emission.m_Bursts.length === 0;
  const awakeBurst = source.playOnAwake === true && zeroCurve(emission.rateOverTime) === true
    && (initial.startSpeed.minMaxState === 1 || (initial.startSpeed.minMaxState === 3 && initial.startSpeed.minScalar > 0))
    && Number.isFinite(initial.startSpeed.scalar) && initial.startSpeed.scalar > 0
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.probability === 1
    && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && ((burst.cycleCount === 1 && burst.countCurve.minMaxState === 0)
      || (burst.cycleCount === 0 && burst.countCurve.minMaxState === 3 && burst.repeatInterval > 0
        && Number.isFinite(burst.repeatInterval) && Number.isSafeInteger(burst.countCurve.minScalar) && burst.countCurve.minScalar >= 0));
  return source.moveWithTransform === 1 && source.scalingMode === 2 && !source.looping
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && shape.m_Scale.x > 0 && shape.m_Scale.y === shape.m_Scale.x && shape.m_Scale.z === shape.m_Scale.x
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverDistance) === true && (repeatingBurst || singleBurst || continuous || awakeBurst)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 1 && uv.rowMode === 0 && uv.rowIndex === 3 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar)
    && uv.cycles === 1 && !uv.flipU && !uv.flipV;
}

function hasWorldShapeOnlyConeVelocityMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  const scale = shape.m_Scale;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 2 && source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 4 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && scale.x > 0 && scale.y === scale.x && scale.z === scale.x
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && initial.startSpeed.minMaxState === 1
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.countCurve.minMaxState === 3
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 1 && uv.rowMode === 0 && uv.rowIndex === 3 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar)
    && uv.cycles === 1 && !uv.flipU && !uv.flipV;
}

export function isWorldShapeOnlyConeVelocityMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldShapeOnlyConeVelocityMesh(source)
    && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 4 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldCircleAtlasBursts(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.enabled && emission.m_Bursts.length === 1 && emission.m_Bursts.every(burst =>
      burst.time === 0 && burst.probability === 1 && burst.cycleCount === 2 && burst.repeatInterval > 0
      && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0);
}

function hasWorldControlledCircleBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && !source.autoRandomSeed && shape.enabled && shape.type === 10
    && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0) && shape.m_Scale.z === 1
    && !initial.size3D && !initial.rotation3D && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.RotationBySpeedModule?.enabled && velocity.enabled && !velocity.inWorldSpace
    && axes.every(axis => velocity[axis].minMaxState === 3)
    && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
    && velocity.radial?.minMaxState === 0 && velocity.radial.scalar === 1
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 0 && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0;
}

function hasWorldRepeatedCurveOrbit(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission, UVModule: uv,
    CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  const lifetimeCurves = [velocity.x, velocity.y, velocity.z, velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ];
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && !source.autoRandomSeed && shape.enabled
    && shape.radius.mode === 0 && shape.radius.spread === 0 && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && velocity.enabled && !velocity.inWorldSpace
    && lifetimeCurves.every(curve => curve?.minMaxState === 2 && [curve.scalar, curve.minScalar].every(Number.isFinite))
    && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(value => zeroCurve(value) === true)
    && velocity.radial?.minMaxState === 1 && Number.isFinite(velocity.radial.scalar)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount > 1 && Number.isSafeInteger(burst.cycleCount)
    && burst.probability === 1 && burst.repeatInterval > 0 && Number.isFinite(burst.repeatInterval)
    && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar >= 0
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar);
}

function hasWorldCircleRepeatedCurveOrbit(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, burst = source.EmissionModule.m_Bursts[0];
  return shape.type === 10 && shape.randomDirectionAmount === 0 && hasWorldRepeatedCurveOrbit(source)
    && burst.countCurve.minMaxState === 3 && Number.isSafeInteger(burst.countCurve.minScalar)
    && burst.countCurve.minScalar >= 0 && burst.countCurve.minScalar <= burst.countCurve.scalar;
}

function hasWorldEdgeRepeatedCurveOrbit(source: CharacterWorldParticleSource): boolean {
  return source.ShapeModule.type === 12 && source.ShapeModule.randomDirectionAmount === 1
    && hasWorldRepeatedCurveOrbit(source) && source.EmissionModule.m_Bursts[0].countCurve.minMaxState === 0;
}

export function isWorldEdgeRepeatedCurveOrbitStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldEdgeRepeatedCurveOrbit(source) && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 2
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.04) && renderer.m_LengthScale === 1
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= .5
    && renderer.m_Flip.x === .5 && renderer.m_Flip.y === .5 && renderer.m_Flip.z === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldCircleLocalOrbitalBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation, UVModule: uv } = source;
  const burst = source.EmissionModule.m_Bursts[0];
  return hasWorldControlledCircleBurst(source) && shape.radiusThickness === 1
    && initial.startRotation.minMaxState === 3 && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(value => value?.minMaxState === 2
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && [1, 2].includes(uv.tilesX) && uv.startFrame.scalar === .5;
}

export function isWorldCircleLocalOrbitalBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldCircleLocalOrbitalBurst(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0);
}

export function isWorldCircleRadialBurstBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, UVModule: uv } = source;
  return hasWorldControlledCircleBurst(source) && shape.radiusThickness === 0
    && zeroCurve(initial.startRotation) === true && !source.RotationModule.enabled
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(zeroCurve)
    && source.EmissionModule.m_Bursts[0].countCurve.minMaxState === 3
    && uv.tilesX === 2 && uv.startFrame.scalar === 0
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
    && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0);
}

export function hasWorldCirclePaperDistance(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationBySpeedModule: speed, VelocityModule: velocity,
    EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && source.lengthInSec > 0
    && !source.playOnAwake && !source.prewarm && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && speed?.enabled === true && !speed.separateAxes
    && speed.curve.minMaxState === 3 && [speed.curve.scalar, speed.curve.minScalar].every(Number.isFinite)
    && velocity.enabled && !velocity.inWorldSpace && ([...axes, 'orbitalY', 'orbitalOffsetX', 'orbitalOffsetY', 'orbitalOffsetZ'] as const)
      .every(axis => zeroCurve(velocity[axis]) === true)
    && [velocity.orbitalX, velocity.orbitalZ, velocity.radial].every(input => input?.minMaxState === 0 && Number.isFinite(input.scalar))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.rateOverDistance.minMaxState === 0
    && Number.isFinite(emission.rateOverDistance.scalar) && emission.rateOverDistance.scalar > 0 && emission.m_Bursts.length === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true;
}

export function isWorldCircleLocalRoll(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { RotationModule: rotation, VelocityModule: velocity, UVModule: uv } = source;
  return (hasWorldCirclePaperDistance(source) || (!source.RotationBySpeedModule?.enabled
    && (hasLoopingCircleDistanceBursts(source) || hasWorldCircleAtlasBursts(source))))
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && velocity.enabled && !velocity.inWorldSpace && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .25
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isWorldExternalCircleLengthStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, UVModule: uv, EmissionModule: emission } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 0
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.startFrame.minMaxState === 0
    && zeroCurve(uv.frameOverTime) === true && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && (renderer.m_LengthScale ?? 0) > 0
    && Number.isFinite(renderer.m_Pivot.y) && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true;
}

export function isWorldLoopingCircleViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, UVModule: uv, EmissionModule: emission } = source;
  const burst = emission.m_Bursts[0];
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.z) === true
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.repeatInterval === f(.01)
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1 && burst.probability === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(-.08) && renderer.m_LengthScale === 1
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldCircleLengthStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const velocity = source.VelocityModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && velocity.enabled && !velocity.inWorldSpace
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0
    && (renderer.m_LengthScale ?? 0) > 0 && Number.isFinite(renderer.m_LengthScale)
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true;
}
/** The unrolled View stretch has a head-relative longitudinal pivot. */
export function isWorldCircleHeadPivotStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.radius.mode === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace
    && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && Number.isFinite(velocity.speedModifier.scalar) && velocity.speedModifier.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0
    && Number.isFinite(renderer.m_LengthScale) && (renderer.m_LengthScale ?? 0) > 0
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && Number.isFinite(renderer.m_Pivot.y)
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isWorldBurstSpreadSpriteStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const shape = source.ShapeModule, uv = source.UVModule, initial = source.InitialModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.spread === 0
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.timeMode === 0 && uv.animationType === 0
    && uv.cycles === 1 && zeroCurve(uv.frameOverTime) === true && zeroCurve(uv.startFrame) === true
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0
    && Number.isFinite(renderer.m_LengthScale) && (renderer.m_LengthScale ?? 0) > 0
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true;
}
function hasWorldRotatedEdgeBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, ClampVelocityModule: limit } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.radius.value > 0
    && shape.arc.mode === 0 && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 90
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && limit.enabled
    && !limit.separateAxis && limit.magnitude.minMaxState === 2 && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1
    && burst.countCurve.minMaxState === 0 && burst.probability === 1;
}

function isWorldRotatedEdgeGridStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule, pivot = renderer.m_Pivot;
  return hasWorldRotatedEdgeBurst(source)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 3 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && [0, 3].includes(uv.startFrame.minMaxState)
    && uv.startFrame.scalar >= 0 && uv.startFrame.scalar < 1 && (uv.startFrame.minMaxState === 0
      || (uv.startFrame.minScalar >= 0 && uv.startFrame.minScalar <= uv.startFrame.scalar))
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 2
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.09)
    && (renderer.m_LengthScale === 1 || renderer.m_LengthScale === 2)
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && pivot.x === 0 && Math.abs(pivot.y) <= .5 && pivot.z === 0 && axes.every(axis => renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldEdgeGridLengthStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const shape = source.ShapeModule, initial = source.InitialModule, velocity = source.VelocityModule;
  const uv = source.UVModule, emission = source.EmissionModule, pivot = renderer.m_Pivot;
  const repeatsFromEdge = hasWorldPlanarEdgeBurstLoop(source) && velocity.enabled && !source.playOnAwake
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && [uv.startFrame, uv.frameOverTime].every(value => value.minMaxState === 0 && value.scalar >= 0 && value.scalar < 1)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
    && renderer.m_MinParticleSize === 0 && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0
    && renderer.m_LengthScale === 2 && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && pivot.x === 0 && pivot.z === 0 && pivot.y >= 0 && pivot.y <= .5 && axes.every(axis => renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
  if (repeatsFromEdge) return true;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.randomDirectionAmount === 0 && shape.sphericalDirectionAmount === 0 && shape.randomPositionAmount === 0
    && !shape.alignToDirection && axes.every(axis => shape.m_Position[axis] === 0
      && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && [initial.startSpeed, initial.startSize].every(value => value.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar) && value.scalar > 0 && value.minScalar > 0)
    && velocity.enabled && !velocity.inWorldSpace && velocity.y.minMaxState === 3
    && Number.isFinite(velocity.y.scalar) && Number.isFinite(velocity.y.minScalar)
    && velocity.y.scalar >= 0 && velocity.y.minScalar >= 0
    && [velocity.x, velocity.z, ...zeroOrbitCurves.map(axis => velocity[axis]), velocity.orbitalZ, velocity.radial].every(zeroCurve)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0
    && emission.m_Bursts[0].cycleCount === 1 && emission.m_Bursts[0].countCurve.minMaxState === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && [uv.startFrame, uv.frameOverTime].every(value => value.minMaxState === 0
      && Number.isFinite(value.scalar) && value.scalar >= 0 && value.scalar < 1)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === 2
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && pivot.x === 0 && pivot.z === 0 && Number.isFinite(pivot.y) && pivot.y >= 0 && pivot.y <= 1
    && axes.every(axis => renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isWorldSingleSpriteShapeStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const shape = source.ShapeModule, uv = source.UVModule, initial = source.InitialModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.playOnAwake && !source.prewarm
    && shape.enabled && ((shape.type === 10 && source.looping) || (shape.type === 12 && !source.looping))
    && shape.randomDirectionAmount === 0 && shape.sphericalDirectionAmount === 0 && shape.randomPositionAmount === 0
    && !initial.size3D && !initial.rotation3D
    && [initial.startSpeed, initial.startSize].every(value => value.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar) && value.scalar > 0 && value.minScalar > 0)
    && (zeroCurve(initial.startRotation) === true || (initial.startRotation.minMaxState === 3
      && Number.isFinite(initial.startRotation.scalar) && Number.isFinite(initial.startRotation.minScalar)))
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.tilesX === 1 && uv.tilesY === 1
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === -1
    && zeroCurve(uv.frameOverTime) === true && zeroCurve(uv.startFrame) === true && !uv.flipU && !uv.flipV
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_LengthScale === 4
    && [Math.fround(.05), Math.fround(.1)].includes(renderer.m_VelocityScale ?? 0)
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
export function isWorldAlignedCircleVelocityStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const velocity = source.VelocityModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.ExternalForcesModule?.enabled
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && Number.isFinite(renderer.m_VelocityScale) && (renderer.m_VelocityScale ?? 0) > 0
    && Number.isFinite(renderer.m_LengthScale) && (renderer.m_LengthScale ?? -1) >= 0
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true;
}
export function hasWorldParticleKillCollision(source: CharacterWorldParticleSource): boolean {
  const collision = source.CollisionModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !!collision?.enabled && collision.type === 1 && collision.collisionMode === 1 && collision.quality === 0
    && !collision.interiorCollisions && !collision.collisionMessages && !collision.colliderForce
    && Number.isFinite(collision.radiusScale) && collision.radiusScale > 0
    && collision.m_Dampen.minMaxState === 0 && collision.m_Dampen.scalar === 1
    && zeroCurve(collision.m_Bounce) === true && collision.m_EnergyLossOnCollision.minMaxState === 0
    && collision.m_EnergyLossOnCollision.scalar === 1;
}

/** World scalar Stretch with the original transverse and longitudinal pivot. */
export function isWorldDistanceCircleLengthStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && [180, 360].includes(shape.arc.value)
    && shape.radius.mode === 0 && shape.radiusThickness === 1 && !shape.alignToDirection
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && [0, 180].includes(shape.m_Rotation.z)
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && initial.startSpeed.minMaxState === 3 && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.m_Bursts.length === 0
    && emission.rateOverDistance.minMaxState === 2 && emission.rateOverDistance.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.startFrame.minMaxState === 0 && uv.frameOverTime.minMaxState === 0
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === 2
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

/** World Circle distance sparks use the source XYZ size and lifetime ranges. */
export function isWorldAxisDistanceCircleLengthStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 180
    && shape.radius.mode === 0 && shape.radiusThickness === 1 && !shape.alignToDirection
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && initial.size3D && !initial.rotation3D && initial.startSpeed.minMaxState === 3 && zeroCurve(initial.startRotation) === true
    && initial.startLifetime.minMaxState === 2 && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(size =>
      size?.minMaxState === 3 && Number.isFinite(size.scalar) && Number.isFinite(size.minScalar) && size.scalar > 0 && size.minScalar > 0)
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.m_Bursts.length === 0
    && emission.rateOverDistance.minMaxState === 2 && emission.rateOverDistance.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .75 && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === f(.9999)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === 2
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldFixedLengthScalarStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const initial = source.InitialModule, uv = source.UVModule, pivot = renderer.m_Pivot;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && [10, 12].includes(source.ShapeModule.type)
    && !initial.size3D && !initial.rotation3D && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .5
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 5
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === 1
    && Number.isFinite(pivot.x) && Number.isFinite(pivot.y) && pivot.z === 0;
}

function isWorldCircleCollisionStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const initial = source.InitialModule, uv = source.UVModule;
  const speed = initial.startSpeed;
  const scalarStretch = !initial.size3D && renderer.m_MaxParticleSize === 10 && uv.tilesX === 2
    && [0, .75].includes(uv.startFrame.scalar)
    && (speed.minMaxState === 2 || (speed.minMaxState === 3 && speed.scalar < 0 && speed.minScalar < 0));
  const axisSizeStretch = initial.size3D && renderer.m_MaxParticleSize === 5 && renderer.m_VelocityScale === 0
    && renderer.m_LengthScale === 1 && speed.minMaxState === 1
    && ((uv.tilesX === 1 && uv.startFrame.scalar === .5) || (uv.tilesX === 2 && uv.startFrame.scalar === 0));
  return source.ShapeModule.enabled && source.ShapeModule.type === 10 && !initial.rotation3D
    && zeroCurve(initial.startRotation) === true && !source.VelocityModule.enabled
    && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesY === 2
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && (scalarStretch || axisSizeStretch);
}

function hasLocalInwardCircleStreamContact(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, ClampVelocityModule: limit,
    CollisionModule: collision, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && !source.autoRandomSeed && shape.enabled && shape.type === 10
    && shape.radius.mode === 0 && shape.radius.value > 0 && shape.radiusThickness > 0 && shape.radiusThickness <= 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && !shape.randomPositionAmount && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && initial.startSpeed.minMaxState === 0 && initial.startSpeed.scalar < 0
    && Number.isFinite(initial.startSpeed.scalar) && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && velocity.enabled && !velocity.inWorldSpace && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const]
      .every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && Number.isFinite(velocity.speedModifier.scalar) && velocity.speedModifier.scalar > 0
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.magnitude.minMaxState === 1
    && limit.dampen === 1 && zeroCurve(limit.drag) === true
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 1 && Number.isFinite(emission.rateOverTime.scalar)
    && emission.rateOverTime.scalar > 0 && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && collision?.enabled === true && collision.type === 1 && collision.collisionMode === 1 && collision.quality === 0
    && collision.collidesWith.m_Bits === 256 && collision.radiusScale === 1 && collision.minKillSpeed === 0 && collision.maxKillSpeed === 0
    && !collision.interiorCollisions && !collision.collisionMessages && !collision.colliderForce
    && [collision.m_Dampen, collision.m_Bounce, collision.m_EnergyLossOnCollision].every(value => zeroCurve(value) === true);
}

function isLocalInwardCircleStreamStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalInwardCircleStreamContact(source) && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === f(74.1)
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalInwardCircleContact(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, CollisionModule: collision } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomPositionAmount && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.ClampVelocityModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace
    && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.radial?.minMaxState === 0 && velocity.radial.scalar < 0
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && collision?.enabled === true && collision.type === 1 && collision.collisionMode === 1 && collision.quality === 0
    && collision.radiusScale === 1 && collision.collidesWith.m_Bits === 256 && !collision.interiorCollisions
    && !collision.collisionMessages && !collision.colliderForce && collision.minKillSpeed === 0
    && collision.maxKillSpeed === 1000 && -velocity.radial.scalar < collision.maxKillSpeed
    && [collision.m_Dampen, collision.m_Bounce, collision.m_EnergyLossOnCollision].every(curve => zeroCurve(curve) === true);
}

export function isLocalInwardCircleDebris(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule;
  return hasLocalInwardCircleContact(source)
    && uv.enabled && uv.mode === 1 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.sprites?.length === 16 && uv.uvChannelMask === -1
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .9375
    && zeroCurve(uv.frameOverTime) === true
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalAwakeMinSpeedCircleKill(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule, collision = source.CollisionModule, uv = source.UVModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && !initial.size3D && !initial.rotation3D
    && initial.startSpeed.minMaxState === 1 && initial.startSpeed.scalar > 0
    && initial.startSpeed.maxCurve.m_Curve.length >= 2 && initial.startSpeed.maxCurve.m_Curve.every(key => key.value < 0)
    && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && collision?.enabled === true && collision.type === 1 && collision.collisionMode === 1 && collision.quality === 0
    && collision.collidesWith.m_Bits === 256 && collision.interiorCollisions && !collision.collisionMessages && !collision.colliderForce
    && collision.m_Dampen.minMaxState === 0 && collision.m_Dampen.scalar === 1 && zeroCurve(collision.m_Bounce) === true
    && zeroCurve(collision.m_EnergyLossOnCollision) === true
    && typeof collision.minKillSpeed === 'number' && collision.minKillSpeed > 0 && Number.isFinite(collision.minKillSpeed)
    && typeof collision.maxKillSpeed === 'number' && collision.maxKillSpeed > collision.minKillSpeed && Number.isFinite(collision.maxKillSpeed)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar) && uv.startFrame.minMaxState === 0;
}
export function isLocalAwakeMinSpeedCircleKill(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalAwakeMinSpeedCircleKill(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function hasLocalRangeSizeStretch(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule, uv = source.UVModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && initial.size3D && !initial.rotation3D
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value => value?.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar) && value.scalar > 0 && value.minScalar > 0)
    && initial.startSpeed.minMaxState === 2 && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && source.CollisionModule?.enabled === true && source.EmissionModule.rateOverTime.minMaxState === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.uvChannelMask === -1 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .75].includes(uv.startFrame.scalar);
}
function hasLocalCircleSpeedRanges(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, ClampVelocityModule: limit } = source;
  const range = (curve?: ParticleCurve) => curve?.minMaxState === 3 && [curve.minScalar, curve.scalar].every(Number.isFinite);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && !source.autoRandomSeed && shape.enabled && shape.type === 10 && shape.arc.mode === 0
    && shape.arc.value === 360 && shape.radius.mode === 0 && Number.isFinite(shape.radius.value) && shape.radius.value > 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.rotation3D && range(initial.startSpeed) && initial.startSpeed.minScalar > 0 && initial.startSpeed.scalar > 0
    && initial.gravityModifier.minMaxState === 0 && Number.isFinite(initial.gravityModifier.scalar)
    && velocity.enabled && !velocity.inWorldSpace && range(velocity.x) && range(velocity.y) && zeroCurve(velocity.z) === true
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled;
}

function hasLocalCircleRepeatedRangeBillboard(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return hasLocalCircleSpeedRanges(source) && !initial.size3D && zeroCurve(initial.startRotation) === true && !source.NoiseModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 2 && burst.probability === 1
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.countCurve.minMaxState === 3
    && [burst.countCurve.minScalar, burst.countCurve.scalar].every(value => Number.isSafeInteger(value) && value >= 0)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .25, .5, .75].includes(uv.startFrame.scalar);
}

function hasExternalLocalCircleAxisNoiseStretch(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, NoiseModule: noise, UVModule: uv } = source;
  return hasLocalCircleSpeedRanges(source) && initial.size3D && initial.startRotation.minMaxState === 3
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value => value?.minMaxState === 3
      && [value.minScalar, value.scalar].every(size => Number.isFinite(size) && size > 0))
    && noise.enabled && noise.quality === 2 && noise.octaves === 1 && !noise.separateAxes && !noise.remapEnabled
    && zeroCurve(noise.scrollSpeed) === true && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 3 && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
    && (uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === f(2 / 3)
      || uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .5);
}

function hasExternalLocalCircleRangeStretch(source: CharacterWorldParticleSource): boolean {
  if (hasExternalLocalCircleAxisNoiseStretch(source)) return true;
  const { InitialModule: initial, ShapeModule: shape, VelocityModule: velocity, UVModule: uv, ClampVelocityModule: limit } = source;
  const randomRange = (curve?: ParticleCurve): curve is ParticleCurve => curve?.minMaxState === 3
    && [curve.scalar, curve.minScalar].every(Number.isFinite);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.radiusThickness === 0
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && randomRange(initial.gravityModifier)
    && [initial.startSize, initial.startSizeY, initial.startSizeZ, initial.startSpeed].every(curve => randomRange(curve)
      && curve.scalar > 0 && curve.minScalar > 0)
    && velocity.enabled && !velocity.inWorldSpace && randomRange(velocity.x) && randomRange(velocity.y) && zeroCurve(velocity.z) === true
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && [0, .75].includes(uv.startFrame.scalar);
}

export function hasLocalInwardCircleKillStretch(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity,
    CollisionModule: collision, EmissionModule: emission, UVModule: uv } = source;
  const burst = emission.m_Bursts[0];
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && !source.autoRandomSeed && shape.enabled && shape.type === 10
    && shape.radius.mode === 0 && shape.radiusThickness === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && initial.size3D && !initial.rotation3D
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value => value?.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar) && value.scalar > 0 && value.minScalar > 0)
    && initial.startSpeed.minMaxState === 0 && Number.isFinite(initial.startSpeed.scalar) && initial.startSpeed.scalar < 0
    && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && velocity.enabled && !velocity.inWorldSpace && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const]
      .every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.ClampVelocityModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && collision?.enabled === true && collision.type === 1 && collision.collisionMode === 1 && collision.quality === 0
    && !collision.collisionMessages && !collision.colliderForce && !collision.interiorCollisions
    && collision.radiusScale === 1 && !collision.minKillSpeed && collision.maxKillSpeed === 1000
    && zeroCurve(collision.m_Dampen) === true && zeroCurve(collision.m_Bounce) === true
    && collision.m_EnergyLossOnCollision.minMaxState === 0 && collision.m_EnergyLossOnCollision.scalar === 1;
}

function hasLocalCircleBurstStretch(source: CharacterWorldParticleSource): boolean {
  if (hasLocalInwardCircleKillStretch(source)) return true;
  const initial = source.InitialModule, uv = source.UVModule, shape = source.ShapeModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && initial.size3D && !initial.rotation3D
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value => value?.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar) && value.scalar > 0 && value.minScalar > 0)
    && initial.startSpeed.minMaxState === 3 && initial.startSpeed.minScalar > 0 && initial.startSpeed.scalar > 0
    && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && source.ClampVelocityModule.enabled === true && !source.ClampVelocityModule.separateAxis
    && zeroCurve(source.ClampVelocityModule.drag) === true
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2;
}
export function isLocalWorldTrailStretch(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const initial = source.InitialModule, shape = source.ShapeModule, velocity = source.VelocityModule;
  const uv = source.UVModule, emission = source.EmissionModule, trail = source.TrailModule, burst = emission.m_Bursts[0];
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value === 360 && !shape.arc.spread
    && shape.radius.mode === 0 && shape.radius.value === 1 && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && [initial.startSize, initial.startSpeed].every(value => value.minMaxState === 3
      && value.scalar > 0 && value.minScalar > 0 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.z].every(value => value.minMaxState === 1
      && value.maxCurve.m_Curve.length > 0 && value.maxCurve.m_Curve.every(key => key.value === 0 && key.inSlope === 0 && key.outSlope === 0))
    && velocity.y.minMaxState === 1 && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && trail?.enabled === true && trail.worldSpace && !trail.dieWithParticles && !trail.sizeAffectsWidth && trail.sizeAffectsLifetime
    && trail.inheritParticleColor && trail.lifetime.minMaxState === 0 && trail.colorOverLifetime.minMaxState === 3
    && trail.widthOverTrail.minMaxState === 0 && !source.ExternalForcesModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0
    && uv.enabled && uv.timeMode === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.cycles === 1
    && (uv.mode === 0 || (uv.mode === 1 && uv.sprites?.length === 1 && uv.uvChannelMask === -1))
    && uv.animationType === 0 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && (!renderer || (renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
      && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
      && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.02) && renderer.m_LengthScale === 2
      && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
      && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y === f(.3)
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'));
}

function isLocalCurveCircleBurstViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const initial = source.InitialModule, shape = source.ShapeModule, velocity = source.VelocityModule;
  const uv = source.UVModule, emission = source.EmissionModule, burst = emission.m_Bursts[0];
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value === 360 && !shape.arc.spread
    && shape.radius.mode === 0 && shape.radius.value === 1 && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && [initial.startSize, initial.startSpeed].every(value => value.minMaxState === 3
      && value.scalar > 0 && value.minScalar > 0 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.z].every(value => value.minMaxState === 1
      && value.maxCurve.m_Curve.length > 0 && value.maxCurve.m_Curve.every(key => key.value === 0 && key.inSlope === 0 && key.outSlope === 0))
    && velocity.y.minMaxState === 1 && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.TrailModule?.enabled && !source.ExternalForcesModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.cycles === 1
    && uv.animationType === 0 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === .5
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.02) && renderer.m_LengthScale === 2
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y === f(.35)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function isLocalScalarCircleViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const initial = source.InitialModule;
  const velocity = source.VelocityModule;
  const uv = source.UVModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && [initial.startSize, initial.startSpeed].every(value => value.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar) && value.scalar > 0 && value.minScalar > 0)
    && velocity.enabled && !velocity.inWorldSpace && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 3
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && source.ClampVelocityModule.enabled && !source.ClampVelocityModule.separateAxis && zeroCurve(source.ClampVelocityModule.drag) === true
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && [0, .75].includes(uv.startFrame.scalar)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && [5, 15].includes(renderer.m_LengthScale ?? 0)
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function hasLocalDirectionalCircleOrbit(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  const ranged = (curve: ParticleCurve | undefined) => curve?.minMaxState === 3
    && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value === 360 && !shape.arc.spread
    && shape.radius.mode === 0 && !shape.radius.spread && Number.isFinite(shape.radius.value) && shape.radius.value > 0
    && shape.radiusThickness === 1 && shape.m_Scale.x === 1 && shape.m_Scale.y === 1
    && Number.isFinite(shape.m_Scale.z) && shape.m_Scale.z > 0 && shape.m_Scale.z <= 1
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && velocity.enabled && !velocity.inWorldSpace && ranged(velocity.orbitalX) && ranged(velocity.orbitalY)
    && [...axes, 'orbitalZ' as const, 'orbitalOffsetX' as const, 'orbitalOffsetY' as const, 'orbitalOffsetZ' as const, 'radial' as const]
      .every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0;
}

function hasLocalCircleDirectionMix(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.radius.mode === 0
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && shape.randomPositionAmount === 0 && shape.sphericalDirectionAmount === 0 && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1);
}
function hasWorldEdgeDistanceAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, UVModule: uv, EmissionModule: emission,
    VelocityModule: velocity } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && !shape.radius.spread
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && shape.arc.mode === 0 && !shape.arc.spread
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar >= 0
    && emission.rateOverDistance.minMaxState === 0 && emission.rateOverDistance.scalar > 0 && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 3 && uv.startFrame.minMaxState === 3 && uv.frameOverTime.minMaxState === 3;
}

function hasLocalSphericalCircleDebris(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation,
    UVModule: uv, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && !shape.radius.spread
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && shape.arc.mode === 3 && shape.arc.value === 180 && !shape.arc.spread
    && shape.randomDirectionAmount === 1 && shape.sphericalDirectionAmount > 0 && shape.sphericalDirectionAmount < 1
    && !shape.randomPositionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && initial.startSpeed.minMaxState === 3
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 2)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 3 && uv.tilesY === 3
    && uv.startFrame.minMaxState === 3 && uv.frameOverTime.minMaxState === 3
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1
    && burst.probability === 1 && burst.countCurve.minMaxState === 0;
}

function hasLocalCircleSpriteBurstMix(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, RotationModule: rotation,
    UVModule: uv, CustomDataModule: custom, ClampVelocityModule: limit } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value === 360 && !shape.arc.spread
    && shape.radius.mode === 0 && !shape.radius.spread && Number.isFinite(shape.radius.value) && shape.radius.value > 0
    && shape.radiusThickness > 0 && shape.radiusThickness <= 1 && !shape.alignToDirection && !shape.sphericalDirectionAmount
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationBySpeedModule?.enabled
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(axis=>axis?.minMaxState===2)
    && limit.enabled && !limit.inWorldSpace && !limit.separateAxis && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar>0
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.tilesX === 1 && uv.tilesY === 1 && uv.timeMode === 0
    && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar >= 0 && uv.frameOverTime.scalar < 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function hasLocalCircleBurstSpreadMix(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, custom = source.CustomDataModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 3 && shape.arc.spread === 0
    && shape.arc.value > 0 && shape.arc.value < 360
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && shape.sphericalDirectionAmount === 0 && !shape.alignToDirection
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && shape.m_Scale.z === 0 && shape.m_Scale.x > 0 && shape.m_Scale.y > 0
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.VelocityModule.enabled
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}
function isLocalCircleOrbitalViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, UVModule: uv, InitialModule: initial } = source;
  return hasLocalCircleXYZOrbit(source) && shape.radiusThickness === 0 && shape.radius.mode === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !shape.alignToDirection && shape.arc.mode === 0 && shape.arc.spread === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !initial.size3D && !initial.rotation3D
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 3 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .5
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && (renderer.m_VelocityScale ?? 0) < 0
    && Number.isFinite(renderer.m_VelocityScale) && (renderer.m_LengthScale ?? 0) > 0 && Number.isFinite(renderer.m_LengthScale)
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function isLocalInwardCircleViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.radius.mode === 0
    && shape.randomDirectionAmount === 0 && shape.randomPositionAmount === 0 && shape.sphericalDirectionAmount === 0
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && zeroCurve(initial.gravityModifier) === true && initial.startSpeed.minMaxState === 3
    && [initial.startSpeed.minScalar, initial.startSpeed.scalar].every(value => Number.isFinite(value) && value < 0)
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.SizeModule.separateAxes
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && !uv.flipU && !uv.flipV
    && [uv.startFrame, uv.frameOverTime].every(frame => frame.minMaxState === 0 && frame.scalar >= 0 && frame.scalar <= 1)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_CameraVelocityScale === 0 && renderer.m_LengthScale === 10 && renderer.m_VelocityScale === f(.02)
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && !renderer.m_ApplyActiveColorSpace && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0
    && Number.isFinite(renderer.m_Pivot.y)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isLocalCircleBurstViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.radius.mode === 0 && !shape.alignToDirection
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && zeroCurve(initial.gravityModifier) === true && initial.startSpeed.minMaxState === 3
    && initial.startSpeed.minScalar >= 0 && Number.isFinite(initial.startSpeed.scalar) && initial.startSpeed.scalar > 0
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0 && zeroCurve(emission.rateOverTime) === true
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 3 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_CameraVelocityScale === 0 && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && ((renderer.m_LengthScale === 0 && renderer.m_VelocityScale === f(.3))
      || (renderer.m_LengthScale === 2 && renderer.m_VelocityScale === f(.02)))
    && !renderer.m_ApplyActiveColorSpace && axes.every(axis => renderer.m_Pivot[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isLocalPlanarNoiseStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, VelocityModule: velocity, UVModule: uv } = source;
  // The XY source has no particle roll or depth velocity. Its freeform
  // tail rotates with the stretch direction in the viewer's orthographic plane.
  return hasLocalPlanarIdentityRemapNoise(source) && !source.playOnAwake
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && initial.gravitySource === 0
    && !source.SizeModule.separateAxes && !source.ForceModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.z) === true
    && [...zeroOrbitCurves, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.orbitalZ?.minMaxState === 3 && Number.isFinite(velocity.orbitalZ.minScalar) && Number.isFinite(velocity.orbitalZ.scalar)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .5
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.2) && renderer.m_LengthScale === f(.37)
    && renderer.m_FreeformStretching === true && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => !renderer.m_Pivot[axis] && !renderer.m_Flip[axis])
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

/** View-aligned Local shards with separate constant speed rotations. */
function hasWorldCircleAxisSpeedViewBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationBySpeedModule: speed, VelocityModule: velocity,
    EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  const finiteRange = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  // The source has 3D start ranges but turns only around the View-plane normal.
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && shape.enabled && shape.type === 10 && shape.arc.mode === 0
    && shape.radius.mode === 0 && shape.radius.spread === 0 && shape.arc.spread === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startSize, initial.startSizeY, initial.startSizeZ, initial.startRotation].every(finiteRange)
    && zeroCurve(initial.startRotationX) === true && zeroCurve(initial.startRotationY) === true
    && !source.RotationModule.enabled && speed?.enabled === true && speed.separateAxes
    && [speed.x, speed.y, speed.curve].every(finiteRange) && zeroCurve(speed.x) === true && zeroCurve(speed.y) === true
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => finiteRange(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar)
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.CollisionModule?.enabled && !source.UVModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2;
}

function hasLocalCircleSpeedAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, RotationBySpeedModule: speed,
    VelocityModule: velocity, UVModule: uv, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Rotation[axis] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && speed?.enabled === true && !speed.separateAxes && Number.isFinite(speed.curve.scalar) && Number.isFinite(speed.curve.minScalar)
    && ((speed.curve.minMaxState === 1 && speed.range?.x === 0 && speed.range.y === 1 && speed.curve.maxCurve.m_Curve.length > 0)
      || speed.curve.minMaxState === 3)
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && [...axes, ...zeroOrbitCurves].every(axis => zeroCurve(velocity[axis]) === true)
    && [velocity.orbitalZ, velocity.radial].every(input => input?.minMaxState === 0 && Number.isFinite(input.scalar))
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.probability === 1 && burst.countCurve.minMaxState === 0
    && Number.isSafeInteger(burst.cycleCount) && burst.cycleCount > 0 && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === -1
    && uv.tilesX === 2 && uv.tilesY === 2 && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
    && (uv.startFrame.minMaxState === 3 || uv.startFrame.minMaxState === 0 && [0, .25, .5, .75].includes(uv.startFrame.scalar));
}

function hasLocalCircleAxisSpeedRotation(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, RotationBySpeedModule: speed,
    VelocityModule: velocity, EmissionModule: emission, UVModule: uv } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3
    && [value.minScalar, value.scalar].every(Number.isFinite);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && !source.autoRandomSeed && shape.enabled && shape.type === 10 && shape.arc.mode === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && range(initial.startRotation)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(range)
    && speed?.enabled === true && speed.separateAxes && [speed.x, speed.y, speed.curve].every(range)
    && velocity.enabled && !velocity.inWorldSpace && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const]
      .every(axis => zeroCurve(velocity[axis]) === true)
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.CollisionModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].countCurve.minMaxState === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 5 && uv.tilesY === 3 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true;
}

function hasLocalCircleViewRotationAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, VelocityModule: velocity,
    UVModule: uv, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  const finiteRange = (curve: ParticleCurve | undefined) => curve?.minMaxState === 3
    && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.autoRandomSeed && shape.enabled && shape.type === 10
    && shape.radius.mode === 0 && shape.arc.mode === 0 && [180, 360].includes(shape.arc.value) && shape.arc.spread === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && shape.m_Scale.z === 1 && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount
    && !shape.randomPositionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(finiteRange)
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 1
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && (!velocity.enabled || (!velocity.inWorldSpace
      && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]))
      && finiteRange(velocity.radial)))
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && finiteRange(burst.countCurve)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar) && !uv.flipU && !uv.flipV;
}

export function isLocalCircleViewRotationAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalCircleViewRotationAtlas(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === 10
    && renderer.m_MinParticleSize === 0 && renderer.m_SortMode === 1 && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0);
}

export function hasTumblingViewAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, UVModule: uv } = source;
  const scale = shape.m_Scale;
  return source.scalingMode === 0 && !source.looping && shape.enabled && [10, 12].includes(shape.type)
    && shape.radius.mode === 0 && [0, 3].includes(shape.arc.mode) && shape.arc.spread === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
    && (shape.type === 10 ? shape.m_Rotation.z === 0 : [0, 180].includes(shape.m_Rotation.z) && source.moveWithTransform === 1)
    && Number.isFinite(scale.x) && scale.x > 0 && Number.isFinite(scale.y) && scale.y > 0 && scale.z === 1
    && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(axis =>
      axis?.minMaxState === 3 && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(axis =>
      axis?.minMaxState === 2 && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 4 && uv.tilesY === 4 && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1;
}

function hasLocalPlanarCircleJitter(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 3 && shape.arc.spread === 0
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && axes.every(axis => shape.m_Rotation[axis] === 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && !source.VelocityModule.enabled;
}

export function isLocalPlanarCircleJitterBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, ShapeModule: shape, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return hasLocalPlanarCircleJitter(source) && shape.arc.value === 360 && shape.m_Scale.z === 1
    && !source.playOnAwake && !source.autoRandomSeed && !source.prewarm
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && zeroCurve(initial.startRotation) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === .75 && !uv.flipU && !uv.flipV
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
}

function isLocalCirclePlanarOrbitStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.playOnAwake === true
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.radius.mode === 0
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && initial.startSpeed.minMaxState === 0 && Number.isFinite(initial.startSpeed.scalar) && initial.startSpeed.scalar < 0
    && velocity.enabled && !velocity.inWorldSpace && velocity.orbitalZ?.minMaxState === 3
    && [velocity.orbitalZ.scalar, velocity.orbitalZ.minScalar].every(Number.isFinite)
    && [...axes, ...zeroOrbitCurves, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverDistance) === true
    && (source.looping ? emission.rateOverTime.minMaxState === 0 && Number.isFinite(emission.rateOverTime.scalar)
      && emission.rateOverTime.scalar >= 0 && !emission.m_Bursts.length
      : zeroCurve(emission.rateOverTime) === true && emission.m_Bursts.length === 1
        && emission.m_Bursts[0].time === 0 && emission.m_Bursts[0].cycleCount === 1)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .5
    && zeroCurve(uv.frameOverTime) === true
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.02) && renderer.m_LengthScale === 0
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && !renderer.m_ApplyActiveColorSpace && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalEdgeAxisStretch(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  const range = (value?: ParticleCurve): value is ParticleCurve => value?.minMaxState === 3
    && [value.minScalar, value.scalar].every(Number.isFinite);
  // SingleSidedEdge uses radius.mode for the line, independently of the stored arc mode.
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.radius.spread === 0
    && shape.arc.mode === 3 && shape.arc.value === 360 && shape.arc.spread === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && axes.every(axis => Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0 && shape.m_Position[axis] === 0)
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && initial.size3D && !initial.rotation3D && range(initial.startRotation)
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(axis => range(axis) && axis.minScalar >= 0 && axis.scalar >= 0)
    && velocity.enabled && !velocity.inWorldSpace && range(velocity.x)
    && [velocity.y, velocity.z, ...zeroOrbitCurves.map(axis => velocity[axis]), velocity.orbitalZ, velocity.radial].every(zeroCurve)
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 4 && uv.tilesY === 4 && !uv.flipU && !uv.flipV
    && [uv.startFrame, uv.frameOverTime].every(value => range(value) && value.minScalar >= 0 && value.scalar <= 1);
}

function isLocalEdgeAxisViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalEdgeAxisStretch(source) && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
    && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_CameraVelocityScale === 0
    && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === 2
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isLocalTwoAxisOrbitViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, UVModule: uv, VelocityModule: velocity } = source;
  return (hasLocalTwoAxisOrbit(source) || hasLocalRectangleRangeOrbit(source))
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled
    && source.ClampVelocityModule.enabled && !source.ClampVelocityModule.separateAxis
    && zeroCurve(source.ClampVelocityModule.drag) === true && zeroCurve(velocity.z) === true
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === .25
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === 2
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && [0, f(.3)].includes(renderer.m_Pivot.y)
    && axes.every(axis => renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function isLocalDirectionalCircleOrbitStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, UVModule: uv } = source;
  return hasLocalDirectionalCircleOrbit(source) && !initial.size3D && !initial.rotation3D
    && [initial.startSpeed, initial.startSize, initial.startRotation].every(curve => curve.minMaxState === 3
      && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar))
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && source.ClampVelocityModule.enabled && !source.ClampVelocityModule.separateAxis
    && zeroCurve(source.ClampVelocityModule.drag) === true
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.02) && renderer.m_LengthScale === 1
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isLocalCombinedStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  if (isLocalWorldTrailStretch(source, renderer) || isLocalCurveCircleBurstViewStretch(source, renderer) || isLocalPlanarNoiseStretch(source, renderer) || isLocalScalarCircleViewStretch(source, renderer) || isLocalCircleOrbitalViewStretch(source, renderer)
    || isLocalPlanarFreeformLengthStretch(source, renderer)
    || isLocalInwardCircleViewStretch(source, renderer) || isLocalInwardCircleStreamStretch(source, renderer)
    || isLocalCircleBurstViewStretch(source, renderer)
    || isLocalEdgeRadiusLoopStretch(source, renderer) || isLocalEdgeAxisViewStretch(source, renderer)
    || isLocalCirclePlanarOrbitStretch(source, renderer) || isLocalTwoAxisOrbitViewStretch(source, renderer)
    || isLocalDirectionalCircleOrbitStretch(source, renderer)) return true;
  const { ShapeModule: shape, UVModule: uv, EmissionModule: emission } = source;
  const spreadAtlas = hasLocalCircleBurstSpreadMix(source);
  const pivotY = renderer.m_Pivot.y;
  const jitterStretch = (renderer.m_VelocityScale === f(.3) && renderer.m_LengthScale === 2 && pivotY >= 0 && pivotY <= 1)
    || (renderer.m_VelocityScale === f(.1) && renderer.m_LengthScale === 5 && Number.isFinite(pivotY));
  if (hasLocalPlanarCircleJitter(source) && uv.tilesX === 2 && uv.tilesY === 2
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.frameOverTime.minMaxState === 0 && zeroCurve(uv.startFrame) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && jitterStretch
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32') return true;
  const burstAtlas = source.scalingMode === 0 && (spreadAtlas || (shape.arc.mode === 0 && shape.arc.value === 180
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount))
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0
    && emission.rateOverTime.minMaxState === 0 && Number.isFinite(emission.rateOverTime.scalar) && emission.rateOverTime.scalar >= 0
    && zeroCurve(emission.rateOverDistance) === true
    && uv.tilesX === 2 && uv.tilesY === 3 && uv.animationType === 0 && !uv.flipU && !uv.flipV
    && [uv.startFrame, uv.frameOverTime].every(frame => [0, 3].includes(frame.minMaxState)
      && frame.scalar >= 0 && frame.scalar <= 1 && (frame.minMaxState === 0 || (frame.minScalar >= 0 && frame.minScalar <= frame.scalar)))
    && !renderer.m_ApplyActiveColorSpace;
  const directionalAtlas = hasLocalCircleDirectionMix(source) && !renderer.m_ApplyActiveColorSpace
    && source.UVModule.tilesX === 1 && source.UVModule.tilesY === 2
    && zeroCurve(source.UVModule.frameOverTime) === true && zeroCurve(source.UVModule.startFrame) === true;
  const localScalarAtlas = source.moveWithTransform === 0 && [0, 1].includes(source.scalingMode) && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && [source.InitialModule.startSize, source.InitialModule.startSpeed].every(value => value.minMaxState === 3
      && value.minScalar > 0 && value.scalar > 0 && Number.isFinite(value.minScalar) && Number.isFinite(value.scalar))
    && source.InitialModule.startRotation.minMaxState === 3 && zeroCurve(source.InitialModule.gravityModifier) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.timeMode === 0
    && source.UVModule.cycles === 1
    && (burstAtlas || directionalAtlas || (source.scalingMode === 1 && source.UVModule.tilesX === 1 && source.UVModule.tilesY === 2
      && zeroCurve(source.UVModule.frameOverTime) === true && zeroCurve(source.UVModule.startFrame) === true)
      || (source.scalingMode === 0 && source.UVModule.tilesX === 2 && source.UVModule.tilesY === 3
        && [source.UVModule.frameOverTime, source.UVModule.startFrame].every(value => value.minMaxState === 3
          && value.minScalar === 0 && value.scalar === Math.fround(1 / 3))));
  if (localScalarAtlas) return renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && (burstAtlas || directionalAtlas
      ? renderer.m_VelocityScale === Math.fround(spreadAtlas ? .08 : .04) && (renderer.m_LengthScale === 2 || (burstAtlas && renderer.m_LengthScale === 4))
      : renderer.m_VelocityScale === Math.fround(.02) && renderer.m_LengthScale === (source.scalingMode === 1 ? 5 : 4))
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0
    && (renderer.m_Pivot.y === 0 || (burstAtlas && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1));
  if (hasLocalCircleBurstStretch(source)) return renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && Number.isFinite(renderer.m_VelocityScale) && (renderer.m_VelocityScale ?? 0) >= 0
    && Number.isFinite(renderer.m_LengthScale) && (renderer.m_LengthScale ?? 0) > 0
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1;
  if (hasLocalRangeSizeStretch(source)) return renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1
    && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === 1
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1;
  const initial = source.InitialModule, velocity = source.VelocityModule;
  const inward = source.CollisionModule?.enabled === true && initial.startSpeed.scalar < 0 && initial.startSpeed.minScalar < 0
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar > 0
    && renderer.m_MaxParticleSize === 10 && renderer.m_LengthScale === 1 && renderer.m_VelocityScale === Math.fround(.1)
    && uv.tilesX === 2 && uv.tilesY === 2;
  const outward = initial.startSpeed.minScalar > 0 && velocity.speedModifier.minMaxState === 3 && velocity.speedModifier.minScalar > 0
    && renderer.m_MaxParticleSize === 2 && !renderer.m_ApplyActiveColorSpace
    && renderer.m_LengthScale === 4 && renderer.m_VelocityScale === Math.fround(.04) && uv.tilesX === 1 && uv.tilesY === 2;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && !initial.size3D && !initial.rotation3D
    && [0, 3].includes(initial.startRotation.minMaxState) && zeroCurve(initial.gravityModifier) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && (['x', 'y', 'z'] as const).every(axis => zeroCurve(velocity[axis]) === true)
    && initial.startSpeed.minMaxState === 3 && (inward || outward)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_CameraVelocityScale === 0
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1
    && uv.enabled && uv.mode === 0 && uv.uvChannelMask === -1
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar);
}
export function isLocalPlanarFreeformLengthStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, UVModule: uv, EmissionModule: emission } = source;
  const burst = emission.m_Bursts[0];
  if (!emission.enabled || emission.m_Bursts.length !== 1 || burst.time !== 0 || burst.probability !== 1
    || burst.countCurve.minMaxState !== 0 || zeroCurve(emission.rateOverDistance) !== true) return false;
  const repeating = shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && zeroCurve(emission.rateOverTime) === true
    && burst.cycleCount === 0 && burst.repeatInterval === f(.01) && burst.countCurve.scalar === 1;
  // Only the emission plane is elliptical; the quad remains in the same Local hierarchy.
  const twoBurstsAndRate = shape.m_Scale.x === f(4.9) && shape.m_Scale.y === f(3.4)
    && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar === f(36.98)
    && burst.cycleCount === 2 && burst.repeatInterval === f(.1) && burst.countCurve.scalar === 25;
  if (!repeating && !twoBurstsAndRate) return false;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0) && shape.m_Scale.z === 1 && shape.m_Position.z === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && zeroCurve(initial.gravityModifier) === true
    && !source.SizeModule.separateAxes && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.z) === true
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 0 && [.5, .75].includes(uv.startFrame.scalar)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    // The source tail extends in the signed direction of the length scale.
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && renderer.m_LengthScale === -.25
    && renderer.m_FreeformStretching === true && renderer.m_RotateWithStretchDirection === true
    && axes.every(axis => !renderer.m_Pivot[axis] && !renderer.m_Flip[axis])
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalViewAtlasSource(source: CharacterWorldParticleSource): boolean {
  const uv = source.UVModule, custom = source.CustomDataModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && [10, 18].includes(source.ShapeModule.type)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 1 && uv.uvChannelMask === -1
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && uv.frameOverTime.minMaxState === 2 && uv.startFrame.minMaxState === 3
    && custom.enabled === true && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}
function hasWorldPlanarEdgeBurstLoop(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, VelocityModule: velocity,
    ClampVelocityModule: limit } = source;
  const burst = emission.m_Bursts[0];
  const planarVelocityWithLimit = velocity.enabled && !velocity.inWorldSpace && velocity.y.minMaxState === 3
    && [velocity.y.minScalar, velocity.y.scalar].every(Number.isFinite)
    && [velocity.x, velocity.z, ...zeroOrbitCurves.map(axis => velocity[axis]), velocity.orbitalZ, velocity.radial].every(zeroCurve)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && limit.enabled && !limit.inWorldSpace && !limit.separateAxis && zeroCurve(limit.drag) === true
    && limit.magnitude.minMaxState === 0 && Number.isFinite(limit.magnitude.scalar) && limit.magnitude.scalar >= 0
    && limit.dampen >= 0 && limit.dampen <= 1;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.prewarm
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.arc.mode === 0
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && axes.every(axis => shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && ((!velocity.enabled && !limit.enabled) || planarVelocityWithLimit)
    && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0 && burst.repeatInterval > 0;
}

export function isWorldPlanarEdgeBurstLoopBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule;
  return hasWorldPlanarEdgeBurstLoop(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && renderer.m_SortMode === 1 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_MaxParticleSize === .5 && uv.enabled && uv.uvChannelMask === -1
    && uv.tilesX === 2 && uv.tilesY === 3;
}

function isLocalViewEdgeWithAxisSize(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.arc.mode === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 0 && Number.isFinite(initial.startRotation.scalar)
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value =>
      value?.minMaxState === 0 && Number.isFinite(value.scalar) && value.scalar > 0)
    && !source.VelocityModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.SizeModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ClampVelocityModule.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && zeroCurve(uv.startFrame) === true
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_SortMode === 1
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === .5
    && renderer.m_MinParticleSize === 0 && axes.every(axis => !renderer.m_Pivot[axis] && !renderer.m_Flip[axis])
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldViewEdgeRangeSource(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule, shape = source.ShapeModule, velocity = source.VelocityModule;
  const rotation = source.RotationModule, custom = source.CustomDataModule;
  const range = (value?: ParticleCurve) => value && [0, 3].includes(value.minMaxState)
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.arc.mode === 0
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(range)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(range)
    && velocity.enabled && velocity.inWorldSpace && axes.every(axis => range(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.UVModule.enabled
    && zeroCurve(source.EmissionModule.rateOverTime) === true && zeroCurve(source.EmissionModule.rateOverDistance) === true
    && source.EmissionModule.m_Bursts.length > 0 && custom.enabled && custom.mode0 === 1
    && custom.vectorComponentCount0 === 4 && custom.mode1 === 0;
}
function hasWorldViewMeshSource(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule, rotation = source.RotationModule, shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.randomDirectionAmount === 0 && shape.sphericalDirectionAmount === 0
    && [1, 5].includes(shape.randomPositionAmount) && shape.arc.mode === 3 && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
    && initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value => value !== undefined
      && value.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar)
      && value.scalar >= 0 && value.minScalar >= 0)
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(value => value !== undefined
      && value.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve]
      .every(value => value !== undefined && value.minMaxState === 2 && Number.isFinite(value.scalar))
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.UVModule.enabled
    && zeroCurve(source.EmissionModule.rateOverTime) === true && zeroCurve(source.EmissionModule.rateOverDistance) === true
    && source.EmissionModule.m_Bursts.length === 1
    && source.CustomDataModule.mode0 === 1 && source.CustomDataModule.vectorComponentCount0 === 2
    && source.CustomDataModule.mode1 === 0;
}
function hasWorldViewMeshDrift(source: CharacterWorldParticleSource, worldAligned = false): boolean {
  const initial = source.InitialModule, rotation = source.RotationModule;
  const shape = source.ShapeModule, velocity = source.VelocityModule, emission = source.EmissionModule;
  const scalarRange = (value?: ParticleCurve): value is ParticleCurve =>
    value !== undefined && [0, 3].includes(value.minMaxState)
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && (shape.type === 10 || (!worldAligned && shape.type === 18))
    && (shape.arc.mode === 0 || (!worldAligned && shape.type === 10 && shape.arc.mode === 3))
    && shape.randomDirectionAmount === 0 && shape.sphericalDirectionAmount === 0 && shape.randomPositionAmount === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && initial.size3D && initial.rotation3D
    && (worldAligned ? Number.isFinite(initial.randomizeRotationDirection) && initial.randomizeRotationDirection > 0
      && initial.randomizeRotationDirection <= 1 : initial.randomizeRotationDirection === 0)
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value => scalarRange(value)
      && value.scalar >= 0 && value.minScalar >= 0)
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(scalarRange)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(value =>
      value && [0, 2, 3].includes(value.minMaxState) && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && (!velocity.enabled || ((!velocity.inWorldSpace || axes.every(axis => zeroCurve(velocity[axis])))
      && axes.every(axis => scalarRange(velocity[axis]))
      && [...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]))
      && (zeroCurve(velocity.radial) || (worldAligned && !velocity.inWorldSpace && velocity.radial?.minMaxState === 0
        && Number.isFinite(velocity.radial.scalar)))))
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.UVModule.enabled
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 1
    && source.CustomDataModule.enabled === true && source.CustomDataModule.mode0 === 1
    && source.CustomDataModule.vectorComponentCount0 === (worldAligned ? 4 : 2) && source.CustomDataModule.mode1 === 0;
}

function hasWorldDisplacedCircleMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, VelocityModule: velocity,
    EmissionModule: emission, CustomDataModule: custom } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  const [burst] = emission.m_Bursts;
  const distance = emission.rateOverDistance.minMaxState === 0 && Number.isFinite(emission.rateOverDistance.scalar)
    && emission.rateOverDistance.scalar > 0 && emission.m_Bursts.length === 0 && shape.radiusThickness === 1
    && shape.randomDirectionAmount === 0;
  const burstEmission = zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 1
    && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1 && [0, 3].includes(burst.countCurve.minMaxState)
    && shape.radiusThickness === .5 && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value === 360 && shape.arc.spread === 0
    && shape.radius.mode === 0 && Number.isFinite(shape.radius.value) && shape.radius.value > 0
    && !shape.sphericalDirectionAmount
    && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1 && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && shape.m_Scale.x === 1 && shape.m_Scale.y > 0 && shape.m_Scale.y <= 1 && shape.m_Scale.z === 0
    && initial.size3D && initial.rotation3D && !initial.randomizeRotationDirection
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(range)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(curve => curve?.minMaxState === 2)
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => range(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.UVModule.enabled
    && zeroCurve(emission.rateOverTime) === true && (distance || burstEmission)
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function isWorldDisplacedCircleMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldDisplacedCircleMesh(source) && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 0
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5 && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === localMeshStreamLayout
    && axes.every(axis => renderer.m_Flip[axis] === 0)
    && Number.isFinite(renderer.m_Pivot.x) && renderer.m_Pivot.y === 0 && renderer.m_Pivot.z === 0;
}

function hasWorldViewCircleMesh(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, ShapeModule: shape, RotationModule: rotation,
    VelocityModule: velocity, EmissionModule: emission, CustomDataModule: custom } = source;
  const range = (value?: ParticleCurve): boolean => !!value && [0, 3].includes(value.minMaxState)
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && shape.randomDirectionAmount === 0 && shape.sphericalDirectionAmount === 0 && shape.randomPositionAmount === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(value =>
      value?.minMaxState === 3 && range(value))
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(value =>
      value?.minMaxState === 2 && Number.isFinite(value.scalar))
    && velocity.enabled && velocity.inWorldSpace && axes.every(axis => range(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.UVModule.enabled
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && custom.enabled && custom.mode0 === 1
    && custom.vectorComponentCount0 === 4 && custom.mode1 === 0;
}

export function isWorldForceSpriteViewMesh(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, ShapeModule: shape, RotationModule: rotation, ForceModule: force,
    VelocityModule: velocity, EmissionModule: emission, UVModule: uv, CustomDataModule: custom } = source;
  const range = (value?: ParticleCurve) => !!value && [0, 3].includes(value.minMaxState)
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 180
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && initial.size3D && !initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(value => range(value) && value!.scalar >= 0 && value!.minScalar >= 0)
    && range(initial.startRotation) && rotation.enabled && rotation.separateAxes
    && [rotation.x, rotation.y, rotation.curve].every(range) && !source.RotationBySpeedModule?.enabled
    && force.enabled && !force.inWorldSpace && force.randomizePerFrame === false
    && axes.every(axis => force[axis]?.minMaxState === 1 && Number.isFinite(force[axis]!.scalar))
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => range(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.NoiseModule.enabled && emission.enabled && emission.rateOverTime.minMaxState === 0
    && emission.rateOverTime.scalar > 0 && Number.isFinite(emission.rateOverTime.scalar)
    && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 0
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.timeMode === 0
    && zeroCurve(uv.startFrame) === true && custom.enabled && custom.mode0 === 1
    && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && (!renderer || (renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
      && renderer.m_SortMode === 3 && renderer.m_MaxParticleSize === 1 && !renderer.m_ApplyActiveColorSpace
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)));
}


function hasWorldDissolvingIceMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, CustomDataModule: custom } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && axes.every(axis => shape.m_Rotation[axis] === 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startSize, initial.startSizeY, initial.startSizeZ, initial.startRotationX,
      initial.startRotationY, initial.startRotation].every(range)
    && zeroCurve(initial.startSpeed) === true && zeroCurve(initial.gravityModifier) === true
    && !source.VelocityModule.enabled && !source.RotationModule.enabled && !source.NoiseModule.enabled
    && !source.ForceModule.enabled && !source.UVModule.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4
    && custom.mode1 === 1 && custom.vectorComponentCount1 === 2
    && custom.vector1_0?.minMaxState === 1 && zeroCurve(custom.vector1_1) === true;
}

function hasWorldDissolvingIceBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission,
    CustomDataModule: custom, VelocityModule: velocity, RotationModule: rotation } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.arc.value === 180 && shape.radius.mode === 3 && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 90
    && axes.every(axis => Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(value => value?.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && zeroCurve(initial.gravityModifier) === true && velocity.enabled && !velocity.inWorldSpace
    && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar) && velocity.radial.scalar > 0
    && velocity.speedModifier.minMaxState === 3 && velocity.speedModifier.minScalar > 0 && velocity.speedModifier.scalar > 0
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.UVModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4
    && custom.mode1 === 1 && custom.vectorComponentCount1 === 2
    && custom.vector1_0?.minMaxState === 1 && zeroCurve(custom.vector1_1) === true;
}

function hasWorldTumblingNoiseMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, ForceModule: force, RotationModule: rotation,
    NoiseModule: noise, UVModule: uv, EmissionModule: emission, CustomDataModule: custom } = source;
  const range = (curve?: ParticleCurve) => curve?.minMaxState === 3 && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar);
  const circle = shape.type === 10 && shape.arc.mode === 0 && shape.arc.value > 0 && shape.arc.value <= 360
    && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1 && shape.randomPositionAmount > 0 && shape.randomPositionAmount <= 1
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && axes.every(axis=>shape.m_Scale[axis]===1) && !velocity.inWorldSpace;
  const box = shape.type === 5 && shape.m_Rotation.x === -90 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && velocity.inWorldSpace && zeroCurve(velocity.orbitalZ) === true
    && axes.every(axis=>shape.boxThickness?.[axis]===0&&Number.isFinite(shape.m_Scale[axis])&&shape.m_Scale[axis]>0);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && (circle || box) && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis=>shape.m_Position[axis]===0&&Number.isFinite(shape.m_Rotation[axis]))
    && initial.size3D && initial.rotation3D && !initial.randomizeRotationDirection
    && [initial.startSize,initial.startSizeY,initial.startSizeZ,initial.startRotationX,initial.startRotationY,initial.startRotation].every(range)
    && rotation.enabled && rotation.separateAxes && [rotation.x,rotation.y,rotation.curve].every(axis=>axis?.minMaxState===2)
    && !source.RotationBySpeedModule?.enabled && !source.ExternalForcesModule?.enabled
    && velocity.enabled && [velocity.x,velocity.y,velocity.z,velocity.radial].every(range)
    && zeroOrbitCurves.every(key=>zeroCurve(velocity[key])) && velocity.orbitalZ?.minMaxState===0 && Number.isFinite(velocity.orbitalZ.scalar)
    && force.enabled && !force.randomizePerFrame && force.inWorldSpace===velocity.inWorldSpace && axes.every(axis=>range(force[axis]))
    && noise.enabled && noise.quality===1 && noise.octaves===1 && noise.separateAxes && !noise.remapEnabled
    && [noise.strength,noise.strengthY,noise.strengthZ].every(range)
    && noise.positionAmount.minMaxState===1 && noise.scrollSpeed.minMaxState===0
    && zeroCurve(noise.rotationAmount)===true && zeroCurve(noise.sizeAmount)===true
    && emission.enabled && zeroCurve(emission.rateOverTime)===true && zeroCurve(emission.rateOverDistance)===true
    && emission.m_Bursts.length>0 && emission.m_Bursts.every(burst=>burst.probability===1 && burst.countCurve.minMaxState===0)
    && uv.enabled && uv.mode===0 && uv.timeMode===0 && uv.animationType===0 && uv.cycles===1 && uv.tilesX===1 && uv.tilesY===2
    && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame)===true && zeroCurve(uv.frameOverTime)===true
    && custom.enabled && custom.mode0===1 && custom.vectorComponentCount0===2 && custom.mode1===0;
}

export function isWorldParticleRotationMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  if (hasWorldTumblingNoiseMesh(source)) return renderer.m_RenderMode===4 && renderer.m_RenderAlignment===1
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode===1
    && renderer.m_MinParticleSize===0 && renderer.m_MaxParticleSize===10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',')==='0,3,4,32'
    && axes.every(axis=>renderer.m_Flip[axis]===0 && renderer.m_Pivot[axis]===0);
  if (isWorldForceSpriteViewMesh(source, renderer)) return true;
  const viewAligned = renderer.m_RenderAlignment === 0 && renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === .5
    && (renderer.m_SortMode === 3 && (hasWorldViewMeshSource(source) || hasWorldViewEdgeRangeSource(source) || hasWorldViewCircleMesh(source) || hasWorldDissolvingIceBurst(source))
      || [0, 1].includes(renderer.m_SortMode) && hasWorldViewMeshDrift(source)
      || renderer.m_SortMode === 2 && hasWorldDissolvingIceMesh(source));
  const worldAligned = renderer.m_RenderAlignment === 1 && !renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === 2
    && renderer.m_SortMode === 1 && hasWorldViewMeshDrift(source, true);
  return (viewAligned || worldAligned) && renderer.m_RenderMode === 4 && renderer.m_AllowRoll
    && renderer.m_MinParticleSize === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38'
    && [renderer.m_Pivot, renderer.m_Flip].every(value => value.x === 0 && value.y === 0 && value.z === 0);
}
function isFlattenedConeBase(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, scale = shape.m_Scale;
  return shape.type === 4 && Number.isFinite(scale.x) && scale.x > 0 && scale.y === 0 && scale.z === 1;
}

export function hasWorldEllipticConeYOrbit(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, velocity = source.VelocityModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 4 && shape.arc.mode === 0 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.m_Scale.x > 0 && Number.isFinite(shape.m_Scale.x)
    && shape.m_Scale.y === 1 && shape.m_Scale.z === 1
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && velocity.enabled && !velocity.inWorldSpace && velocity.orbitalY?.minMaxState === 0
    && velocity.orbitalY.scalar !== 0 && Number.isFinite(velocity.orbitalY.scalar)
    && [velocity.x, velocity.y, velocity.z, velocity.orbitalX, velocity.orbitalZ, velocity.radial,
      velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve);
}
function hasExternallyEmittedWorldBoxAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, ClampVelocityModule: limit,
    UVModule: uv, EmissionModule: emission, CustomDataModule: custom } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && !source.autoRandomSeed && shape.enabled && shape.type === 5
    && shape.radius.mode === 0 && shape.arc.mode === 0 && !shape.randomDirectionAmount
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true && range(initial.startRotation)
    && range(initial.startSize) && range(initial.startLifetime) && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => range(velocity[axis]))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.dampen === 1
    && limit.magnitude.minMaxState === 2 && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && range(burst.countCurve) && burst.repeatInterval > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && range(uv.startFrame) && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function hasWorldDebrisBurst(source: CharacterWorldParticleSource, withForce: boolean): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: spin,
    ClampVelocityModule: limit, UVModule: uv, EmissionModule: emission, ForceModule: force } = source;
  const [burst] = emission.m_Bursts;
  const wide = shape.arc.value === 360;
  const circle = shape.type === 10 && shape.randomDirectionAmount === f(.2)
    && (shape.arc.value === 45 && shape.randomPositionAmount === 2
      || shape.arc.value === 360 && !shape.randomPositionAmount && shape.m_Rotation.z === 0);
  const edge = shape.type === 12 && !shape.randomPositionAmount && shape.m_Rotation.z === 0
    && (withForce ? shape.arc.mode === 0 && shape.arc.value === 90 && shape.randomDirectionAmount === f(.2)
      : shape.arc.mode === 3 && shape.arc.value === 45 && !shape.randomDirectionAmount);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.autoRandomSeed
    && !source.prewarm && !source.playOnAwake && shape.enabled && (circle || edge)
    && shape.radius.mode === 3 && shape.radius.value > 0 && !shape.radius.spread && shape.radiusThickness === (withForce && edge ? .5 : 1)
    && (!circle || shape.arc.mode === 3) && !shape.arc.spread
    && !shape.alignToDirection && !shape.sphericalDirectionAmount && !shape.m_Rotation.x && !shape.m_Rotation.y
    && shape.m_Scale.x === 1 && shape.m_Scale.z === 1
    && shape.m_Scale.y === (circle && shape.arc.value === 360 ? f(.35) : 1)
    && axes.every(axis => shape.m_Position[axis] === 0)
    && !initial.size3D && (!initial.rotation3D || (withForce && wide
      && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(axis => axis
        && [0, 3].includes(axis.minMaxState) && [axis.scalar, axis.minScalar].every(Number.isFinite))))
    && spin.enabled && !source.NoiseModule.enabled
    && !source.RotationBySpeedModule?.enabled && velocity.enabled && velocity.inWorldSpace
    && velocity.radial?.minMaxState === 0 && velocity.radial.scalar === 1
    && [...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]))
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && uv.enabled && uv.mode === 0 && uv.tilesY === 3 && uv.cycles === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && (withForce
      ? spin.separateAxes && [spin.x, spin.y, spin.curve].every(axis => axis?.minMaxState === 2
        && [axis.scalar, axis.minScalar].every(Number.isFinite))
        && force.enabled && force.inWorldSpace === true && force.randomizePerFrame === false
        && zeroCurve(force.x) === true && zeroCurve(force.z) === true && force.y?.minMaxState === 3
        && force.y.minScalar === (wide ? -15 : -80) && force.y.scalar === (wide ? -5 : -30)
        && limit.dampen === (wide ? .125 : f(.1)) && uv.tilesX === (wide ? 5 : 3)
        && uv.startFrame.minMaxState === 3 && uv.frameOverTime.minMaxState === 3
      : !force.enabled && !spin.separateAxes && spin.curve.minMaxState === 0 && limit.dampen === .125
        && uv.tilesX === 2 && zeroCurve(uv.startFrame) === true && [0, 3].includes(uv.frameOverTime.minMaxState));
}
function isWorldDebrisForceView(renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 3 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_ApplyActiveColorSpace === true && axes.every(axis => !renderer.m_Pivot[axis] && !renderer.m_Flip[axis])
    && renderer.m_UseCustomVertexStreams === true && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function isWorldDebrisStretch(renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 3 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_CameraVelocityScale === 0 && renderer.m_LengthScale === 2 && renderer.m_VelocityScale === f(.04)
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && !renderer.m_Pivot.x && !renderer.m_Pivot.z && Math.abs(renderer.m_Pivot.y) <= .5
    && renderer.m_UseCustomVertexStreams === true && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldDebrisAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && shape.enabled && (shape.type === 12 || isFlattenedConeBase(source))
    && !initial.size3D && !initial.rotation3D && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && uv.enabled && uv.mode === 1 && uv.tilesX === 3 && uv.tilesY === 3 && uv.sprites?.length === 9
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 3;
}

function hasWorldLoopingCircleSpriteDebris(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation,
    EmissionModule: emission, UVModule: uv, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.radius.mode === 0
    && !shape.randomPositionAmount && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.ClampVelocityModule.enabled && velocity.enabled && !velocity.inWorldSpace
    && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.repeatInterval === f(.03) && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 16 && uv.uvChannelMask === -1
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 3
    && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .9375
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

export function isWorldLoopingCircleSpriteDebris(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldLoopingCircleSpriteDebris(source) && renderer.m_RenderMode === 0 && isWorldLocalAxisCircleFixedGridRenderer(renderer);
}

export function isWorldLocalAtlasBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return isWorldLoopingCircleSpriteDebris(source, renderer)
    || hasWorldDebrisAtlas(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
    && !renderer.m_ApplyActiveColorSpace && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalCircleLifetimeRotationGrid(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, RotationModule: rotation, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && !initial.size3D && !initial.rotation3D
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 3
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0 && uv.startFrame.minMaxState === 3;
}
export function isLocalCircleRotationBurst(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, RotationModule: rotation, ShapeModule: shape, EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.TrailModule?.enabled && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 180
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && !source.UVModule.enabled
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.countCurve.minMaxState === 0
    && (!renderer || (renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_UseCustomVertexStreams
      && renderer.m_VertexStreams.join(',') === '0,3,4,32'));
}
export function hasWorldAwakePathBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission, InitialModule: initial } = source;
  const distance = emission.rateOverDistance;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && !source.autoRandomSeed && source.stopAction === 3 && shape.enabled && shape.type === 10 && shape.arc.mode === 0
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount && !shape.alignToDirection
    && !initial.rotation3D && !initial.size3D && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && !emission.m_Bursts.length
    && distance.minMaxState === 0 && Number.isFinite(distance.scalar) && distance.scalar > 0;
}
function hasLocalEdgeLifetimeRotationCurves(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.arc.mode === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0) && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && !initial.size3D && !initial.rotation3D && !source.RotationBySpeedModule?.enabled
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && Number.isFinite(rotation.curve.scalar) && Number.isFinite(rotation.curve.minScalar)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 3 && uv.tilesY === 3
    && uv.cycles === 1 && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 3
    && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar >= uv.frameOverTime.minScalar && uv.frameOverTime.scalar <= 1;
}

export function isWorldBoxDragBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, ForceModule: force, UVModule: uv } = source;
  const external = source.ExternalForcesModule;
  const trail = isSizeScaledTwoColorTrail(source.TrailModule);
  const fixedCell = !source.TrailModule?.enabled && zeroCurve(initial.startRotation) === true && uv.frameOverTime.scalar === .5;
  const trailCell = trail && initial.startRotation.minMaxState === 3 && uv.frameOverTime.scalar === 0;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && !initial.size3D && !initial.rotation3D
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && force.enabled && !force.inWorldSpace && !force.randomizePerFrame
    && external?.enabled === true && external.influenceFilter === 1 && external.influenceList.length === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && (fixedCell || trailCell) && zeroCurve(uv.startFrame) === true
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_SortMode === 1
    && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldSphereDragStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return source.moveWithTransform === 1 && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1
    && !renderer.m_AllowRoll && renderer.m_MaxParticleSize === 2 && renderer.m_CameraVelocityScale === 0
    && (renderer.m_VelocityScale ?? 0) < 0 && Number.isFinite(renderer.m_VelocityScale) && renderer.m_LengthScale === 0
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_Pivot.x === 0 && Number.isFinite(renderer.m_Pivot.y) && renderer.m_Pivot.z === 0
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && zeroCurve(source.InitialModule.startRotation) === true && !source.RotationModule.enabled;
}

export function hasWorldPlanarSharedMediumNoise(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, NoiseModule: noise, VelocityModule: velocity, UVModule: uv, EmissionModule: emission } = source;
  const range = (value: ParticleCurve | undefined) => value?.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && [0, 2].includes(shape.arc.mode) && shape.arc.value > 0 && shape.arc.value <= 360
    && (shape.arc.mode === 0 || (shape.arc.speed?.minMaxState === 0 && shape.arc.speed.scalar > 0 && Number.isFinite(shape.arc.speed.scalar)))
    && shape.radius.mode === 0 && shape.radius.value > 0 && shape.radiusThickness === 1 && !shape.alignToDirection
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && shape.m_Scale.x > 0 && shape.m_Scale.y > 0 && shape.m_Scale.z === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && !noise.separateAxes && !noise.remapEnabled
    && noise.strength.minMaxState === 0 && noise.strength.scalar > 0 && Number.isFinite(noise.strength.scalar)
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && noise.scrollSpeed.minMaxState === 0 && Number.isFinite(noise.scrollSpeed.scalar)
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.y, velocity.orbitalY].every(range)
    && [velocity.z, velocity.orbitalX, velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && (!renderer || (renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
      && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'));
}
export function hasWorldConstantMediumNoiseBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: spin, NoiseModule: noise,
    UVModule: uv, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  // Both billboard layers use a shared constant strength and the original Medium curl.
  return hasWorldLifetimeRotationCurves(source) && !initial.size3D
    && !source.playOnAwake && !source.prewarm && !source.autoRandomSeed
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radiusThickness === 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && !shape.arc.spread && !shape.radius.spread
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !source.ForceModule.enabled && !source.RotationBySpeedModule?.enabled && spin.curve.minMaxState === 2
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && !noise.separateAxes && !noise.remapEnabled
    && noise.strength.minMaxState === 0 && Number.isFinite(noise.strength.scalar) && noise.strength.scalar > 0
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && noise.scrollSpeed.minMaxState === 0 && Number.isFinite(noise.scrollSpeed.scalar)
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.cycles === 1
    && uv.startFrame.minMaxState === 0 && uv.frameOverTime.minMaxState === 0
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0;
}

function hasWorldTiltedCircleMediumAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, NoiseModule: noise, RotationModule: spin, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && !source.autoRandomSeed && shape.enabled && shape.type === 10
    && shape.radius.mode === 0 && shape.radiusThickness === 1 && shape.arc.mode === 0 && shape.arc.value === 360
    && shape.m_Rotation.x === -90 && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(size =>
      size?.minMaxState === 0 && Number.isFinite(size.scalar) && size.scalar > 0)
    && spin.enabled && !spin.separateAxes && spin.curve.minMaxState === 3
    && !source.VelocityModule.enabled && !source.ClampVelocityModule.enabled && !source.ForceModule.enabled
    && !source.RotationBySpeedModule?.enabled && noise.enabled && noise.quality === 1 && noise.octaves === 1
    && !noise.separateAxes && !noise.remapEnabled && noise.strength.minMaxState === 0
    && Number.isFinite(noise.strength.scalar) && noise.strength.scalar > 0
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && uv.startFrame.minMaxState === 0
    && [.75, f(.9999)].includes(uv.startFrame.scalar) && zeroCurve(uv.frameOverTime) === true;
}

export function hasWorldLifetimeRotationCurves(source: CharacterWorldParticleSource): boolean {
  const rotation = source.RotationModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && [10, 12].includes(source.ShapeModule.type) && !source.InitialModule.rotation3D
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2;
}
function hasWorldLocalAxisCircleFixedGrid(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission,
    UVModule: uv, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && shape.m_Scale.y === 1 && shape.m_Scale.z === 1
    && (shape.m_Scale.x === 1 || (shape.m_Scale.x === f(.1) && shape.radius.value === 2 && hasWorldLifetimeRotationCurves(source)))
    && !initial.size3D && !initial.rotation3D && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.RotationBySpeedModule?.enabled && velocity.enabled && !velocity.inWorldSpace
    && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.radial?.minMaxState === 0 && velocity.radial.scalar === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 3
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 0 && [0, .25].includes(uv.startFrame.scalar)
    && uv.frameOverTime.minMaxState === 0 && [0, f(.9999)].includes(uv.frameOverTime.scalar)
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2;
}

function isWorldLocalAxisCircleFixedGridRenderer(renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0);
}

export function isWorldLocalCurveFixedGridBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldLocalAxisCircleFixedGrid(source) && hasWorldLifetimeRotationCurves(source)
    && source.InitialModule.startRotation.minMaxState === 3
    && renderer.m_RenderMode === 0 && isWorldLocalAxisCircleFixedGridRenderer(renderer);
}

export function isWorldLocalAxisCircleVelocityStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldLocalAxisCircleFixedGrid(source) && !source.RotationModule.enabled
    && zeroCurve(source.InitialModule.startRotation) === true
    && renderer.m_RenderMode === 1 && isWorldLocalAxisCircleFixedGridRenderer(renderer)
    && renderer.m_CameraVelocityScale === 0 && renderer.m_LengthScale === 0 && renderer.m_VelocityScale === f(.8)
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true;
}

export function isWorldLocalCurveGridBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldLifetimeRotationCurves(source) && source.ShapeModule.type === 10 && !source.InitialModule.size3D
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 3 && source.UVModule.tilesY === 3
    && source.UVModule.frameOverTime.minMaxState === 0 && source.UVModule.startFrame.minMaxState === 3
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1 && renderer.m_ApplyActiveColorSpace;
}
function hasWorldPrewarmedOriginDistanceMesh(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, RotationModule: rotation, SizeModule: size, EmissionModule: emission } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && source.prewarm === true
    && source.playOnAwake === true && source.lengthInSec > 0 && zeroCurve(source.startDelay) === true
    && !source.ShapeModule.enabled && initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && [initial.startSize, initial.startSizeY, initial.startSizeZ, initial.startRotation].every(range)
    && size.enabled && size.separateAxes && [size.curve, size.y, size.z].every(axis => axis?.minMaxState === 2)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(range)
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.ClampVelocityModule.enabled && !source.RotationBySpeedModule?.enabled && !source.UVModule.enabled
    && !source.CustomDataModule.enabled && emission.enabled && zeroCurve(emission.rateOverTime) === true
    && emission.rateOverDistance.minMaxState === 0 && Number.isFinite(emission.rateOverDistance.scalar)
    && emission.rateOverDistance.scalar > 0 && emission.m_Bursts.length === 0;
}

function hasWorldOriginDistanceStream(source: CharacterWorldParticleSource): boolean {
  if (hasWorldPrewarmedOriginDistanceMesh(source)) return true;
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, VelocityModule: velocity,
    EmissionModule: emission, CustomDataModule: custom } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  const scalar = (value?: ParticleCurve) => value?.minMaxState === 0 && Number.isFinite(value.scalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.prewarm && !source.playOnAwake
    && !shape.enabled && zeroCurve(initial.startSpeed) === true && !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(range)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(range)
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ClampVelocityModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.UVModule.enabled && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => scalar(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && emission.enabled && scalar(emission.rateOverTime) && scalar(emission.rateOverDistance) && emission.rateOverDistance.scalar > 0
    && emission.m_Bursts.every(burst => zeroCurve(burst.countCurve))
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0
    && [custom.vector0_0, custom.vector0_1, custom.vector0_2, custom.vector0_3].every(scalar);
}

function hasWorldOriginDistanceAxisSprite(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission, InitialModule: initial, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.playOnAwake === true && !source.looping && !source.prewarm
    && !shape.enabled && initial.size3D && initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(zeroCurve)
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(size =>
      size?.minMaxState === 0 && Number.isFinite(size.scalar) && size.scalar > 0)
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && emission.rateOverDistance.minMaxState === 0
    && Number.isFinite(emission.rateOverDistance.scalar) && emission.rateOverDistance.scalar > 0
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true;
}

export function isWorldOriginDistanceAxisSprite(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldOriginDistanceAxisSprite(source)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && Math.abs(renderer.m_Pivot.y) <= .5
    && axes.every(axis => renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldOriginDistanceStreamMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldOriginDistanceStream(source) && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

function hasLocalMeshEdgePingPong(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission } = source;
  const spawn = shape.m_MeshSpawn;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 6 && shape.placementMode === 1 && spawn?.mode === 2 && spawn.spread === 0
    && spawn.speed.minMaxState === 0 && Number.isFinite(spawn.speed.scalar) && spawn.speed.scalar > 0
    && shape.m_MeshNormalOffset === 0 && shape.m_UseMeshMaterialIndex === false && shape.m_UseMeshColors === true
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.alignToDirection
    && (shape.sphericalDirectionAmount === 0 || shape.sphericalDirectionAmount === 1)
    && axes.every(axis => shape.m_Position[axis] === 0)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 1
    && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 0;
}

export function isLocalMeshEdgePingPongView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const uv = source.UVModule;
  return hasLocalMeshEdgePingPong(source)
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_SortMode === 1
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function hasWorldEdgeMeshRotation(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule, shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 12 && !source.UVModule.enabled && !initial.size3D && initial.rotation3D
    && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(rotation => rotation
      && [0, 3].includes(rotation.minMaxState) && Number.isFinite(rotation.scalar) && Number.isFinite(rotation.minScalar));
}
/** World Circle with local-aligned mesh rotation and Custom2.x. */
function hasWorldCircleLocalStreamXYZ(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, CustomDataModule: custom } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startSize, initial.startSizeY, initial.startSizeZ, initial.startRotationX, initial.startRotationY, initial.startRotation]
      .every(value => value && [0, 3].includes(value.minMaxState)
        && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && !source.VelocityModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.UVModule.enabled && !source.ExternalForcesModule?.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4
    && custom.mode1 === 1 && custom.vectorComponentCount1 === 2
    && custom.vector1_0 !== undefined && [0, 1].includes(custom.vector1_0.minMaxState) && zeroCurve(custom.vector1_1) === true;
}
/** World Edge with original Local XYZ/radial velocity and full Custom1 mesh streams. */
/** Authored Local Circle Loop/PingPong with Curve initial XYZ roll and full mesh Custom1. */
function hasWorldCircleMeshAtlas(source: CharacterWorldParticleSource): boolean {
  const {ShapeModule: shape, InitialModule: initial, RotationModule: rotation, VelocityModule: velocity,
    CustomDataModule: custom, UVModule: uv} = source;
  return (hasWorldCirclePaperDistance(source) || (!source.RotationBySpeedModule?.enabled
    && (hasLoopingCircleDistanceBursts(source) || hasWorldCircleAtlasBursts(source)))) && shape.arc.mode === 0
    && !initial.size3D && !initial.rotation3D && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace
    && !custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.animationType === 0
    && uv.timeMode === 0 && uv.cycles === 1 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 3 && zeroCurve(uv.frameOverTime) === true;
}

export function isWorldCircleMeshAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldCircleMeshAtlas(source) && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === localMeshStreamLayout;
}

/** A paper mesh uses XYZ orbital ranges and a radial velocity in its local circle. */
function hasLocalCirclePaperOrbit(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, EmissionModule: emission } = source;
  const spin = [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ];
  const orbit = source.looping
    ? !source.prewarm && shape.arc.value > 0 && shape.arc.value <= 360
      && spin.every(curve => curve?.minMaxState === 0 && Number.isFinite(curve.scalar))
    : shape.arc.value === 360 && shape.m_Rotation.z === 0
      && spin.every(curve => curve?.minMaxState === 3 && [curve.scalar, curve.minScalar].every(Number.isFinite));
  return velocity.enabled && !velocity.inWorldSpace && axes.every(axis => zeroCurve(velocity[axis]) === true)
    && orbit && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
    && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && axes.every(axis => shape.m_Position[axis] === 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0 && Number.isFinite(shape.m_Rotation.z)
    && shape.m_Scale.z === 1 && shape.radius.mode === 0 && !shape.alignToDirection
    && emission.rateOverTime.scalar > 0 && emission.m_Bursts.length === 0;
}

export function hasLocalLoopingConeParticles(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission,
    UVModule: uv, RotationModule: rotation, CustomDataModule: custom } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.looping && source.prewarm && !source.playOnAwake
    && shape.enabled && (shape.type === 4 || shape.type === 8 && Number.isFinite(shape.length) && shape.length! > 0)
    && shape.angle === 0 && shape.radius.mode === 0 && !shape.radius.spread && shape.radiusThickness === 0
    && (shape.arc.mode === 0 && shape.arc.spread === 0
      || shape.type === 8 && shape.arc.mode === 3 && shape.arc.spread === 1)
    && shape.arc.value > 0 && shape.arc.value <= 360
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => Number.isFinite(shape.m_Position[axis]) && Number.isFinite(shape.m_Rotation[axis])
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.gravityModifier) === true
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.x) === true && zeroCurve(velocity.z) === true
    && velocity.y.minMaxState === 3 && [velocity.y.scalar, velocity.y.minScalar].every(Number.isFinite)
    && zeroCurve(velocity.orbitalX) === true && [velocity.orbitalY, velocity.orbitalZ, velocity.radial, velocity.speedModifier]
      .every(curve => curve?.minMaxState === 0 && Number.isFinite(curve.scalar))
    && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.ExternalForcesModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true && !uv.flipU && !uv.flipV
    && custom.mode0 === 1 && custom.mode1 === 0;
}

/** The source renders a persistent straight-alpha wind mesh from the emitter origin. */
export function hasLocalOriginDissolveMesh(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.looping && !source.prewarm
    && !source.playOnAwake && !source.ShapeModule.enabled && !source.UVModule.enabled
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.gravityModifier) === true
    && [initial.startSize, initial.startSizeY, initial.startSizeZ, initial.startSpeed, initial.startRotation]
      .every(curve => curve?.minMaxState === 0 && Number.isFinite(curve.scalar))
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4
    && custom.mode1 === 1 && custom.vectorComponentCount1 === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1 && burst.repeatInterval > 0
    && Number.isFinite(burst.repeatInterval);
}

export function hasLocalCirclePaperMeshAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, UVModule: uv,
    CustomDataModule: custom, EmissionModule: emission } = source;
  const authoredOrbit = hasLocalCirclePaperOrbit(source);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && (!source.looping || authoredOrbit) && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.radius.value > 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && ((axes.every(axis => shape.m_Scale[axis] === 1) && !shape.m_Rotation.x && !shape.m_Rotation.y)
      || authoredOrbit)
    && !initial.size3D && !initial.rotation3D && [0, 3].includes(initial.startSpeed.minMaxState)
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && !custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 4 && custom.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.animationType === 0
    && uv.timeMode === 0 && uv.cycles === 1 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 3 && zeroCurve(uv.frameOverTime) === true
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length <= 1 && emission.m_Bursts.every(burst => burst.time === 0
      && burst.probability === 1 && burst.countCurve.minMaxState === 0 && burst.cycleCount > 0);
}

function hasLocalCircleArcStream(source: CharacterWorldParticleSource): boolean {
  const s=source.ShapeModule,i=source.InitialModule,v=source.VelocityModule,r=source.RotationModule,c=source.CustomDataModule,e=source.EmissionModule;
  return source.moveWithTransform===0 && source.scalingMode===0 && !source.looping && source.lengthInSec>0
    && s.enabled && s.type===10 && s.arc.value===360 && [1,2].includes(s.arc.mode) && s.arc.spread===0
    && s.arc.speed?.minMaxState===0 && Number.isFinite(s.arc.speed.scalar) && s.arc.speed.scalar>0
    && s.radius.value>0 && !s.randomDirectionAmount && !s.randomPositionAmount && !s.sphericalDirectionAmount
    && axes.every(a=>s.m_Rotation[a]===0 && s.m_Position[a]===0) && s.m_Scale.x===1 && s.m_Scale.y===1 && s.m_Scale.z===0
    && !i.size3D && i.rotation3D && i.randomizeRotationDirection===0 && zeroCurve(i.startSpeed)===true
    && [i.startRotationX,i.startRotationY,i.startRotation].every(curve=>curve?.minMaxState===1)
    && r.enabled && r.separateAxes && [r.x,r.y,r.curve].every(curve=>curve?.minMaxState===1)
    && v.enabled && !v.inWorldSpace && [...zeroOrbitCurves].every(a=>zeroCurve(v[a]))
    && v.orbitalZ?.minMaxState===0 && Number.isFinite(v.orbitalZ.scalar) && v.radial?.minMaxState===0 && Number.isFinite(v.radial.scalar)
    && [0,3].includes(v.speedModifier.minMaxState) && v.speedModifier.scalar===1 && (v.speedModifier.minMaxState===0||v.speedModifier.minScalar===1)
    && axes.every(a=>v[a].scalar===0&&[0,3].includes(v[a].minMaxState)&&v[a].minScalar===0)
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.UVModule.enabled && !source.ExternalForcesModule?.enabled
    && c.enabled && c.mode0===1 && c.vectorComponentCount0===4 && c.mode1===0
    && e.enabled && e.rateOverTime.minMaxState===1 && e.rateOverTime.scalar>0 && e.rateOverTime.maxCurve.m_Curve.every(k=>k.value===1)
    && zeroCurve(e.rateOverDistance)===true && e.m_Bursts.length===0;
}
function hasWorldBoxJitterAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 5 && shape.randomDirectionAmount === 1 && shape.randomPositionAmount > 0
    && shape.randomPositionAmount <= 1 && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !!shape.boxThickness && axes.every(axis => shape.boxThickness![axis] === 0 && shape.m_Position[axis] === 0
      && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && !initial.size3D && !initial.rotation3D && !source.ForceModule.enabled && !source.VelocityModule.enabled
    && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar === 0
    && uv.frameOverTime.scalar > 0 && uv.frameOverTime.scalar <= 1 && [1, f(.0001)].includes(uv.cycles);
}

function hasWorldBoxDirectionMixedBillboard(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, InitialModule: initial, EmissionModule: emission,
    UVModule: uv, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  const randomRange = (input: ParticleCurve) => input.minMaxState === 3
    && Number.isFinite(input.scalar) && Number.isFinite(input.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 5 && shape.randomDirectionAmount > 0 && shape.randomDirectionAmount <= 1
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !!shape.boxThickness && axes.every(axis => shape.boxThickness![axis] === 0 && shape.m_Scale[axis] > 0
      && Number.isFinite(shape.m_Scale[axis]) && Number.isFinite(shape.m_Rotation[axis]) && Number.isFinite(shape.m_Position[axis]))
    && !initial.size3D && !initial.rotation3D && [initial.startSpeed, initial.startRotation].every(randomRange)
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => randomRange(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 1
    && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.cycles === 1 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2;
}

/** Box emission reuses the existing Local-aligned scalar-roll billboard geometry. */
function isWorldBoxLocalScalarBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const rotation = source.RotationModule;
  const velocity = source.VelocityModule;
  const customData = source.CustomDataModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 5
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && source.InitialModule.randomizeRotationDirection === 0
    && [0, 3].includes(source.InitialModule.startRotation.minMaxState)
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 1 && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && customData.enabled && customData.mode0 === 1 && customData.vectorComponentCount0 === 2 && customData.mode1 === 0
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1 && renderer.m_MinParticleSize === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
export function isWorldBoxLocalScalarAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { EmissionModule: emission, UVModule: uv, ClampVelocityModule: limit } = source;
  const [burst] = emission.m_Bursts;
  return isWorldBoxLocalScalarBillboard(source, renderer) && !source.playOnAwake && !source.prewarm && !source.autoRandomSeed
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.magnitude.minMaxState === 2
    && limit.dampen === 1 && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.uvChannelMask === -1 && uv.startFrame.minMaxState === 0
    && [0, .5].includes(uv.startFrame.scalar) && zeroCurve(uv.frameOverTime) === true && !uv.flipU && !uv.flipV
    && renderer.m_ApplyActiveColorSpace && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
}

/** World Box billboards use fixed dimensions and the source repeated count range. */
function hasWorldRectangleAxisStretchBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, SizeModule: size, VelocityModule: velocity,
    EmissionModule: emission, RotationModule: rotation, CustomDataModule: custom } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 18 && shape.placementMode === 0 && shape.m_Texture?.m_PathID === '0'
    && axes.every(axis => shape.m_Rotation[axis] === 0 && Number.isFinite(shape.m_Position[axis])
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(curve => curve?.minMaxState === 3
      && [curve.scalar, curve.minScalar].every(n => Number.isFinite(n) && n > 0))
    && size.enabled && !size.separateAxes && size.curve.minMaxState === 2
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.x) === true && zeroCurve(velocity.z) === true
    && velocity.y.minMaxState === 3 && [velocity.y.scalar, velocity.y.minScalar].every(Number.isFinite)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 0
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && !source.RotationBySpeedModule?.enabled && !source.UVModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length > 0 && emission.m_Bursts.every(burst => burst.countCurve.minMaxState === 3
      && [burst.countCurve.scalar, burst.countCurve.minScalar].every(n => Number.isSafeInteger(n) && n > 0)
      && [0, 1].includes(burst.cycleCount) && Number.isFinite(burst.time) && burst.time >= 0
      && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.probability === 1)
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function isWorldRectangleAxisViewStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldRectangleAxisStretchBurst(source) && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true
    && Number.isFinite(renderer.m_VelocityScale) && renderer.m_VelocityScale! > 0
    && Number.isFinite(renderer.m_LengthScale) && renderer.m_LengthScale! > 0
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

/** Controlled World Rectangle bursts with authored random XYZ birth sizes and XYZ lifetime curves. */
function hasWorldRectangleAxisSizeBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, SizeModule: size, VelocityModule: velocity,
    EmissionModule: emission, UVModule: uv, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 18 && axes.every(axis => shape.m_Rotation[axis] === 0
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && zeroCurve(initial.startSpeed) === true
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(curve => curve?.minMaxState === 3
      && [curve.scalar, curve.minScalar].every(value => Number.isFinite(value) && value > 0))
    && size.enabled && size.separateAxes && [size.curve, size.y, size.z].every(curve => curve?.minMaxState === 1)
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.x) === true && zeroCurve(velocity.z) === true
    && velocity.y.minMaxState === 3 && [velocity.y.scalar, velocity.y.minScalar].every(Number.isFinite)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled
    && !source.ExternalForcesModule?.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.countCurve.minMaxState === 0
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.probability === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && [0, .75].includes(uv.startFrame.scalar)
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function hasWorldBoxBillboardBursts(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, ShapeModule: shape, EmissionModule: emission, RotationModule: rotation, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 5 && initial.size3D && !initial.rotation3D
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(size =>
      size?.minMaxState === 0 && Number.isFinite(size.scalar) && size.scalar > 0)
    && initial.startRotation.minMaxState === 3 && rotation.enabled && !rotation.separateAxes
    && rotation.curve.minMaxState === 3 && !source.RotationBySpeedModule?.enabled
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount > 1
    && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0 && burst.countCurve.minMaxState === 3
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2;
}

export function isWorldLifetimeAtlasBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, EmissionModule: emission, InitialModule: initial, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  const rate = emission.rateOverTime;
  const continuous = !source.playOnAwake && emission.m_Bursts.length === 0
    && rate.minMaxState === 0 && Number.isFinite(rate.scalar) && rate.scalar > 0;
  const oneBurst = zeroCurve(rate) === true && emission.m_Bursts.length === 1
    && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0;
  const rectangleLocalVelocity = shape.type === 18 && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace;
  const limit = source.ClampVelocityModule;
  const circleWithLimit = shape.type === 10 && continuous && !source.VelocityModule.enabled
    && shape.arc.value === 360 && shape.arc.mode === 0 && shape.radius.mode === 0
    && limit.enabled && !limit.separateAxis && limit.magnitude.minMaxState === 2 && zeroCurve(limit.drag) === true;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && !shape.alignToDirection && (rectangleLocalVelocity || circleWithLimit)
    && !initial.size3D && !initial.rotation3D && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && source.RotationModule.enabled && !source.RotationModule.separateAxes && [0, 3].includes(source.RotationModule.curve.minMaxState)
    && zeroCurve(emission.rateOverDistance) === true && (oneBurst || continuous)
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.cycles === 1
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === f(.9999)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 3 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldBoxBurstView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 50
    && !renderer.m_ApplyActiveColorSpace && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && hasWorldBoxBillboardBursts(source);
}

/** Controlled Circle and Rectangle bursts inherit the emitter's X/Y size independently. */
function isHierarchyScaledWorldViewBurst(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv,
    RotationModule: rotation, VelocityModule: velocity, ClampVelocityModule: limit, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  const circle = shape.type === 10 && shape.radius.mode === 0 && shape.radiusThickness === 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && !velocity.enabled
    && (!rotation.enabled || rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(curve =>
      curve?.minMaxState === 3 && [curve.minScalar, curve.scalar].every(Number.isFinite)))
    && limit.magnitude.minMaxState === 2 && zeroCurve(limit.drag) === true;
  const rectangle = shape.type === 18 && shape.m_Scale.z === 0
    && zeroCurve(initial.startSpeed) === true && !rotation.enabled && velocity.enabled && !velocity.inWorldSpace
    && [velocity.y, velocity.z, velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ, velocity.radial,
      velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(value => zeroCurve(value) === true)
    && velocity.x.minMaxState === 3 && [velocity.x.minScalar, velocity.x.scalar].every(Number.isFinite)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar > 0 && Number.isFinite(velocity.speedModifier.scalar)
    && limit.magnitude.minMaxState === 1 && limit.drag.minMaxState === 0 && !limit.multiplyDragByParticleSize;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && !source.autoRandomSeed && shape.enabled && (circle || rectangle)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Rotation[axis] === 0) && !initial.size3D && !initial.rotation3D
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.ExternalForcesModule?.enabled && !source.CollisionModule?.enabled
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.dampen === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 0 && [0, .25, .5, .75].includes(uv.startFrame.scalar)
    && zeroCurve(uv.frameOverTime) === true
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0
    && renderer.m_MaxParticleSize === 10 && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
}

/** Hierarchy-scaled View quads retain independent source X and Y particle sizes. */
function hasWorldViewRepeatedAtlas(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, ShapeModule: shape, EmissionModule: emission, UVModule: uv,
    ClampVelocityModule: limit, RotationModule: rotation, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && !source.autoRandomSeed && shape.enabled && (shape.type === 10
      || (shape.type === 4 && shape.angle !== undefined && shape.angle > 0 && shape.angle < 90))
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.radius.mode === 0 && shape.radiusThickness === 1
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(curve =>
      curve?.minMaxState === 0 && Number.isFinite(curve.scalar) && curve.scalar > 0)
    && source.SizeModule.enabled && !source.SizeModule.separateAxes && source.SizeModule.curve.minMaxState === 1
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.magnitude.minMaxState === 2
    && limit.dampen === 1 && zeroCurve(limit.drag) === true
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.RotationBySpeedModule?.enabled && !source.ExternalForcesModule?.enabled && !source.CollisionModule?.enabled
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.probability === 1 && burst.cycleCount > 1
    && Number.isSafeInteger(burst.cycleCount) && burst.repeatInterval > 0 && Number.isFinite(burst.repeatInterval)
    && burst.countCurve.minMaxState === 3 && Number.isSafeInteger(burst.countCurve.minScalar)
    && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.minScalar >= 0 && burst.countCurve.scalar >= burst.countCurve.minScalar
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1 && uv.startFrame.minMaxState === 0
    && uv.startFrame.scalar >= 0 && uv.startFrame.scalar < 1 && zeroCurve(uv.frameOverTime) === true && !uv.flipU && !uv.flipV;
}

export function isWorldCircleViewShortCycleAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  const rate = emission.rateOverTime;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && shape.radius.mode === 0 && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && !source.VelocityModule.enabled && !source.NoiseModule.enabled
    && !source.ForceModule.enabled && !source.RotationModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverDistance) === true && rate.minMaxState === 0
    && ((Number.isFinite(rate.scalar) && rate.scalar > 0 && !emission.m_Bursts.length)
      || (rate.scalar === 0 && emission.m_Bursts.length > 1 && emission.m_Bursts.every(burst =>
        burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0
        && Number.isFinite(burst.time) && burst.time >= 0 && burst.countCurve.scalar > 0)))
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 0 && uv.rowMode === 1 && uv.cycles === f(.0001) && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .25
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar === 0 && uv.frameOverTime.scalar === f(.9999)
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll
    && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldViewRepeatedAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldViewRepeatedAtlas(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 50
    && renderer.m_MinParticleSize === 0 && !renderer.m_ApplyActiveColorSpace
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldEllipseLocalAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, ClampVelocityModule: clamp,
    UVModule: uv, EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && !source.playOnAwake && !source.autoRandomSeed && shape.enabled && shape.type === 10
    && shape.radius.mode === 0 && shape.radiusThickness === 1 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0) && shape.m_Scale.z === 1
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && !initial.randomizeRotationDirection
    && !source.SizeModule.enabled && !source.VelocityModule.enabled && !source.ForceModule.enabled
    && !source.NoiseModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ExternalForcesModule?.enabled
    && clamp.enabled && !clamp.separateAxis && !clamp.inWorldSpace && zeroCurve(clamp.magnitude) === true && zeroCurve(clamp.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === -1
    && !uv.flipU && !uv.flipV && uv.startFrame.minMaxState === 0 && custom.enabled
    && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && (rotation.enabled ? rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(curve =>
      curve?.minMaxState === 2 && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar))
      && uv.tilesX === 5 && uv.tilesY === 3 && uv.startFrame.scalar === 0 && uv.frameOverTime.minMaxState === 3
      && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1
      : uv.tilesX === 1 && uv.tilesY === 2 && uv.startFrame.scalar === .5 && zeroCurve(uv.frameOverTime) === true);
}

export function isWorldEllipseLocalAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldEllipseLocalAtlas(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === 10
    && renderer.m_MinParticleSize === 0 && renderer.m_SortMode === 1 && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0);
}

function isWorldViewAxisSizeBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const velocity = source.VelocityModule;
  const customData = source.CustomDataModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && customData.enabled && customData.mode0 === 1 && customData.vectorComponentCount0 === 2 && customData.mode1 === 0
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function hasWorldQuantizedCircleBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission, InitialModule: initial, VelocityModule: velocity } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value === 360
    && shape.arc.spread > 0 && shape.arc.spread <= 1 && shape.radius.mode === 0 && shape.radiusThickness === 0
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && emission.enabled && zeroCurve(emission.rateOverDistance) === true;
}
/** Planar Circle BurstSpread keeps the existing randomized direction before Shape scaling. */
function hasWorldPlanarRandomCircleBurst(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule;
  const initial = source.InitialModule;
  const emission = source.EmissionModule;
  const customData = source.CustomDataModule;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.spread === 0
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && shape.m_Scale.z === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0)
    && shape.randomDirectionAmount === 1 && shape.randomPositionAmount === 0 && shape.sphericalDirectionAmount === 0
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.VelocityModule.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0
    && customData.enabled && customData.mode0 === 1 && customData.vectorComponentCount0 === 2 && customData.mode1 === 0;
}
/** World-aligned Circle billboards use the existing per-particle random frame sampler. */
function isWorldRandomFrameBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer, boundCollision: boolean): boolean {
  const uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && (!source.CollisionModule?.enabled || boundCollision)
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1
    && zeroCurve(uv.startFrame) === true && uv.cycles === 1
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 5 && renderer.m_MinParticleSize === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
/** Medium curl and World Stretch share the existing total-velocity quad geometry. */
function isExternalWorldScalarNoiseStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, NoiseModule: noise, UVModule: uv, EmissionModule: emission, VelocityModule: velocity } = source;
  const [burst] = emission.m_Bursts;
  const staticBurst = !velocity.enabled && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1
    && renderer.m_VelocityScale === f(.02) && renderer.m_LengthScale === 1
    && [f(1.35), f(3.65)].includes(renderer.m_Pivot.y);
  const pathBurst = velocity.enabled && velocity.inWorldSpace && emission.m_Bursts.length === 0
    && [velocity.x, velocity.y, velocity.z, velocity.orbitalX, velocity.orbitalY].every(axis => axis?.minMaxState === 3
      && [axis.minScalar, axis.scalar].every(Number.isFinite))
    && [velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
    && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar)
    && renderer.m_VelocityScale === f(.1) && renderer.m_LengthScale === 2
    && [f(1.6), f(3.65)].includes(renderer.m_Pivot.y);
  return (staticBurst || pathBurst) && source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && !source.ForceModule.enabled && emission.enabled
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && noise.separateAxes && noise.damping && !noise.remapEnabled
    && [noise.strength, noise.strengthY, noise.strengthZ].every(strength => strength?.minMaxState === 1)
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.animationType === 0
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && [0, .75].includes(uv.startFrame.scalar)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function isWorldScalarMediumNoiseStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, NoiseModule: noise, VelocityModule: velocity, UVModule: uv } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && [0, 1].includes(shape.m_Scale.z)
    && axes.every(axis => shape.m_Rotation[axis] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.y, velocity.z].every(axis => axis.minMaxState === 3)
    && zeroOrbitCurves.every(axis => zeroCurve(velocity[axis]))
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && noise.separateAxes && noise.damping && !noise.remapEnabled
    && [noise.strength, noise.strengthY, noise.strengthZ].every(strength => strength?.minMaxState === 1)
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.animationType === 0
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && [0, .75].includes(uv.startFrame.scalar)
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
    && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === f(.03) && renderer.m_LengthScale === 1
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && [0, f(.05), f(1.66)].includes(renderer.m_Pivot.y)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
export function isWorldMediumNoiseStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const noise = source.NoiseModule;
  const initial = source.InitialModule;
  const force = source.ForceModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && initial.size3D && !initial.rotation3D
    && [0, 3].includes(initial.startRotation.minMaxState)
    && [initial.startRotation.scalar, initial.startRotation.minScalar].every(Number.isFinite)
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.VelocityModule.enabled
    && force.enabled && !force.inWorldSpace && force.randomizePerFrame === false
    && axes.every(axis => force[axis].minMaxState === 3) && !source.ExternalForcesModule?.enabled
    && noise.enabled && noise.quality === 1 && noise.octaves === 2 && noise.separateAxes && !noise.remapEnabled
    && [noise.strength, noise.strengthY, noise.strengthZ].every(strength => strength?.minMaxState === 2)
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
    && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2 && renderer.m_MinParticleSize === 0
    && renderer.m_CameraVelocityScale === 0 && renderer.m_VelocityScale === 0 && [1, 2].includes(renderer.m_LengthScale ?? 0)
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
/** A delayed, overlapping World Circle burst uses a four-sprite lifetime sequence and one custom stream. */
function hasWorldViewCircleSpriteSequence(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv, CustomDataModule: custom } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && source.playOnAwake === true && source.startDelay?.minMaxState === 0 && source.startDelay.scalar > 0
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radiusThickness === 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && !shape.arc.spread
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true && initial.startRotation.minMaxState === 3
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.TrailModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 3 && emission.m_Bursts.every(burst => burst.probability === 1
      && burst.cycleCount > 1 && burst.repeatInterval > 0 && burst.countCurve.minMaxState === 0)
    && uv.enabled && uv.mode === 1 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && uv.sprites?.length === 4 && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0
    && uv.startFrame.scalar > 0 && uv.startFrame.scalar <= 1 && uv.frameOverTime.minMaxState === 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 1 && custom.mode1 === 0;
}

export function isWorldViewCircleSpriteSequence(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer,
  sprite?: CharacterWorldParticleSprite): boolean {
  return hasWorldViewCircleSpriteSequence(source) && sprite?.frameRects?.length === 4
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1 && renderer.m_SortMode === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,31'
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
}

function hasLocalTiltedSpriteSequence(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && initial.startRotationX?.minMaxState === 0 && Number.isFinite(initial.startRotationX.scalar) && initial.startRotationX.scalar !== 0
    && zeroCurve(initial.startRotationY) === true && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1
    && uv.enabled && uv.mode === 1 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && uv.sprites?.length === 16 && uv.frameOverTime.minMaxState === 1 && zeroCurve(uv.startFrame) === true
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 1 && custom.mode1 === 0;
}

export function isLocalTiltedSpriteSequence(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer,
  sprite?: CharacterWorldParticleSprite): boolean {
  return hasLocalTiltedSpriteSequence(source) && sprite?.frameRects?.length === source.UVModule.sprites?.length
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1 && renderer.m_SortMode === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,31'
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
}

function hasTumblingScalarHalfAtlas(source: CharacterWorldParticleSource, looping = false): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, UVModule: uv, CustomDataModule: custom } = source;
  const randomRange = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.minScalar) && Number.isFinite(value.scalar);
  return source.scalingMode === 0 && source.looping === looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.radius.mode === 0
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === (looping && axis === 'z' ? 90 : 0)
      && Number.isFinite(shape.m_Scale[axis]) && shape.m_Scale[axis] > 0)
    && !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(randomRange)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(randomRange)
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.ExternalForcesModule?.enabled && !source.CollisionModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.uvChannelMask === -1
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 0 && uv.frameOverTime.minMaxState === 0
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function hasWorldViewTumblingHalfAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission, VelocityModule: velocity } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && hasTumblingScalarHalfAtlas(source)
    && (!velocity.enabled || (!velocity.inWorldSpace && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const]
      .every(axis => zeroCurve(velocity[axis])) && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1))
    && shape.m_Scale.x === 2 && shape.m_Scale.y === 2 && shape.m_Scale.z === 2
    && shape.arc.value === f(174.91) && zeroCurve(source.UVModule.startFrame) === true && zeroCurve(source.UVModule.frameOverTime) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 2 && burst.repeatInterval > 0
    && burst.probability === 1 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 100;
}

function hasLocalTumblingHalfAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, EmissionModule: emission, VelocityModule: velocity } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && hasTumblingScalarHalfAtlas(source)
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && shape.m_Scale.z === 1
    && shape.arc.value === 360 && source.UVModule.startFrame.scalar === .5 && source.UVModule.frameOverTime.scalar === f(.9999)
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 2)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1
    && burst.probability === 1 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 100;
}

function hasLoopingWorldTumblingHalfAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, UVModule: uv } = source;
  return hasLoopingCircleDistanceBursts(source) && hasTumblingScalarHalfAtlas(source, true)
    && shape.arc.value === 360 && shape.m_Scale.x === 1 && shape.m_Scale.z === 1
    && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.x) === true && zeroCurve(velocity.z) === true
    && velocity.y.minMaxState === 3 && [velocity.y.minScalar, velocity.y.scalar].every(Number.isFinite)
    && velocity.orbitalX?.minMaxState === 0 && Number.isFinite(velocity.orbitalX.scalar) && velocity.orbitalX.scalar !== 0
    && [velocity.orbitalY, velocity.orbitalZ, velocity.radial, velocity.orbitalOffsetX,
      velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1;
}

export function isLoopingWorldTumblingHalfAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderAlignment === 0 && isTumblingHalfAtlasRenderer(renderer) && hasLoopingWorldTumblingHalfAtlas(source);
}

function isTumblingHalfAtlasRenderer(renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderMode === 0 && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0);
}

export function isLocalTumblingHalfAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderAlignment === 2 && isTumblingHalfAtlasRenderer(renderer) && hasLocalTumblingHalfAtlas(source);
}

/** Source World edge leaves tumble around all three axes with authored atlas offsets. */
function hasWorldEdgeViewLeafBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, VelocityModule: velocity,
    EmissionModule: emission, UVModule: uv, CustomDataModule: custom, ClampVelocityModule: limit } = source;
  const [burst] = emission.m_Bursts;
  const range = (curve?: ParticleCurve) => curve?.minMaxState === 3 && [curve.scalar, curve.minScalar].every(Number.isFinite);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && source.playOnAwake === true && source.autoRandomSeed === false && zeroCurve(source.startDelay) === true
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.radius.spread === 0 && shape.radiusThickness === 1
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.arc.spread === 0
    && axes.every(axis => shape.m_Rotation[axis] === 0) && shape.m_Scale.x > 0 && shape.m_Scale.y === 1 && shape.m_Scale.z === 0
    && Number.isFinite(shape.m_Position.x) && shape.m_Position.y === 0 && shape.m_Position.z === 0
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && !initial.size3D && initial.rotation3D && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(range)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(range)
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && range(velocity.x) && range(velocity.speedModifier)
    && [velocity.y, velocity.z, velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(axis => velocity[axis])]
      .every(value => zeroCurve(value) === true)
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.dampen === 1 && limit.magnitude.minMaxState === 2
    && zeroCurve(limit.drag) === true && emission.enabled && zeroCurve(emission.rateOverTime) === true
    && zeroCurve(emission.rateOverDistance) === true && emission.m_Bursts.length === 1 && burst.time === 0
    && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .5
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === f(.9999) && !uv.flipU && !uv.flipV
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function hasWorldCircleViewStartAndLifetimeRotation(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, UVModule: uv,
    EmissionModule: emission, CustomDataModule: custom } = source;
  const randomRange = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.minScalar) && Number.isFinite(value.scalar);
  const burst = emission.m_Bursts[0];
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.value === 360 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.radius.spread === 0 && shape.radiusThickness === 1
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(randomRange)
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(randomRange)
    && !source.RotationBySpeedModule?.enabled && !source.VelocityModule.enabled && !source.NoiseModule.enabled
    && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled && !source.CollisionModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.uvChannelMask === -1 && uv.timeMode === 0
    && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function hasWorldFacingRotationSource(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule;
  const rotation = source.RotationModule;
  const velocity = source.VelocityModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !initial.size3D && initial.rotation3D
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(value => value?.minMaxState === 3
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(value => value?.minMaxState === 2)
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.ExternalForcesModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]))
    && velocity.radial?.minMaxState === 0 && velocity.radial.scalar === 1
    && source.UVModule.enabled && source.UVModule.mode === 0 && source.UVModule.tilesX === 1 && source.UVModule.tilesY === 2
    && source.CustomDataModule.enabled && source.CustomDataModule.mode0 === 1 && source.CustomDataModule.vectorComponentCount0 === 2
    && source.CustomDataModule.mode1 === 0;
}
function hasWorldFacingSizedCircleSource(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule, rotation = source.RotationModule, uv = source.UVModule, shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && initial.size3D && !initial.rotation3D
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(size => size?.minMaxState === 3
      && [size.scalar, size.minScalar].every(value => Number.isFinite(value) && value >= 0))
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.ExternalForcesModule?.enabled && !source.RotationBySpeedModule?.enabled
    && (!rotation.enabled || (rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(curve =>
      curve?.minMaxState === 2 && Number.isFinite(curve.scalar) && Number.isFinite(curve.minScalar))))
    && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar)
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === .5;
}
function isWorldFacingRotationLeaf(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return (hasWorldFacingRotationSource(source) || hasWorldFacingSizedCircleSource(source))
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 3
    && renderer.m_AllowRoll && renderer.m_SortMode === 3 && renderer.m_MaxParticleSize === 1 && renderer.m_MinParticleSize === 0
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}
function hasWorldEdgeLocalStream(source: CharacterWorldParticleSource): boolean {
  const v=source.VelocityModule,c=source.CustomDataModule;
  return hasWorldEdgeMeshRotation(source) && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && v.enabled && !v.inWorldSpace && [...zeroOrbitCurves,'orbitalZ' as const].every(axis=>zeroCurve(v[axis]))
    && [v.x,v.y,v.z,v.radial].every(value=>value && [0,3].includes(value.minMaxState)
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && v.speedModifier.minMaxState===0 && v.speedModifier.scalar===1
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && c.enabled && c.mode0===1 && c.vectorComponentCount0===4 && c.mode1===0;
}
function hasLocalViewEdgeMesh(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, initial = source.InitialModule, custom = source.CustomDataModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 12 && shape.radius.mode === 3 && shape.radius.spread === 0
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && shape.arc.mode === 0
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Rotation[axis] === 0
      && Number.isFinite(shape.m_Position[axis]))
    && shape.randomDirectionAmount === 0 && shape.sphericalDirectionAmount === 0 && shape.randomPositionAmount === 0
    && !initial.size3D && initial.rotation3D && initial.randomizeRotationDirection === 0
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(rotation => rotation
      && [0, 3].includes(rotation.minMaxState) && Number.isFinite(rotation.scalar) && Number.isFinite(rotation.minScalar))
    && zeroCurve(initial.startSpeed) === true && !source.VelocityModule.enabled && !source.ForceModule.enabled
    && !source.NoiseModule.enabled && !source.UVModule.enabled && !source.RotationBySpeedModule?.enabled
    && source.RotationModule.enabled && source.RotationModule.separateAxes
    && [source.RotationModule.x, source.RotationModule.y, source.RotationModule.curve].every(axis => axis?.minMaxState === 2)
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && zeroCurve(source.EmissionModule.rateOverTime) === true && zeroCurve(source.EmissionModule.rateOverDistance) === true
    && source.EmissionModule.m_Bursts.length > 0 && source.EmissionModule.m_Bursts.every(burst => burst.time === 0
      && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0
      && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0);
}
export function isLocalViewEdgeMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalViewEdgeMesh(source) && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0
    && renderer.m_MaxParticleSize === .5 && !renderer.m_ApplyActiveColorSpace && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38'
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
}
function hasWorldViewPaperMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, RotationBySpeedModule: speedRotation,
    UVModule: uv, EmissionModule: emission, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  const worldBurst = source.moveWithTransform === 1 && !source.looping && !source.prewarm && shape.type === 10
    && zeroCurve(emission.rateOverTime) === true && emission.m_Bursts.length === 1 && burst.countCurve.minMaxState === 0
    && burst.cycleCount === 0 && burst.repeatInterval > 0 && burst.time === 0 && burst.probability === 1;
  const localLoop = source.moveWithTransform === 0 && source.looping && source.prewarm && shape.type === 18
    && source.lengthInSec === 1 && source.simulationSpeed === 1 && zeroCurve(source.startDelay) === true
    && zeroCurve(initial.startSpeed) === true && zeroCurve(initial.gravityModifier) === true
    && !source.VelocityModule.inWorldSpace && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0 && !emission.m_Bursts.length;
  return (worldBurst || localLoop) && source.scalingMode === 0 && !source.playOnAwake
    && shape.enabled && shape.arc.mode === 0 && !initial.size3D && !initial.rotation3D
    && initial.startRotation.minMaxState === 3 && rotation.enabled && rotation.separateAxes
    && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === 3)
    && speedRotation?.enabled === true && !speedRotation.separateAxes && speedRotation.curve.minMaxState === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === -1
    && uv.tilesX === 2 && uv.tilesY === 2 && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .75
    && zeroCurve(emission.rateOverDistance) === true
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 3 && custom.mode1 === 0
    && custom.vector0_0.minMaxState === 3 && custom.vector0_1.minMaxState === 0 && custom.vector0_2?.minMaxState === 1;
}
export function isWorldViewPaperMesh(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldViewPaperMesh(source) && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 0
    && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5 && renderer.m_UseCustomVertexStreams
    && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38'
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
}
export function hasWorldCircleMeshRotation(source: CharacterWorldParticleSource): boolean {
  const initial = source.InitialModule, rotation = source.RotationModule, speedRotation = source.RotationBySpeedModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !initial.size3D && !initial.rotation3D && [0, 3].includes(initial.startRotation.minMaxState)
    && (!rotation.enabled || (!rotation.separateAxes && rotation.curve.minMaxState === 0))
    && (!speedRotation?.enabled || (!speedRotation.separateAxes && speedRotation.curve.minMaxState === 0));
}
function hasLocalSpriteMesh(source: CharacterWorldParticleSource): boolean {
  const uv = source.UVModule, custom = source.CustomDataModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled
    && source.InitialModule.size3D && !source.InitialModule.rotation3D
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && uv.enabled && uv.mode === 1 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.sprites?.length === 1 && [0, 1].includes(uv.frameOverTime.minMaxState)
    && zeroCurve(uv.startFrame) === true && !uv.flipU && !uv.flipV;
}
function hasWorldFlatEdgeScalarAtlas(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, initial = source.InitialModule, velocity = source.VelocityModule, uv = source.UVModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && shape.enabled && shape.type === 12 && shape.radius.mode === 0 && shape.radius.value > 0
    && shape.arc.mode === 0 && shape.arc.value === 360 && shape.m_Rotation.x === -90
    && shape.m_Rotation.y === 0 && shape.m_Rotation.z === 0
    && axes.every(axis => shape.m_Position[axis] === 0)
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && shape.m_Scale.z === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.rotation3D && !initial.size3D && initial.startRotation.minMaxState === 3
    && Number.isFinite(initial.startRotation.scalar) && Number.isFinite(initial.startRotation.minScalar)
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 3
      && Number.isFinite(velocity[axis].scalar) && Number.isFinite(velocity[axis].minScalar))
    && velocity.orbitalX?.minMaxState === 3 && Number.isFinite(velocity.orbitalX.scalar) && Number.isFinite(velocity.orbitalX.minScalar)
    && [velocity.orbitalY, velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY,
      velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 3 && uv.tilesY === 3 && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0
    && Number.isFinite(uv.startFrame.scalar) && uv.startFrame.scalar > 0 && uv.startFrame.scalar < 1;
}

function hasLocalConeXYZCurveMesh(source: CharacterWorldParticleSource): boolean {
  const shape = source.ShapeModule, initial = source.InitialModule, velocity = source.VelocityModule;
  const rotation = source.RotationModule;
  return source.moveWithTransform === 0 && source.scalingMode === 1 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 4 && shape.arc.mode === 0 && shape.arc.value === 360 && shape.radius.mode === 0
    && shape.angle! > 0 && shape.angle! < 90
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D
    && [initial.startRotationX, initial.startRotationY, initial.startRotation, initial.startSpeed, initial.startSize]
      .every(value => value?.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
    && velocity.enabled && !velocity.inWorldSpace
    && axes.every(axis => velocity[axis].minMaxState === 3
      && Number.isFinite(velocity[axis].scalar) && Number.isFinite(velocity[axis].minScalar))
    && zeroOrbitCurves.every(axis => zeroCurve(velocity[axis])) && zeroCurve(velocity.orbitalZ) === true
    && velocity.radial?.minMaxState === 3 && Number.isFinite(velocity.radial.scalar) && Number.isFinite(velocity.radial.minScalar)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && rotation.enabled && rotation.separateAxes
    && [rotation.x, rotation.y, rotation.curve].every(value => value?.minMaxState === 1 && Number.isFinite(value.scalar))
    && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.ExternalForcesModule?.enabled && !source.UVModule.enabled;
}

function hasLocalCircleMeshRotation(source: CharacterWorldParticleSource): boolean {
  const uv = source.UVModule;
  return source.moveWithTransform === 0 && source.RotationBySpeedModule?.enabled === true
    && (!uv.enabled || (uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
      && uv.animationType === 0 && uv.cycles === 1 && zeroCurve(uv.frameOverTime) === true && zeroCurve(uv.startFrame) === true))
    && zeroCurve(source.InitialModule.startSpeed) === true
    && hasWorldCircleMeshRotation({ ...source, moveWithTransform: 1 });
}
/** List-only External Forces with exclusively null source pointers never apply a force field. */
export function hasWorldEdgeNullForceBursts(source: CharacterWorldParticleSource): boolean {
  const { ExternalForcesModule: external, ShapeModule: shape, EmissionModule: emission, VelocityModule: velocity, UVModule: uv } = source;
  const integerRange = (value: ParticleCurve) => value.minMaxState === 3
    && [value.minScalar, value.scalar].every(count => Number.isSafeInteger(count) && count >= 0);
  return hasWorldLifetimeRotationCurves(source) && !source.playOnAwake && !source.prewarm && !source.InitialModule.size3D
    && shape.enabled && shape.type === 12 && shape.arc.mode === 0 && shape.radius.mode === 0
    && !shape.radius.spread && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Rotation[axis] === 0) && !shape.alignToDirection
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationBySpeedModule?.enabled
    && external?.enabled === true && external.influenceFilter === 1 && external.influenceList.length > 0
    && external.influenceList.every(pointer => pointer.m_PathID === '0')
    && velocity.enabled && velocity.inWorldSpace && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const]
      .every(axis => zeroCurve(velocity[axis]) === true)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 3 && uv.tilesY === 3 && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === f(8 / 9)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length > 0 && emission.m_Bursts.every(burst => Number.isSafeInteger(burst.cycleCount)
      && burst.cycleCount >= 1 && burst.probability === 1 && Number.isFinite(burst.time) && burst.time >= 0
      && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0
      && (integerRange(burst.countCurve) || burst.countCurve.minMaxState === 0
        && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar >= 0));
}

function hasRepeatingBurstCountCurve(source: CharacterWorldParticleSource, burst: ParticleBurst, localMeshAtlas: boolean): boolean {
  const count = burst.countCurve;
  const world = hasWorldLifetimeRotationCurves(source) && count.minMaxState === 1;
  const atlas = localMeshAtlas && count.minMaxState === 2 && count.maxCurve.m_Curve.length > 0 && count.minCurve.m_Curve.length > 0
    && [count.scalar, count.minScalar].every(value => value >= 0 && Number.isFinite(value));
  return (world || atlas) && source.ShapeModule.type === 10
    && burst.time === 0 && burst.cycleCount > 1 && burst.repeatInterval > 0 && Number.isFinite(burst.repeatInterval);
}
function hasLoopingWorldCircleAtlasRangeBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping
    && Number.isFinite(source.lengthInSec) && source.lengthInSec > 0 && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && shape.radius.mode === 0 && shape.radiusThickness === 1
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && shape.m_Scale.x === shape.m_Scale.y && !initial.size3D && !initial.rotation3D
    && initial.startRotation.minMaxState === 3 && [initial.startRotation.minScalar, initial.startRotation.scalar].every(Number.isFinite)
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.VelocityModule.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.CollisionModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.repeatInterval > 0 && Number.isFinite(burst.repeatInterval) && burst.countCurve.minMaxState === 3
    && [burst.countCurve.minScalar, burst.countCurve.scalar].every(value => Number.isSafeInteger(value) && value > 0)
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1
    && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar)
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === f(.9999);
}

function hasWorldLoopingRadialCircle(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, UVModule: uv, CustomDataModule: custom } = source;
  const time = emission.rateOverTime, distance = emission.rateOverDistance;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && shape.radiusThickness === 1 && shape.arc.mode === 0 && shape.arc.value === 360 && !shape.arc.spread
    && shape.randomDirectionAmount === 1 && shape.sphericalDirectionAmount === 1 && !shape.randomPositionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && !emission.m_Bursts.length
    && [time, distance].every(rate => rate.minMaxState === 0 && Number.isFinite(rate.scalar))
    && time.scalar >= 0 && distance.scalar > 0 && (time.scalar > 0 || zeroCurve(initial.startSpeed) === true)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.frameOverTime.minMaxState === 0 && [0,.5].includes(uv.frameOverTime.scalar) && zeroCurve(uv.startFrame) === true
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2;
}

export function isWorldLoopingRadialCircleView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldLoopingRadialCircle(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

/** Authored looping World circle with a single atlas sprite and scrolling high noise. */
export function hasWorldLoopingNoiseSprite(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, NoiseModule: noise, UVModule: uv,
    ExternalForcesModule: external } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.mode === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.VelocityModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && external?.enabled === true && external.influenceFilter === 0 && external.influenceList.length === 0
    && noise.enabled && noise.quality === 2 && noise.octaves === 1 && !noise.separateAxes && !noise.remapEnabled
    && noise.strength.minMaxState === 2 && noise.scrollSpeed.minMaxState === 0 && Number.isFinite(noise.scrollSpeed.scalar)
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.tilesX === 1 && uv.tilesY === 1 && uv.cycles === 1
    && zeroCurve(uv.frameOverTime) === true && zeroCurve(uv.startFrame) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 3 && [burst.countCurve.minScalar, burst.countCurve.scalar]
      .every(count => Number.isSafeInteger(count) && count >= 0) && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0;
}

function isUnboundedRangeBurst(source: CharacterWorldParticleSource, burst: ParticleBurst): boolean {
  const space = source.moveWithTransform === 0 || (source.moveWithTransform === 1 && source.scalingMode === 0
    && source.ShapeModule.enabled && (source.ShapeModule.type === 10 || hasWorldBoxFixedStartSize(source)
      || hasWorldConeVolumeOrbitalBurst(source) || hasWorldGrayscaleRectangleStream(source)
      || hasWorldDissolveEdgeStream(source) || hasWorldEdgeRampBursts(source) || (source.ShapeModule.type === 12 && hasTumblingViewAtlas(source))))
    || hasWorldShapeOnlyCircleVelocityMesh(source)
    || hasWorldShapeOnlyCircleStretch(source) || hasWorldRectangleAxisStretchBurst(source);
  return (source.looping ? hasWorldShapeOnlyConeVelocityMesh(source) || hasWorldEmptyCollisionLoop(source)
    || hasLoopingWorldCircleAtlasRangeBurst(source) || hasWorldLoopingNoiseSprite(source) : space)
    && burst.cycleCount === 0 && burst.countCurve.minMaxState === 3
    && Number.isFinite(burst.time) && burst.time >= 0 && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0;
}
export function hasUnboundedWorldRangeBursts(source: CharacterWorldParticleSource): boolean {
  return source.moveWithTransform === 1 && source.EmissionModule.m_Bursts.some(burst => isUnboundedRangeBurst(source, burst));
}
function isUnboundedWorldCurveBurst(source: CharacterWorldParticleSource, burst: ParticleBurst): boolean {
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && source.VelocityModule.enabled
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && zeroCurve(source.EmissionModule.rateOverTime) === true && zeroCurve(source.EmissionModule.rateOverDistance) === true
    && (burst.countCurve.minMaxState === 2 || (burst.countCurve.minMaxState === 1
      && hasWorldRampCustom1(source) && burst.countCurve.maxCurve.m_Curve.length > 0))
    && Number.isFinite(burst.countCurve.scalar) && burst.countCurve.scalar >= 0
    && burst.time === 0 && burst.cycleCount === 0 && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0;
}
type ParticleUvRect = readonly [left: number, bottom: number, right: number, top: number];
export type CharacterWorldParticleSprite = {
  readonly texture: string;
  readonly uvRect: ParticleUvRect;
  readonly frameRects?: readonly ParticleUvRect[];
};
export type CharacterWorldParticleShapeMask = {
  readonly width: number;
  readonly height: number;
  readonly alpha: Uint8Array;
  readonly rgbMatchesAlpha?: true;
};
type ParticleMesh = Pick<EffectGeometry, 'positions' | 'uv' | 'indices'>;
export type CharacterWorldParticleMode = 'external' | 'external-local' | 'spine-event' | 'path-distance' | 'view-billboard' | 'world-aligned-burst';
export type CharacterWorldParticle = SwordNativeParticle & {
  rotation: number; gravity: number; inverseLifetime: number; agePercent: number;
  birthPosition?: readonly [number, number, number];
  noiseSizeFactor?: number;
  meshCustomAge?: number;
};
const f = Math.fround;
const localMeshStreamLayout = '0,3,4,8,21,5,24,34,38';
const degrees = f(180 / Math.PI);
const axes = ['x', 'y', 'z'] as const;
const zeroCurve = (input?: ParticleCurve) => input && [0, 3].includes(input.minMaxState)
  && input.scalar === 0 && (input.minMaxState === 0 || input.minScalar === 0);
export function isWorldShapeOnlyMediumCircleBillboard(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, NoiseModule: noise, UVModule: uv, EmissionModule: emission } = source;
  const finiteRange = (value?: ParticleCurve) => value?.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 1 && source.scalingMode === 2 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 180 && shape.radius.mode === 0
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 1 && shape.m_Scale.z === 0
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && finiteRange(initial.startRotation)
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled
    && noise.enabled && noise.quality === 1 && noise.octaves === 1 && noise.separateAxes && !noise.remapEnabled
    && [noise.strength, noise.strengthY, noise.strengthZ].every(finiteRange)
    && noise.scrollSpeed.minMaxState === 1 && Number.isFinite(noise.scrollSpeed.scalar)
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 2
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0 && emission.m_Bursts[0].probability === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.cycles === 8 && uv.frameOverTime.minMaxState === 1 && finiteRange(uv.startFrame) && !uv.flipU && !uv.flipV
    && (!renderer || (renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && !renderer.m_ApplyActiveColorSpace
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && axes.every(axis => renderer.m_Pivot[axis] === 0) && renderer.m_Flip.x === 1 && !renderer.m_Flip.y && !renderer.m_Flip.z));
}

function hasLocalBoxWorldBurstAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation,
    UVModule: uv, CustomDataModule: custom, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  const range = (value: ParticleCurve) => value.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  const controlledAtlas = source.playOnAwake === false && uv.uvChannelMask === -1
    && burst?.repeatInterval === f(.05) && burst.countCurve.minScalar === 2 && burst.countCurve.scalar === 3;
  const sourceAtlas = source.playOnAwake === true ? uv.tilesX === 3 && uv.tilesY === 3
    : controlledAtlas && uv.tilesX === 4 && uv.tilesY === 4
      && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .9375;
  const controlledBoxAtlas = controlledAtlas && source.lengthInSec === .5
    && shape.m_Scale.x === 15 && shape.m_Scale.y === 60 && shape.m_Scale.z === 1
    && zeroCurve(initial.startSpeed) === true && zeroCurve(initial.gravityModifier) === true
    && zeroCurve(velocity.y) === true && zeroCurve(velocity.z) === true
    && uv.tilesX === uv.tilesY && ((uv.tilesX === 2 && zeroCurve(uv.startFrame) === true)
      || (uv.tilesX === 3 && uv.startFrame.minMaxState === 3
        && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === f(8 / 9)));
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && (sourceAtlas || controlledBoxAtlas)
    && !source.prewarm && shape.enabled && shape.type === 5 && shape.radius.mode === 0 && !shape.radius.spread
    && shape.arc.mode === 0 && !shape.arc.spread && !shape.alignToDirection
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && !initial.size3D && !initial.rotation3D && range(initial.startRotation)
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => range(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.ClampVelocityModule.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && !source.RotationBySpeedModule?.enabled && emission.enabled
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.countCurve.minMaxState === 3 && burst.repeatInterval > 0 && Number.isFinite(burst.repeatInterval)
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && (range(uv.startFrame) || controlledBoxAtlas) && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function hasLocalCircleWorldBurstAtlas(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation,
    UVModule: uv, CustomDataModule: custom, EmissionModule: emission, ClampVelocityModule: limit } = source;
  const ranged = (value: ParticleCurve) => value.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && (shape.arc.value === 180 || uv.tilesX === 4 && uv.tilesY === 4 && shape.arc.value === 360)
    && shape.radius.mode === 0 && !shape.randomDirectionAmount && !shape.randomPositionAmount
    && !shape.sphericalDirectionAmount && !shape.alignToDirection && !initial.size3D && !initial.rotation3D
    && ranged(initial.startRotation) && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && velocity.enabled && velocity.inWorldSpace && axes.every(axis => ranged(velocity[axis]))
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0 && emission.m_Bursts[0].cycleCount === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && ((uv.tilesY === 3 && (uv.tilesX === 3 || (uv.tilesX === 2 && uv.uvChannelMask === -1
      && shape.m_Scale.x === 1 && shape.m_Scale.y === .5 && shape.m_Scale.z === 1
      && limit.dampen === 1 && limit.magnitude.minMaxState === 2)))
      || (uv.tilesX === 4 && uv.tilesY === 4 && uv.uvChannelMask === -1
        && shape.m_Scale.y === 1 && shape.m_Scale.z === 1 && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
        && (shape.arc.value === 180 ? [.5, 1].includes(shape.m_Scale.x) && shape.m_Rotation.z === -90
          : shape.m_Scale.x === 1 && shape.m_Rotation.z === 0)
        && limit.dampen === 1 && limit.magnitude.minMaxState === 2
        && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .9375))
    && ranged(uv.startFrame) && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function isLocalCircleWorldBurstAtlasRoll(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return source.ShapeModule.arc.value === 360 && hasLocalCircleWorldBurstAtlas(source)
    && renderer.m_RenderMode === 0 && isWorldLocalAxisCircleFixedGridRenderer(renderer);
}

export function isLocalCircleWorldBurstAtlas(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return isLocalCircleWorldBurstAtlasRoll(source, renderer) || hasLocalCircleWorldBurstAtlas(source) && source.ShapeModule.arc.value === 180 && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldPrewarmedDissolveCircle(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission,
    UVModule: uv, CustomDataModule: custom, ClampVelocityModule: limit } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.looping && source.prewarm === true
    && source.playOnAwake === true && source.lengthInSec > 0 && !source.startDelay?.scalar
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value > 0
    && shape.radius.mode === 0 && shape.m_Scale.z === 0
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true
    && velocity.enabled && !velocity.inWorldSpace && velocity.speedModifier.minMaxState === 1
    && [velocity.x, velocity.y, velocity.z].every(axis => axis.minMaxState === 3)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && limit.enabled && !limit.separateAxis && limit.dampen === 0 && limit.drag.minMaxState === 0 && limit.drag.scalar > 0
    && !limit.multiplyDragByParticleSize && limit.multiplyDragByParticleVelocity === true
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar >= 0
    && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 4 && uv.tilesY === 4
    && uv.animationType === 0 && uv.uvChannelMask === 1 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0;
}

function isWorldPrewarmedDissolveView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldPrewarmedDissolveCircle(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

export function isLocalCircleDissolveView(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission,
    UVModule: uv, CustomDataModule: custom, ClampVelocityModule: limit } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 180 && shape.radius.mode === 0
    && shape.m_Scale.z === 0 && !shape.alignToDirection && !shape.randomPositionAmount
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startSpeed) === true && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.y].every(axis => axis.minMaxState === 3)
    && [velocity.z, ...zeroOrbitCurves.map(key => velocity[key]), velocity.orbitalZ, velocity.radial].every(zeroCurve)
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.dampen === 1 && limit.magnitude.minMaxState === 1
    && limit.drag.minMaxState === 0 && limit.drag.scalar === 1 && limit.multiplyDragByParticleSize === true && limit.multiplyDragByParticleVelocity === true
    && source.SizeModule.enabled && !source.SizeModule.separateAxes && [1, 2].includes(source.SizeModule.curve.minMaxState)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.probability === 1
    && burst.repeatInterval > 0 && burst.countCurve.minMaxState === 3
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
    && uv.tilesX === 4 && uv.tilesY === 4 && uv.uvChannelMask === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.startFrame) === true && uv.frameOverTime.minMaxState === 1
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
}

function hasLocalCircleWorldAtlasMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation,
    UVModule: uv, CustomDataModule: custom, EmissionModule: emission, ClampVelocityModule: limit } = source;
  const range = (value?: ParticleCurve) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 3 && shape.arc.spread === 0
    && shape.radius.mode === 0 && shape.radius.spread === 0
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && initial.size3D && !initial.rotation3D && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(range)
    && velocity.enabled && velocity.inWorldSpace && [velocity.x, velocity.y, velocity.z].every(range)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]))
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === 2)
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.uvChannelMask === -1
    && uv.tilesX === 3 && uv.tilesY === 3 && uv.cycles === 1 && range(uv.startFrame)
    && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 3
    && custom.mode1 === 1 && custom.vectorComponentCount1 === 1
    && custom.vector0_2?.minMaxState === 1 && custom.vector1_0?.minMaxState === 1
    && emission.enabled && emission.m_Bursts.length > 0
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true;
}

function hasLocalCircleWorldVelocityMesh(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 1 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.value === 180 && shape.arc.mode === 0 && shape.radius.mode === 0
    && shape.radiusThickness === 1 && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && shape.m_Scale.x === 1 && shape.m_Scale.y === .5 && shape.m_Scale.z === 1
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && initial.rotation3D && zeroCurve(initial.startSpeed) === true && zeroCurve(initial.gravityModifier) === true
    && [initial.startRotationX, initial.startRotationY, initial.startRotation].every(axis => axis?.minMaxState === 3
      && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && velocity.enabled && velocity.inWorldSpace && zeroOrbitCurves.every(axis => zeroCurve(velocity[axis]))
    && zeroCurve(velocity.z) === true && [velocity.x, velocity.y, velocity.orbitalZ, velocity.radial, velocity.speedModifier]
      .every(axis => axis?.minMaxState === 3 && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.ExternalForcesModule?.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.UVModule.enabled
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0;
}

function hasLocalTwoAxisOrbit(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity } = source;
  const finiteOrbit = (input: ParticleCurve | undefined) => input !== undefined && [0, 3].includes(input.minMaxState)
    && Number.isFinite(input.scalar) && Number.isFinite(input.minScalar) && !zeroCurve(input);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && [10, 18].includes(shape.type) && shape.arc.mode === 0
    && velocity.enabled && !velocity.inWorldSpace && finiteOrbit(velocity.orbitalX) && finiteOrbit(velocity.orbitalY)
    && [velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve);
}

function hasLocalRectangleRangeOrbit(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity } = source;
  const finiteRange = (input: ParticleCurve | undefined) => input?.minMaxState === 3
    && Number.isFinite(input.scalar) && Number.isFinite(input.minScalar);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 18 && shape.arc.mode === 0
    && velocity.enabled && !velocity.inWorldSpace
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(finiteRange)
    && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve);
}

function hasLocalCircleXYZOrbit(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && velocity.enabled && !velocity.inWorldSpace
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(curve => curve?.minMaxState === 0
      && Number.isFinite(curve.scalar) && curve.scalar !== 0)
    && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve);
}
function hasLocalCircleYOrbit(source: CharacterWorldParticleSource): boolean {
  const velocity = source.VelocityModule, shape = source.ShapeModule;
  const orbitY = velocity.orbitalY;
  const randomOrbit = orbitY?.minMaxState === 3 && [velocity.x, velocity.y, velocity.z].every(zeroCurve);
  // Local XY ranges and a constant Y orbit use the same orbital displacement as random Y.
  const constantOrbit = orbitY?.minMaxState === 0 && orbitY.scalar !== 0 && zeroCurve(velocity.z) === true
    && [velocity.x, velocity.y].every(value => value.minMaxState === 3
      && [value.scalar, value.minScalar].every(Number.isFinite));
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping
    && shape.enabled && shape.type === 10 && shape.randomDirectionAmount === 0
    && Number.isFinite(shape.randomPositionAmount) && shape.randomPositionAmount >= 0 && shape.randomPositionAmount <= 1
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && velocity.enabled && !velocity.inWorldSpace && (randomOrbit || constantOrbit)
    && [orbitY!.scalar, orbitY!.minScalar].every(Number.isFinite)
    && [velocity.orbitalX, velocity.orbitalZ, velocity.radial,
      velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve);
}
export function isLocalCircleTrailBillboard(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const shape = source.ShapeModule, emission = source.EmissionModule, trail = source.TrailModule, uv = source.UVModule;
  const fixedAtlasTile = uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0
    && uv.tilesX === 2 && uv.tilesY === 2 && uv.cycles === 1 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0
    && uv.startFrame.minMaxState === 0 && [0, .25, .5, .75].includes(uv.startFrame.scalar);
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && trail?.enabled === true && trail.dieWithParticles && shape.enabled && shape.type === 10
    && shape.arc.mode === 0 && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && (!uv.enabled || fixedAtlasTile)
    && source.CustomDataModule.mode1 === 0 && source.CustomDataModule.vectorComponentCount0 === 4
    && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].cycleCount === 1
    && (!renderer || (renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_UseCustomVertexStreams
      && renderer.m_VertexStreams.join(',') === '0,3,4,32'));
}
export function isLocalCircleNoiseTrail(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, NoiseModule: noise, RotationModule: rotation,
    VelocityModule: velocity, ClampVelocityModule: limit, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.radiusThickness === 0
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.SizeModule.separateAxes && !source.ForceModule.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(key => zeroCurve(velocity[key]))
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.magnitude.minMaxState === 1 && zeroCurve(limit.drag) === true
    && noise.enabled && noise.quality === 2 && noise.octaves === 1 && !noise.separateAxes && noise.damping && !noise.remapEnabled
    && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && noise.scrollSpeed.minMaxState === 0 && Number.isFinite(noise.scrollSpeed.scalar)
    && noise.rotationAmount.minMaxState === 0 && noise.rotationAmount.scalar > 0 && zeroCurve(noise.sizeAmount) === true
    && rotation.enabled && rotation.separateAxes && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === 2)
    && uv.enabled && uv.mode === 1 && uv.sprites?.length === 4 && uv.timeMode === 0 && uv.animationType === 0
    && uv.cycles === 1 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar === 0 && uv.frameOverTime.scalar === f(.9999)
    && isPersistentLocalGradientTrail(source.TrailModule) && (!renderer || (renderer.m_RenderMode === 0
      && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'));
}
export function isWorldEdgeRangeParticleTrail(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, EmissionModule: emission, TrailModule: trail, InitialModule: initial } = source;
  const range = (value: ParticleCurve | undefined) => value?.minMaxState === 3
    && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 12 && !shape.alignToDirection && shape.radius.mode === 0 && shape.radius.value > 0
    && shape.m_Scale.x > 0 && Number.isFinite(shape.m_Scale.x) && shape.m_Scale.y === 1 && shape.m_Scale.z === 1
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.UVModule.enabled && source.CustomDataModule.enabled && source.CustomDataModule.mode0 === 1
    && source.CustomDataModule.vectorComponentCount0 === 2 && source.CustomDataModule.mode1 === 0
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.y, velocity.orbitalY, velocity.speedModifier].every(range)
    && [velocity.z, velocity.orbitalX, velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
    && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar)
    && trail?.enabled === true && !trail.worldSpace && !trail.dieWithParticles && trail.sizeAffectsWidth && !trail.sizeAffectsLifetime
    && trail.inheritParticleColor && trail.lifetime.minMaxState === 3 && trail.lifetime.minScalar > 0 && trail.lifetime.scalar > 0
    && trail.widthOverTrail.minMaxState === 0 && trail.widthOverTrail.scalar > 0
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar > 0
    && (!renderer || (renderer.m_RenderMode === 5 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
      && !renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,1,3,4'));
}
export function isWorldFlatCircleParticleTrail(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, EmissionModule: emission, TrailModule: trail, InitialModule: initial } = source;
  const [burst] = emission.m_Bursts;
  const orbitalRange = (value: ParticleCurve | undefined) =>
    value?.minMaxState === 3 && [value.scalar, value.minScalar].every(Number.isFinite);
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radius.value > 0 && Number.isFinite(shape.radius.value)
    && shape.arc.mode === 0 && shape.arc.value === 180 && shape.radiusThickness === 1
    && shape.m_Scale.x === 1 && shape.m_Scale.y === 0 && shape.m_Scale.z === 1
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && !source.UVModule.enabled && !source.CustomDataModule.enabled
    && trail?.enabled === true && trail.lifetime.minMaxState === 3 && !trail.dieWithParticles && trail.sizeAffectsWidth
    && velocity.enabled && !velocity.inWorldSpace && orbitalRange(velocity.y)
    && orbitalRange(velocity.orbitalY) && orbitalRange(velocity.orbitalZ) && orbitalRange(velocity.speedModifier)
    && [velocity.x, velocity.z, velocity.orbitalX, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
    && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.countCurve.minMaxState === 0
    && (!renderer || (renderer.m_RenderMode === 5 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
      && !renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,1,3,4'));
}
function hasWorldHemisphereOrbitRate(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, VelocityModule: velocity, InitialModule: initial, EmissionModule: emission,
    UVModule: uv, CustomDataModule: custom } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 2 && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 360
    && Number.isFinite(shape.radius.value) && shape.radius.value > 0 && shape.radiusThickness > 0 && shape.radiusThickness <= 1
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !initial.size3D && !initial.rotation3D && [initial.startSpeed, initial.startRotation, initial.startSize].every(input =>
      input.minMaxState === 3 && Number.isFinite(input.scalar) && Number.isFinite(input.minScalar))
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => zeroCurve(velocity[axis]) === true)
    && [velocity.orbitalX, velocity.orbitalY].every(input => input?.minMaxState === 3
      && Number.isFinite(input.scalar) && Number.isFinite(input.minScalar))
    && [velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ, velocity.radial].every(zeroCurve)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && Number.isFinite(emission.rateOverTime.scalar) && zeroCurve(emission.rateOverDistance) === true && !emission.m_Bursts.length
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.cycles === 1 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2;
}

function isWorldHemisphereOrbitStretch(renderer: CharacterWorldParticleRenderer): boolean {
  return renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MaxParticleSize === .5 && renderer.m_MinParticleSize === 0 && renderer.m_CameraVelocityScale === 0
    && renderer.m_VelocityScale === f(.05) && renderer.m_LengthScale === 1 && !renderer.m_FreeformStretching
    && renderer.m_RotateWithStretchDirection === true && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldHemisphereBurst(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, EmissionModule: emission,
    UVModule: uv, ClampVelocityModule: limit, CustomDataModule: custom } = source;
  const [burst] = emission.m_Bursts;
  // Sphere and Hemisphere use uniform volume sampling. Their serialized arc controls belong to other shapes.
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 2 && shape.radius.mode === 0
    && [0, 3].includes(shape.arc.mode) && shape.arc.value === 360 && !shape.arc.spread
    && Number.isFinite(shape.radius.value) && shape.radius.value > 0 && shape.radiusThickness > 0 && shape.radiusThickness <= 1
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && velocity.enabled && !velocity.inWorldSpace && axes.every(axis => velocity[axis].minMaxState === 1)
    && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(velocity[axis]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.magnitude.minMaxState === 2 && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1
    && burst.countCurve.minMaxState === 0 && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.uvChannelMask === -1 && uv.cycles === 1 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true
    && uv.frameOverTime.minMaxState === 0 && [0, .5].includes(uv.frameOverTime.scalar)
    && custom.enabled && custom.mode0 === 1 && custom.mode1 === 0 && custom.vectorComponentCount0 === 2;
}

export function isWorldHemisphereBurstBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldHemisphereBurst(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isWorldHemisphereParticleTrail(source: CharacterWorldParticleSource, renderer?: CharacterWorldParticleRenderer): boolean {
  const shape = source.ShapeModule;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && source.playOnAwake === true
    && source.TrailModule?.enabled === true && shape.enabled && shape.type === 2 && shape.radiusThickness === 0
    && shape.radius.value > 0 && Number.isFinite(shape.radius.value) && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.randomPositionAmount
    && axes.every(axis => shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]) && shape.m_Rotation[axis] === 0)
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startRotation) === true
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.RotationModule.enabled && !source.UVModule.enabled
    && !source.CustomDataModule.enabled && source.VelocityModule.enabled && !source.VelocityModule.inWorldSpace
    && (!renderer || (renderer.m_RenderMode === 5 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
      && !renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,1,3,4'));
}
const billboardCorners = [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const;
const stretchedCorners = [[0, 1], [1, 1], [1, -1], [0, -1]] as const;
export function hasWorldCircleParticleRibbon(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, NoiseModule: noise, VelocityModule: velocity, InitialModule: initial,
    UVModule: uv, EmissionModule: emission, RotationModule: rotation } = source;
  return isSingleParticleRibbon(source.TrailModule) && source.moveWithTransform === 1 && source.scalingMode === 0
    && !source.playOnAwake && !source.autoRandomSeed && !source.looping && source.stopAction === 3
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.radius.value > 0 && shape.radiusThickness === 1
    && shape.arc.mode === 1 && shape.arc.value === 360 && shape.arc.spread === 0
    && shape.arc.speed?.minMaxState === 0 && shape.arc.speed.scalar > 0
    && axes.every(axis => shape.m_Scale[axis] === 1 && shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0)
    && !shape.randomPositionAmount && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && velocity.x?.minMaxState === 3 && velocity.y?.minMaxState === 3
    && [velocity.z, velocity.radial, velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ,
      velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(value => zeroCurve(value) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && noise.enabled && noise.quality === 2 && noise.octaves === 1 && !noise.separateAxes && !noise.remapEnabled
    && noise.strength.minMaxState === 0 && noise.frequency > 0 && noise.scrollSpeed.minMaxState === 0
    && Number.isFinite(noise.scrollSpeed.scalar) && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .5
    && zeroCurve(uv.frameOverTime) === true;
}

/** Rotating World Circle bursts consume the source's individual Sprite rectangles. */
function isWorldCircleRadialSpriteSequence(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, VelocityModule: velocity, RotationModule: rotation,
    ClampVelocityModule: limit, UVModule: uv, EmissionModule: emission, CustomDataModule: custom } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && shape.enabled && shape.type === 10 && shape.radius.mode === 0 && shape.arc.value === 360
    && (shape.arc.mode === 0 || shape.arc.mode === 3) && shape.arc.spread === 0
    && !shape.alignToDirection && !shape.randomPositionAmount && !shape.randomDirectionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && initial.startRotation.minMaxState === 3
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 3
    && !source.RotationBySpeedModule?.enabled && !source.ForceModule.enabled && !source.NoiseModule.enabled && !source.ExternalForcesModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && velocity.radial?.minMaxState === 0 && velocity.radial.scalar > 0
    && ([...axes, 'orbitalOffsetX', 'orbitalOffsetY', 'orbitalOffsetZ'] as const).every(axis => zeroCurve(velocity[axis]) === true)
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(curve => zeroCurve(curve) === true || curve?.minMaxState === 2)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0
    && custom.enabled && custom.mode0 === 1 && custom.vectorComponentCount0 === 2 && custom.mode1 === 0
    && uv.enabled && uv.mode === 1 && (uv.timeMode === 0 || (uv.timeMode === 2 && uv.fps !== undefined && Number.isFinite(uv.fps) && uv.fps > 0))
    && uv.tilesX === 2 && uv.tilesY === 2
    && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === -1 && !uv.flipU && !uv.flipV
    && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar > 0 && uv.startFrame.scalar <= 1
    && zeroCurve(uv.frameOverTime) === true && (uv.sprites?.length ?? 0) > 1
    && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
    && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
    && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0)
    && ((renderer.m_RenderMode === 0 && renderer.m_SortMode === 3)
      || (renderer.m_RenderMode === 1 && renderer.m_SortMode === 1 && renderer.m_VelocityScale === .5
        && renderer.m_LengthScale === 1 && renderer.m_CameraVelocityScale === 0
        && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection === true));
}

const uvStartFrameSalt = 0x56b3dbb0;
const uvFrameOverTimeSalt = 0x13740583;
const sizeOverLifetimeSalt = 0x8d2c8431;
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const byte = (v: number) => Math.trunc(f(f(Math.max(0, Math.min(1, v)) * 255) + .5));
const salted = (seed: number, salt: number) => new Random((seed + salt) >>> 0);
const hierarchyScale = (matrix: ArrayLike<number>) => [
  Math.hypot(matrix[0], matrix[1], matrix[2]),
  Math.hypot(matrix[4], matrix[5], matrix[6]),
  Math.hypot(matrix[8], matrix[9], matrix[10]),
] as const;

function hasLocalExternalCircleRate(source: CharacterWorldParticleSource): boolean {
  const uv = source.UVModule, rotation = source.RotationModule;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.looping
    && !source.playOnAwake && !source.autoRandomSeed && source.ShapeModule.enabled && source.ShapeModule.type === 10
    && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && !source.NoiseModule.enabled && !source.VelocityModule.enabled && !source.RotationBySpeedModule?.enabled
    && source.ForceModule.enabled && !source.ForceModule.inWorldSpace && !source.ForceModule.randomizePerFrame
    && source.EmissionModule.rateOverTime.minMaxState === 0 && source.EmissionModule.rateOverTime.scalar === 0
    && source.EmissionModule.rateOverDistance.minMaxState === 0 && source.EmissionModule.rateOverDistance.scalar === 0
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2
    && uv.enabled && uv.mode === 1 && uv.timeMode === 0 && (uv.sprites?.length ?? 0) > 1
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 3;
}

export function isWorldCircleFixedLengthPlanarStretch(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.ShapeModule.type === 10 && !source.looping
    && source.InitialModule.size3D && !source.InitialModule.rotation3D && zeroCurve(source.InitialModule.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.VelocityModule.enabled
    && source.ClampVelocityModule.enabled && !source.ClampVelocityModule.separateAxis
    && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
    && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2 && renderer.m_VelocityScale === 0;
}

function hasWorldBoxFixedStartSize(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, ShapeModule: shape, ClampVelocityModule: clamp } = source;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && shape.enabled && shape.type === 5
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(size =>
      size?.minMaxState === 0 && Number.isFinite(size.scalar) && size.scalar >= 0)
    && !source.VelocityModule.enabled && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled
    && clamp.enabled && !clamp.separateAxis;
}

export function isLocalConeWorldBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, RotationModule: rotation, UVModule: uv } = source;
  const finiteRange = (value: ParticleCurve) => value.minMaxState === 3 && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  return source.moveWithTransform === 0 && source.scalingMode === 1 && !source.looping && !source.prewarm && !source.playOnAwake
    && shape.enabled && shape.type === 4 && axes.every(axis => shape.m_Scale[axis] === 1 && Number.isFinite(shape.m_Rotation[axis]))
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && !initial.size3D && !initial.rotation3D && finiteRange(initial.startRotation)
    && rotation.enabled && !rotation.separateAxes && finiteRange(rotation.curve) && !source.RotationBySpeedModule?.enabled
    && !source.NoiseModule.enabled && !source.ForceModule.enabled && !source.VelocityModule.enabled
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && uv.tilesX === 3 && uv.tilesY === 3 && zeroCurve(uv.startFrame) === true && finiteRange(uv.frameOverTime)
    && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
    && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalLoopingRectangleAxisSize(source: CharacterWorldParticleSource): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, SizeModule: size, UVModule: uv } = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 18 && !shape.alignToDirection && !shape.randomDirectionAmount
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 0
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && [initial.startSize, initial.startSizeY, initial.startSizeZ].every(axis => axis && axis.minMaxState === 3
      && [axis.scalar, axis.minScalar].every(value => Number.isFinite(value) && value >= 0))
    && size.enabled && !size.separateAxes && size.curve.minMaxState === 1
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.probability === 1 && burst.cycleCount === 0
    && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1 && burst.repeatInterval > 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.frameOverTime.minMaxState === 0
    && uv.tilesX === 1 && uv.tilesY === 2 && uv.cycles === 1 && !uv.flipU && !uv.flipV
    && zeroCurve(uv.frameOverTime) === true && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .5;
}

/** View-aligned looping Rectangle particles carried by the original phase Animator. */
export function isLocalRectangleLoopBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { ShapeModule: shape, InitialModule: initial, EmissionModule: emission, ClampVelocityModule: limit, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.looping && !source.playOnAwake && !source.prewarm
    && shape.enabled && shape.type === 18 && !initial.size3D && !initial.rotation3D
    && emission.enabled && emission.rateOverTime.minMaxState === 0 && emission.rateOverTime.scalar > 0
    && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.every(burst => burst.time === 0 && burst.cycleCount === 1
      && burst.probability === 1 && burst.countCurve.minMaxState === 3)
    && limit.enabled && !limit.inWorldSpace && !limit.separateAxis && limit.multiplyDragByParticleSize === true
    && limit.multiplyDragByParticleVelocity === true && limit.drag.minMaxState === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 3 && uv.timeMode === 0
    && uv.animationType === 0 && uv.cycles === 1 && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === 0
    && uv.startFrame.minMaxState === 3 && !uv.flipU && !uv.flipV
    && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_SortMode === 3
    && !renderer.m_ApplyActiveColorSpace && !renderer.m_AllowRoll && renderer.m_MaxParticleSize === 10
    && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && Math.abs(renderer.m_Pivot.y) <= .5
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasLocalControlledRectangleAxisSize(source: CharacterWorldParticleSource): boolean {
  const {ShapeModule: shape, InitialModule: initial, EmissionModule: emission, VelocityModule: velocity,
    ClampVelocityModule: limit, UVModule: uv, RotationModule: rotation} = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && !source.looping && !source.playOnAwake
    && !source.prewarm && source.lengthInSec === 1 && shape.enabled && shape.type === 18
    && axes.every(axis => shape.m_Rotation[axis] === 0) && !shape.alignToDirection && !shape.randomDirectionAmount
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && zeroCurve(initial.startSpeed) === true && !rotation.enabled && !source.RotationBySpeedModule?.enabled
    && velocity.enabled && !velocity.inWorldSpace && zeroCurve(velocity.x) === true && zeroCurve(velocity.z) === true
    && velocity.y.minMaxState === 3 && velocity.y.minScalar === 100 && velocity.y.scalar === 200
    && limit.enabled && !limit.inWorldSpace && !limit.separateAxis && limit.dampen === 1
    && limit.magnitude.minMaxState === 1 && zeroCurve(limit.drag) === true
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 3 && burst.repeatInterval === f(.06)
    && burst.probability === 1 && burst.countCurve.minMaxState === 3 && burst.countCurve.minScalar === 5 && burst.countCurve.scalar === 7
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.timeMode === 0
    && uv.animationType === 0 && uv.cycles === 1 && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true;
}

export function isLocalControlledRectangleAxisSize(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalControlledRectangleAxisSize(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
    && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

function hasWorldPlanarRectangleOrbitLimit(source: CharacterWorldParticleSource): boolean {
  const {ShapeModule: shape, InitialModule: initial, EmissionModule: emission, VelocityModule: velocity,
    ClampVelocityModule: limit, UVModule: uv} = source;
  const [burst] = emission.m_Bursts;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && !source.looping && !source.prewarm && !source.playOnAwake
    && source.lengthInSec === f(.3) && shape.enabled && shape.type === 18 && shape.m_Scale.z === 1
    && axes.every(axis => shape.m_Rotation[axis] === 0 && shape.m_Position[axis] === 0 && shape.m_Scale[axis] > 0 && Number.isFinite(shape.m_Scale[axis]))
    && !shape.alignToDirection && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true
    && zeroCurve(initial.startSpeed) === true && zeroCurve(initial.gravityModifier) === true
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && velocity.enabled && !velocity.inWorldSpace && [velocity.x, velocity.y].every(axis => axis.minMaxState === 3)
    && velocity.orbitalY?.minMaxState === 0 && velocity.orbitalY.scalar === 3
    && (['z', 'orbitalX', 'orbitalZ', 'orbitalOffsetX', 'orbitalOffsetY', 'orbitalOffsetZ', 'radial'] as const)
      .every(key => zeroCurve(velocity[key]) === true)
    && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1
    && limit.enabled && limit.separateAxis && !limit.inWorldSpace && limit.dampen === 1 && zeroCurve(limit.drag) === true
    && axes.every(axis => limit[axis]?.minMaxState === 1 && limit[axis]?.scalar === 1)
    && emission.enabled && zeroCurve(emission.rateOverTime) === true && zeroCurve(emission.rateOverDistance) === true
    && emission.m_Bursts.length === 1 && burst.time === 0 && burst.cycleCount === 0 && burst.repeatInterval === f(.01)
    && burst.probability === 1 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 5
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.timeMode === 0
    && uv.animationType === 0 && uv.cycles === 1 && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .25
    && zeroCurve(uv.frameOverTime) === true;
}

function isWorldPlanarRectangleOrbitBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasWorldPlanarRectangleOrbitLimit(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
    && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
    && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isLocalRectangleAxisSizeBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  return hasLocalLoopingRectangleAxisSize(source) && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
    && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
    && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
}

export function isLocalWorldGridBillboard(source: CharacterWorldParticleSource, renderer: CharacterWorldParticleRenderer): boolean {
  const { InitialModule: initial, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.ShapeModule.enabled === true && source.ShapeModule.type === 10
    && !initial.size3D && !initial.rotation3D && zeroCurve(initial.startRotation) === true && !source.RotationModule.enabled
    && !source.RotationBySpeedModule?.enabled && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
    && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.frameOverTime.minMaxState === 0;
}

function hasLocalLoopingHighNoiseView(source: CharacterWorldParticleSource): boolean {
  const { NoiseModule: noise, ClampVelocityModule: limit, RotationModule: rotation, UVModule: uv } = source;
  return source.moveWithTransform === 0 && source.scalingMode === 0 && source.playOnAwake === true && source.looping
    && source.ShapeModule.enabled && source.ShapeModule.type === 10 && !source.InitialModule.size3D && !source.InitialModule.rotation3D
    && noise.enabled && noise.quality === 2 && noise.octaves === 1 && noise.separateAxes && !noise.remapEnabled
    && noise.scrollSpeed.minMaxState === 0 && Number.isFinite(noise.scrollSpeed.scalar)
    && !!noise.strengthY && !!noise.strengthZ && zeroCurve(noise.strengthY) === true && zeroCurve(noise.strengthZ) === true
    && zeroCurve(noise.rotationAmount) === true && zeroCurve(noise.sizeAmount) === true
    && limit.enabled && !limit.separateAxis && !limit.inWorldSpace && limit.dampen === 1 && zeroCurve(limit.drag) === true
    && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 2 && !source.RotationBySpeedModule?.enabled
    && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 3 && uv.startFrame.minMaxState === 3 && zeroCurve(uv.frameOverTime) === true;
}

/** Source particles in World or Local simulation space. */
export class CharacterSpineWorldParticles {
  private readonly initial: Random[];
  private readonly shape: Random[];
  private readonly forceRandom?: readonly Random[];
  private particles: CharacterWorldParticle[] = [];
  private playbackTime = 0;
  private remainingStartDelay = 0;
  private emissionStopped = false;
  private emissionRemainder = 0;
  private distanceRemainder = 0;
  private distanceEmitter?: readonly number[];
  private pendingFrameTime = 0;
  private readonly nextCycles: number[];
  private readonly local: boolean;
  private readonly externalLocalRate: boolean;
  private readonly localRangeSizeStretch: boolean;
  private readonly externalLocalCircleRangeStretch: boolean;
  private readonly distanceEmission: boolean;
  private readonly curveDistanceRate: boolean;
  private readonly randomTimeRate: boolean;
  private readonly randomCircleDirection: boolean;
  private readonly circleShapeMix: boolean;
  private readonly radialCircleSpriteBurst: boolean;
  private readonly randomCircleBurstSpread: boolean;
  private readonly randomEdgeAtlas: boolean;
  private readonly randomShapeModifiers: boolean;
  private readonly edgeRadiusSpeed: number;
  private readonly worldEdgeBurstSpread: boolean;
  private readonly circlePositionJitter: boolean;
  private readonly localConeVolumeJitter: boolean;
  private readonly tumblingViewAtlas: boolean;
  private readonly worldEdgeRadialVelocity: boolean;
  private readonly worldDebrisStretchBurst: boolean;
  private readonly worldDebrisForceBurst: boolean;
  private readonly coneRandomDirection: boolean;
  private readonly edgePositionJitter: boolean;
  private readonly localEdgeAxisStretch: boolean;
  private readonly repeatBursts: boolean;
  private readonly loopingPlanarEdge: boolean;
  private readonly separateStartSize: boolean;
  private readonly coneArcSpeed: number;
  private readonly localCircleArcStream: boolean;
  private readonly worldCircleArcSweep: boolean;
  private readonly localCirclePaperMeshAtlas: boolean;
  private readonly localCircleSpeedAtlas: boolean;
  private readonly localLoopingCone: boolean;
  private readonly localOriginDissolve: boolean;
  private readonly worldCircleMeshAtlas: boolean;
  private coneArcTurns = 0;
  private readonly shapeOnlyScaling: boolean;
  private readonly distanceShapeScaling: boolean;
  private readonly worldShapeOnlyRectangle: boolean;
  private readonly worldMaskedRateMesh: boolean;
  private readonly worldShapeOnlyVelocityMesh: boolean;
  private readonly worldShapeOnlyMediumCircle: boolean;
  private readonly externalLoopingCircleMesh: boolean;
  private readonly externalLoopingBoxBillboard: boolean;
  private readonly worldShapeOnlyStretch: boolean;
  private readonly worldShapeOnlyEdge: boolean;
  private readonly localCircleSpriteMesh: boolean;
  private readonly localCircleMeshSpeedModifier: boolean;
  private readonly localBoxSpriteMesh: boolean;
  private readonly localSphereStreamMesh: boolean;
  private readonly worldEdgeMeshRotation: boolean;
  private readonly worldEdgeBirthParent: boolean;
  private readonly worldEdgeLocalStream: boolean;
  private readonly worldCircleLocalStreamXYZ: boolean;
  private readonly worldOriginDistanceStream: boolean;
  private readonly worldRotatedSphereDistanceAtlas: boolean;
  private readonly worldCircleMeshRotation: boolean;
  private readonly localCircleMeshRotation: boolean;
  private readonly worldCustomDataBillboard: boolean;
  private readonly worldGridCustomStream: boolean;
  private readonly forceEnabled: boolean;
  private readonly worldFacingRotation: boolean;
  private readonly worldAxisRotation: boolean;
  private readonly worldTwoCurveAxes: boolean;
  private readonly worldOrbitY: boolean;
  private readonly worldOrbitX: boolean;
  private readonly worldOrbitZ: boolean;
  private readonly worldConeVolumeOrbit: boolean;
  private readonly worldRectangleBirthOrbit: boolean;
  private readonly worldPlanarRectangleOrbit: boolean;
  private readonly worldCircleLocalOrbit: boolean;
  private readonly worldEdgeOffsetOrbit: boolean;
  private readonly worldConeOffsetOrbit: boolean;
  private readonly worldConePositionJitter: boolean;
  private readonly worldFlatCircleTrail: boolean;
  private readonly worldParticleRibbon: boolean;
  private readonly worldEdgeRangeTrail: boolean;
  private readonly worldHemisphereOrbitRate: boolean;
  private readonly worldFlatConeMesh: boolean;
  private readonly worldConeXYZMesh: boolean;
  private readonly localOrbitAxis: 0 | 1 | 2;
  private readonly localOrbitXYZ: boolean;
  private readonly localWorldCircleOrbit: boolean;
  private readonly localWorldAtlasMesh: boolean;
  private readonly localWorldBurstAtlas: boolean;
  private readonly localInwardCircleContact: boolean;
  private localWorldVelocityFrame?: { toWorld: ArrayLike<number>; toLocal: number[] };
  private readonly emissionRandom: Random;
  private readonly noiseOffset?: Vector;
  private readonly highOctaveNoise: boolean;
  private readonly highNoiseAppearance: boolean;
  private readonly mediumSharedRectangle: boolean;
  private readonly mediumSharedCircleSize: boolean;
  private readonly cylinderForce?: CharacterSpineCylinderForceField;
  private readonly meshEdgeEmitter?: CharacterSpineMeshEdgeEmitter;
  private meshSampleTime = 0;
  private readonly worldStaticMeshStream: boolean;
  private readonly worldViewMeshXYZ: boolean;
  private readonly worldTumblingNoiseMesh: boolean;
  private readonly worldDisplacedCircleMesh: boolean;
  private readonly worldDissolvingIceMesh: boolean;
  private readonly worldDissolvingIceBurst: boolean;
  private readonly worldHalfCircleRadialSmoke: boolean;
  private readonly worldCircleAxisSpeedViewBurst: boolean;
  private readonly worldViewMeshDrift: boolean;
  private readonly circleAxisSizeDrag: boolean;
  private readonly localViewEdgeMesh: boolean;
  private readonly worldViewPaperMesh: boolean;
  private readonly worldPrewarmedDissolve: boolean;
  private readonly prewarmedCircleDistance: boolean;
  private prewarmed = false;
  private readonly disabledLocalMeshCustomData: boolean;
  private readonly localMeshAtlas: boolean;
  private noiseScroll = 0;
  private collisionScale = 1;
  private readonly particleTrail?: CharacterSpineParticleTrail;
  private trailTime = 0;
  private worldTrailEmitter?: ArrayLike<number>;
  private worldTrailUnitScale?: number;
  private frameGravity: Vector;
  constructor(readonly source: CharacterWorldParticleSource, readonly seed: number, private readonly gravity: Vector,
    private readonly worldMode?: CharacterWorldParticleMode,
    private readonly shapeMask?: CharacterWorldParticleShapeMask,
    private readonly explicitWorldBursts = false,
    private readonly localKillCircleRadius?: number,
    shapeMesh?: CharacterParticleShapeMesh, forceField?: CharacterCylinderForceBinding,
    private readonly staticPhysics?: CharacterSpineStaticParticlePhysics,
    private readonly manualWorldBirth = false,
    private readonly sphereDrag?: CharacterSpineSphereDragField,
    emptyCollisionLayer = false, private readonly worldCollision?: CharacterSpineWorldParticleCollision) {
    const s = source;
    const externalEmission = worldMode === 'external';
    const externalLocal = worldMode === 'external-local';
    this.externalLocalRate = externalLocal && hasLocalExternalCircleRate(s);
    const spineEvent = worldMode === 'spine-event';
    this.tumblingViewAtlas = spineEvent && hasTumblingViewAtlas(s);
    this.worldShapeOnlyMediumCircle = spineEvent && isWorldShapeOnlyMediumCircleBillboard(s);
    this.externalLoopingBoxBillboard = spineEvent && explicitWorldBursts && hasWorldExternalLoopingBoxBillboard(s);
    this.localWorldCircleOrbit = spineEvent && hasLocalCircleWorldVelocityMesh(s);
    this.localWorldAtlasMesh = spineEvent && hasLocalCircleWorldAtlasMesh(s);
    this.localWorldBurstAtlas = spineEvent && (hasLocalCircleWorldBurstAtlas(s) || hasLocalBoxWorldBurstAtlas(s));
    const sphereDistance = spineEvent && explicitWorldBursts && hasWorldShapeOnlySphereDistance(s);
    if (manualWorldBirth && (!spineEvent || !worldBirthEmission(s)))
      throw new Error('Unsupported original World Birth target');
    this.localRangeSizeStretch = spineEvent && hasLocalRangeSizeStretch(s);
    this.externalLocalCircleRangeStretch = externalLocal && hasExternalLocalCircleRangeStretch(s);
    if (forceField) {
      if (!spineEvent || !hasCylinderForceConeVolume(s)) throw new Error('Unsupported particle force-field source');
      this.cylinderForce=new CharacterSpineCylinderForceField(forceField,s.ExternalForcesModule!.multiplierCurve.scalar);
    }
    if (sphereDrag && (!spineEvent || s.moveWithTransform !== 1 || s.scalingMode !== 0 || s.looping
      || !s.ShapeModule.enabled || s.ShapeModule.type !== 10 || s.InitialModule.size3D || s.InitialModule.rotation3D
      || s.VelocityModule.enabled || (sphereDrag.source.parameters.m_Shape !== 3 && s.ForceModule.enabled)
      || s.NoiseModule.enabled || s.CollisionModule?.enabled
      || !s.ExternalForcesModule?.enabled || s.ExternalForcesModule.influenceFilter !== 1
      || s.ExternalForcesModule.influenceList.length !== 1 || s.ExternalForcesModule.multiplierCurve.minMaxState !== 0))
      throw new Error('Unsupported original Sphere drag source');
    this.worldViewMeshDrift = spineEvent && (hasWorldViewMeshDrift(s) || hasWorldViewMeshDrift(s, true) || hasWorldViewEdgeRangeSource(s) || isWorldForceSpriteViewMesh(s));
    this.worldDissolvingIceBurst = spineEvent && hasWorldDissolvingIceBurst(s);
    this.worldHalfCircleRadialSmoke = spineEvent && hasWorldHalfCircleRadialSmoke(s);
    this.worldCircleAxisSpeedViewBurst = spineEvent && hasWorldCircleAxisSpeedViewBurst(s);
    this.worldDissolvingIceMesh = this.worldDissolvingIceBurst || spineEvent && hasWorldDissolvingIceMesh(s);
    this.worldDisplacedCircleMesh = spineEvent && hasWorldDisplacedCircleMesh(s);
    this.worldTumblingNoiseMesh = spineEvent && hasWorldTumblingNoiseMesh(s);
    this.worldViewMeshXYZ = this.worldViewMeshDrift || this.worldDissolvingIceMesh || this.worldDisplacedCircleMesh || this.worldTumblingNoiseMesh
      || (spineEvent && (hasWorldViewMeshSource(s) || hasWorldViewCircleMesh(s)));
    this.localViewEdgeMesh = spineEvent && hasLocalViewEdgeMesh(s);
    this.worldViewPaperMesh = spineEvent && hasWorldViewPaperMesh(s);
    const worldAlignedBurst = worldMode === 'world-aligned-burst';
    const viewBillboard = worldMode === 'view-billboard';
    const { minMaxState: rateMode, scalar: emissionRate } = s.EmissionModule.rateOverTime;
    this.local = s.moveWithTransform === 0;
    this.localCircleArcStream = spineEvent && hasLocalCircleArcStream(s);
    this.worldParticleRibbon = spineEvent && explicitWorldBursts && hasWorldCircleParticleRibbon(s);
    this.worldCircleArcSweep = this.worldParticleRibbon || (spineEvent && hasWorldPlanarSharedMediumNoise(s) && s.ShapeModule.arc.mode === 2);
    const meshSpawn = s.ShapeModule.m_MeshSpawn;
    const meshEdge = spineEvent && !this.local && s.scalingMode === 0 && !s.looping && s.ShapeModule.enabled
      && s.ShapeModule.type === 6 && s.ShapeModule.placementMode === 1 && meshSpawn?.mode === 1 && meshSpawn.spread === 0
      && meshSpawn.speed.minMaxState === 0 && meshSpawn.speed.scalar > 0 && Number.isFinite(meshSpawn.speed.scalar)
      && s.ShapeModule.m_MeshNormalOffset === 0 && s.ShapeModule.m_UseMeshMaterialIndex === false
      && s.ShapeModule.m_UseMeshColors === true && !s.ShapeModule.randomDirectionAmount
      && !s.ShapeModule.sphericalDirectionAmount && !s.ShapeModule.randomPositionAmount && !s.ShapeModule.alignToDirection
      && axes.every(axis => s.ShapeModule.m_Position[axis] === 0)
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D;
    const localMeshEdge = spineEvent && hasLocalMeshEdgePingPong(s);
    if ((meshEdge || localMeshEdge) && shapeMesh) this.meshEdgeEmitter = new CharacterSpineMeshEdgeEmitter(shapeMesh,
      s.ShapeModule.m_Scale, s.ShapeModule.m_Rotation, meshSpawn!.speed.scalar, localMeshEdge);
    else if (shapeMesh) throw new Error('Shape Mesh metadata has no supported original emitter');
    const hemisphereTrail = spineEvent && isWorldHemisphereParticleTrail(s);
    const hemisphereBurst = spineEvent && hasWorldHemisphereBurst(s);
    const hemisphereBurstTrail = hemisphereBurst && s.TrailModule?.enabled === true;
    this.worldHemisphereOrbitRate = spineEvent && hasWorldHemisphereOrbitRate(s);
    const localWorldTrail = spineEvent && isLocalWorldTrailStretch(s);
    const localCircleTrail = spineEvent && isLocalCircleTrailBillboard(s);
    const localCircleNoiseTrail = spineEvent && isLocalCircleNoiseTrail(s);
    const localCircleRotationBurst = spineEvent && isLocalCircleRotationBurst(s);
    this.worldFlatCircleTrail = spineEvent && isWorldFlatCircleParticleTrail(s);
    this.worldEdgeRangeTrail = spineEvent && isWorldEdgeRangeParticleTrail(s);
    const boxDragTrail = spineEvent && sphereDrag?.source.parameters.m_Shape === 3 && isSizeScaledTwoColorTrail(s.TrailModule);
    if (hemisphereTrail || hemisphereBurstTrail || localCircleTrail || localCircleNoiseTrail || this.worldFlatCircleTrail || this.worldEdgeRangeTrail || localWorldTrail || boxDragTrail)
      this.particleTrail = new CharacterSpineParticleTrail(s.TrailModule!, localCircleTrail, localWorldTrail, this.worldEdgeRangeTrail);
    const localSpriteShape = spineEvent && hasLocalSpriteMesh(s);
    this.localCircleSpriteMesh = localSpriteShape && s.ShapeModule.type === 10;
    this.localBoxSpriteMesh = localSpriteShape && s.ShapeModule.type === 5
      && zeroCurve(s.UVModule.frameOverTime) === true && zeroCurve(s.InitialModule.startRotation) === true
      && !s.VelocityModule.enabled && !s.RotationModule.enabled;
    this.worldStaticMeshStream = !!(spineEvent && !this.local && s.scalingMode === 0 && !s.ShapeModule.enabled
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D && zeroCurve(s.InitialModule.startSpeed)
      && zeroCurve(s.InitialModule.startRotation) && zeroCurve(s.InitialModule.gravityModifier)
      && !s.VelocityModule.enabled && !s.ForceModule.enabled && !s.NoiseModule.enabled
      && !s.RotationModule.enabled && !s.RotationBySpeedModule?.enabled && !s.UVModule.enabled
      && s.CustomDataModule.mode0 === 1 && s.CustomDataModule.mode1 === 1
      && s.CustomDataModule.vectorComponentCount0 === 4
      && (s.CustomDataModule.vectorComponentCount1 === 1
        || (s.CustomDataModule.vectorComponentCount1 === 3 && [s.CustomDataModule.vector1_1, s.CustomDataModule.vector1_2]
          .every(value => value && [0, 1].includes(value.minMaxState))))
      && [s.CustomDataModule.vector0_2, s.CustomDataModule.vector0_3, s.CustomDataModule.vector1_0]
        .every(value => value && [0, 1].includes(value.minMaxState)));
    const rectangleRolledBurst = spineEvent && hasWorldRectangleRolledBurst(s);
    const circleLeafRawStream = spineEvent && !s.UVModule.enabled && hasWorldCircleAxisLeafBurst(s);
    const rectangleRawStream = rectangleRolledBurst && !s.UVModule.enabled;
    const rawStream = this.local && !s.UVModule.enabled && s.CustomDataModule.vectorComponentCount0 === 4
      && s.CustomDataModule.vector0_2?.minMaxState === 1;
    const compactRampCustom2 = spineEvent && hasWorldRampCustom2(s);
    const grayscaleRectangleStream = spineEvent && hasWorldGrayscaleRectangleStream(s);
    const fullRampBillboard = spineEvent && s.scalingMode === 0 && (!s.looping || hasWorldRampCustom1(s))
      && (s.ShapeModule.type === 10 || grayscaleRectangleStream)
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D && !s.RotationModule.enabled
      && s.UVModule.enabled && s.UVModule.mode === 0 && s.UVModule.uvChannelMask === 1
      && s.UVModule.tilesX === 4 && s.UVModule.tilesY === 4
      && s.CustomDataModule.mode0 === 1 && s.CustomDataModule.mode1 === 0
      && s.CustomDataModule.vectorComponentCount0 === 4
      && [s.CustomDataModule.vector0_2, s.CustomDataModule.vector0_3]
        .every(value => value && [0, 1, 2, 3].includes(value.minMaxState));
    const localSpriteMesh = spineEvent && this.local && s.scalingMode === 0 && !s.ShapeModule.enabled
      && zeroCurve(s.InitialModule.startSpeed) && s.CustomDataModule.vectorComponentCount0 === 1
      && s.UVModule.enabled && s.UVModule.mode === 1 && s.UVModule.sprites?.length === 1
      && zeroCurve(s.UVModule.frameOverTime) && zeroCurve(s.UVModule.startFrame);
    const localRampSpriteMesh = spineEvent && this.local && s.scalingMode === 0
      && s.CustomDataModule.vectorComponentCount0 === 4
      && s.CustomDataModule.mode1 === 1 && s.CustomDataModule.vectorComponentCount1 === 1
      && [s.CustomDataModule.vector0_2, s.CustomDataModule.vector0_3, s.CustomDataModule.vector1_0]
        .every(value => value?.minMaxState === 0 && Number.isFinite(value.scalar))
      && s.UVModule.enabled && s.UVModule.mode === 1 && s.UVModule.sprites?.length === 1
      && zeroCurve(s.UVModule.frameOverTime) && zeroCurve(s.UVModule.startFrame);
    this.localSphereStreamMesh = !!(spineEvent && this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && s.ShapeModule.type === 0 && s.ShapeModule.radius.value > 0
      && Number.isFinite(s.ShapeModule.radius.value) && s.ShapeModule.randomDirectionAmount === 0
      && s.ShapeModule.sphericalDirectionAmount === 0 && s.ShapeModule.randomPositionAmount === 0
      && axes.every(axis => s.ShapeModule.m_Scale[axis] > 0 && Number.isFinite(s.ShapeModule.m_Scale[axis])
        && s.ShapeModule.m_Rotation[axis] === 0)
      && zeroCurve(s.InitialModule.startSpeed) && s.InitialModule.size3D && s.InitialModule.rotation3D
      && [s.InitialModule.startSize, s.InitialModule.startSizeY, s.InitialModule.startSizeZ]
        .every(value => value?.minMaxState === 0 && value.scalar > 0 && Number.isFinite(value.scalar))
      && s.VelocityModule.enabled && !s.VelocityModule.inWorldSpace
      && !s.NoiseModule.enabled && !s.RotationModule.enabled && !s.UVModule.enabled
      && s.CustomDataModule.mode0 === 1 && s.CustomDataModule.vectorComponentCount0 === 3 && s.CustomDataModule.mode1 === 0);
    const localAtlas = s.UVModule;
    this.localMeshAtlas = spineEvent && this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && s.ShapeModule.type === 10 && s.ShapeModule.arc.mode === 0
      && !s.ShapeModule.randomDirectionAmount && !s.ShapeModule.randomPositionAmount
      && s.InitialModule.size3D && s.InitialModule.rotation3D && zeroCurve(s.InitialModule.startSpeed) === true
      && s.CustomDataModule.enabled && s.CustomDataModule.mode0 === 1 && s.CustomDataModule.vectorComponentCount0 === 4
      && s.CustomDataModule.mode1 === 1 && s.CustomDataModule.vectorComponentCount1 === 4
      && localAtlas.enabled && localAtlas.mode === 0 && localAtlas.tilesX === 1 && localAtlas.tilesY === 4
      && localAtlas.timeMode === 0 && localAtlas.animationType === 0 && localAtlas.cycles === 1 && localAtlas.uvChannelMask === 1
      && !localAtlas.flipU && !localAtlas.flipV && localAtlas.startFrame.minMaxState === 3
      && zeroCurve(localAtlas.frameOverTime) === true;
    this.localCircleSpeedAtlas = spineEvent && hasLocalCircleSpeedAtlas(s);
    this.localLoopingCone = spineEvent && hasLocalLoopingConeParticles(s);
    this.localOriginDissolve = spineEvent && hasLocalOriginDissolveMesh(s);
    this.localCirclePaperMeshAtlas = spineEvent && (hasLocalCirclePaperMeshAtlas(s)
      || this.localLoopingCone && !s.CustomDataModule.enabled && s.CustomDataModule.vectorComponentCount0 === 4
        && s.UVModule.startFrame.minMaxState === 3);
    const localMeshStream = hasLocalConeXYZCurveMesh(s) || this.localCircleArcStream || this.localMeshAtlas || this.localCirclePaperMeshAtlas || (spineEvent && this.local && s.scalingMode === 0 && (!s.ShapeModule.enabled || this.localSphereStreamMesh)
      && !s.UVModule.enabled && zeroCurve(s.InitialModule.startSpeed));
    const localFullMeshStream = localMeshStream && [3, 4].includes(s.CustomDataModule.vectorComponentCount0)
      && [0, 1, 2, 3].includes(s.CustomDataModule.vector0_2?.minMaxState ?? -1)
      && (s.CustomDataModule.vectorComponentCount0 < 4 || [0, 1, 2, 3].includes(s.CustomDataModule.vector0_3?.minMaxState ?? -1))
      && (s.CustomDataModule.mode1 === 0 || (s.CustomDataModule.mode1 === 1
        && (s.CustomDataModule.vectorComponentCount1 ?? 0) >= 1
        && ([0, 1].includes(s.CustomDataModule.vector1_0?.minMaxState ?? -1) || (this.localMeshAtlas && s.CustomDataModule.vector1_0?.minMaxState === 3))));
    this.worldCircleMeshAtlas = spineEvent && hasWorldCircleMeshAtlas(s);
    this.disabledLocalMeshCustomData = this.worldCircleMeshAtlas || localFullMeshStream === true && !s.CustomDataModule.enabled
      && s.CustomDataModule.mode0 === 1 && (s.CustomDataModule.vectorComponentCount0 === 3 || this.localCirclePaperMeshAtlas)
      && s.CustomDataModule.mode1 === 0;
    this.randomTimeRate = spineEvent && !this.local && s.scalingMode === 0 && s.ShapeModule.type === 10
      && rateMode === 3 && Number.isFinite(s.EmissionModule.rateOverTime.minScalar)
      && s.EmissionModule.rateOverTime.minScalar >= 0 && Number.isFinite(emissionRate) && emissionRate >= 0
      && s.EmissionModule.rateOverDistance.minMaxState === 0 && s.EmissionModule.rateOverDistance.scalar > 0
      && s.ForceModule.enabled && s.ForceModule.randomizePerFrame === false && !s.EmissionModule.m_Bursts.length;
    const loopingSizeNoise = spineEvent && hasLoopingWorldCircleSizeNoise(s);
    this.worldPrewarmedDissolve = spineEvent && hasWorldPrewarmedDissolveCircle(s);
    this.prewarmedCircleDistance = spineEvent && hasWorldPrewarmedCircleDistance(s);
    const loopingSpineCircle = spineEvent && s.ShapeModule.type === 10 && (rateMode === 0 || this.randomTimeRate || loopingSizeNoise);
    const loopingShapeOnlyCone = spineEvent && hasWorldShapeOnlyConeVelocityMesh(s);
    this.loopingPlanarEdge = spineEvent && hasWorldPlanarEdgeBurstLoop(s);
    this.repeatBursts = (this.local || loopingSpineCircle || loopingShapeOnlyCone || this.loopingPlanarEdge) && s.looping && s.EmissionModule.m_Bursts.some(
      b => b.countCurve.minMaxState !== 0 || b.countCurve.scalar !== 0);
    const coneDistanceNoise = spineEvent && hasWorldConeDistanceNoise(s);
    this.worldOriginDistanceStream = spineEvent && hasWorldOriginDistanceStream(s);
    const coneDistance = s.scalingMode === 0 && !s.looping && s.ShapeModule.enabled && s.ShapeModule.type === 4
      && s.ShapeModule.arc.mode === 0 && s.ShapeModule.arc.value === 360 && !s.ShapeModule.randomDirectionAmount
      && !s.ShapeModule.randomPositionAmount && !s.ShapeModule.sphericalDirectionAmount && !s.ShapeModule.alignToDirection
      && axes.every(axis => s.ShapeModule.m_Scale[axis] === 1 && s.ShapeModule.m_Rotation[axis] === 0)
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D && !s.VelocityModule.enabled
      && !s.ForceModule.enabled && !s.NoiseModule.enabled && !s.RotationModule.enabled
      && zeroCurve(s.EmissionModule.rateOverTime) && s.EmissionModule.rateOverDistance.minMaxState === 0
      && s.EmissionModule.m_Bursts.length === 0;
    this.worldRotatedSphereDistanceAtlas = spineEvent && hasWorldRotatedSphereDistanceAtlas(s);
    const originDistanceAxisSprite = spineEvent && hasWorldOriginDistanceAxisSprite(s);
    const spineDistance = spineEvent && !this.local && (s.ShapeModule.type === 10 || coneDistanceNoise || coneDistance || this.worldOriginDistanceStream
      || originDistanceAxisSprite
      || this.worldRotatedSphereDistanceAtlas
      || hasWorldEdgeDistanceAtlas(s)) && s.EmissionModule.rateOverDistance.scalar > 0;
    const localDistanceBursts = this.local && spineEvent && s.scalingMode === 0
      && !s.looping && !s.startDelay?.scalar && rateMode === 0 && emissionRate === 0 && s.EmissionModule.rateOverDistance.minMaxState === 0
      && s.EmissionModule.rateOverDistance.scalar > 0 && s.EmissionModule.m_Bursts.length > 0
      && (([4, 10].includes(s.ShapeModule.type) && s.EmissionModule.m_Bursts.every(burst => isUnboundedRangeBurst(s, burst)))
        || (s.ShapeModule.type === 18 && hasLocalViewAtlasSource(s)
          && s.EmissionModule.m_Bursts.every(burst => burst.countCurve.minMaxState === 0
            && (burst.cycleCount === 1 || (burst.cycleCount === 0 && Number.isFinite(burst.repeatInterval) && burst.repeatInterval > 0)))));
    const distanceEmission = worldMode === 'path-distance' || spineDistance || localDistanceBursts || sphereDistance;
    this.distanceEmission = distanceEmission;
    this.curveDistanceRate = spineDistance && s.scalingMode === 0 && !s.looping && s.lengthInSec > 0
      && s.EmissionModule.rateOverDistance.minMaxState === 2;
    const spineDistanceBursts = spineDistance && s.scalingMode === 0 && s.EmissionModule.rateOverDistance.minMaxState === 0
      && (!s.looping || hasLoopingCircleDistanceBursts(s) || this.worldOriginDistanceStream);
    if ((this.local || spineEvent) && s.startDelay) {
      const { minMaxState, scalar } = s.startDelay;
      if (minMaxState !== 0 || !Number.isFinite(scalar) || scalar < 0)
        throw new Error('Unsupported particle start delay');
      this.remainingStartDelay = f(scalar);
    }
    const loopingWorldConeVolume = spineEvent && hasWorldLoopingConeVolume(s);
    const cone = (this.local || worldMode === 'spine-event') && s.ShapeModule.type === 4;
    this.coneRandomDirection = spineEvent && hasWorldConeRandomDirection(s);
    this.worldConeVolumeOrbit = spineEvent && hasWorldConeVolumeOrbitalBurst(s);
    this.worldRectangleBirthOrbit = spineEvent && hasWorldRectangleBirthParent(s);
    this.worldPlanarRectangleOrbit = spineEvent && hasWorldPlanarRectangleOrbitLimit(s);
    const worldPaperDistance = spineEvent && hasWorldCirclePaperDistance(s);
    const edgeRepeatedCurveOrbit = spineEvent && hasWorldEdgeRepeatedCurveOrbit(s);
    this.worldCircleLocalOrbit = spineEvent && (hasWorldCircleLocalOrbitalBurst(s)
      || hasWorldCircleRepeatedCurveOrbit(s) || edgeRepeatedCurveOrbit || worldPaperDistance);
    const flatConeVolume = spineEvent && hasWorldFlatConeVolumeBurst(s);
    this.worldFlatConeMesh = flatConeVolume && hasWorldFlatConeMeshBurst(s);
    this.worldConeXYZMesh = spineEvent && hasWorldConeXYZMeshBurst(s);
    this.localConeVolumeJitter = spineEvent && hasLocalConeVolumeJitter(s);
    const coneVolume = flatConeVolume || spineEvent && (hasZeroAngleConeVolume(s) || this.localConeVolumeJitter || this.localLoopingCone && s.ShapeModule.type === 8
      || !!this.cylinderForce || this.worldConeVolumeOrbit || loopingWorldConeVolume);
    const rectangleStreamShapeMix = spineEvent && hasWorldRectangleStreamShapeMix(s);
    const maskedExternalRectangle = explicitWorldBursts && hasExternalWorldMaskedRectangle(s);
    const randomMediumRectangle = spineEvent && (hasWorldRandomMediumRectangle(s) || maskedExternalRectangle);
    const forceRandomRectangle = spineEvent && hasWorldForceRandomRectangle(s);
    const radialRectangleBursts = spineEvent && hasWorldRadialRectangleBursts(s);
    const dualCustomEdge = spineEvent && hasWorldDualCustomEdge(s);
    const edgeAtlas = s.ShapeModule.type === 12 && s.ShapeModule.radius.mode === 0 && s.ShapeModule.arc.mode === 3
      && s.ShapeModule.arc.spread === 0 && s.UVModule.mode === 0
      && s.UVModule.tilesX === 1 && s.UVModule.tilesY === 2 && s.UVModule.frameOverTime.minMaxState === 0
      && zeroCurve(s.UVModule.startFrame) === true;
    const edgeShape = s.ShapeModule;
    const externalDissolveEdge = spineEvent && explicitWorldBursts && hasExternalWorldDissolveEdgeLoop(s);
    const worldPlanarEdgeRadiusPingPong = spineEvent && hasWorldPlanarEdgeRadiusPingPong(s);
    this.edgeRadiusSpeed = spineEvent && (externalDissolveEdge || hasTiltedEdgeRadiusLoop(s) || worldPlanarEdgeRadiusPingPong)
      ? edgeShape.radius.speed!.scalar : 0;
    this.worldDebrisStretchBurst = spineEvent && hasWorldDebrisBurst(s, false);
    this.worldDebrisForceBurst = spineEvent && hasWorldDebrisBurst(s, true);
    const worldDissolveEdge = spineEvent && hasWorldDissolveEdgeStream(s);
    this.worldEdgeBurstSpread = ((this.worldDebrisStretchBurst || this.worldDebrisForceBurst) && edgeShape.type === 12)
      || (worldDissolveEdge && edgeShape.radius.mode === 3) || (spineEvent && hasWorldDissolveFlameBurst(s, 12))
      || (spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && edgeShape.enabled && edgeShape.type === 12 && edgeShape.radius.mode === 3
      && edgeShape.radius.value > 0 && Number.isFinite(edgeShape.radius.value) && edgeShape.radius.spread === 0
      && edgeShape.arc.mode === 0 && edgeShape.randomDirectionAmount > 0 && edgeShape.randomDirectionAmount <= 1
      && !edgeShape.randomPositionAmount && !edgeShape.sphericalDirectionAmount
      && edgeShape.m_Scale.x === 1 && edgeShape.m_Scale.y === 1 && [0, 1].includes(edgeShape.m_Scale.z)
      && axes.every(axis => edgeShape.m_Rotation[axis] === 0 && Number.isFinite(edgeShape.m_Position[axis]))
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D
      && zeroCurve(s.EmissionModule.rateOverTime) === true && zeroCurve(s.EmissionModule.rateOverDistance) === true
      && s.EmissionModule.m_Bursts.length > 0 && s.EmissionModule.m_Bursts.every(burst =>
        burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0
        && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0));
    this.radialCircleSpriteBurst = spineEvent && hasRadialCircleSpriteBurst(s);
    const localSphericalCircleDebris = (spineEvent || viewBillboard) && hasLocalSphericalCircleDebris(s);
    const worldMixedPlanarDebris = spineEvent && hasWorldMixedPlanarDebris(s);
    const worldMixedCircleRampBurst = spineEvent && hasWorldMixedCircleRampBurst(s);
    const worldPlanarStretchAtlas = spineEvent && hasWorldPlanarStretchAtlas(s);
    this.worldEdgeOffsetOrbit = worldMixedPlanarDebris && s.ShapeModule.type === 12 && hasWorldEdgeOffsetOrbit(s);
    this.worldConeOffsetOrbit = spineEvent && hasWorldConeOffsetOrbit(s);
    this.worldConePositionJitter = spineEvent && hasWorldConePositionJitter(s);
    this.circleShapeMix = localSphericalCircleDebris || worldMixedCircleRampBurst || (worldMixedPlanarDebris && s.ShapeModule.type === 10)
      || spineEvent && (this.radialCircleSpriteBurst || hasCircleShapeMix(s) || hasLocalCircleBurstSpreadMix(s)
      || hasLocalCircleSpriteBurstMix(s)
      || (worldPlanarStretchAtlas && s.ShapeModule.type === 10)
      || (explicitWorldBursts && hasExternalWorldCircleShape(s) && s.ShapeModule.randomDirectionAmount > 0));
    const worldEdgeForceAtlas = spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && edgeShape.enabled && edgeShape.type === 12 && edgeShape.radius.mode === 0 && edgeShape.radius.spread === 0
      && edgeShape.arc.mode === 0 && edgeShape.arc.spread === 0
      && axes.every(axis => edgeShape.m_Rotation[axis] === 0 && edgeShape.m_Scale[axis] === 1)
      && edgeShape.randomDirectionAmount > 0 && edgeShape.randomDirectionAmount <= 1
      && edgeShape.randomPositionAmount > 0 && edgeShape.randomPositionAmount <= 1
      && !edgeShape.sphericalDirectionAmount && !edgeShape.alignToDirection
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D
      && s.ForceModule.enabled && !s.ForceModule.inWorldSpace && !s.ForceModule.randomizePerFrame
      && s.VelocityModule.enabled && !s.VelocityModule.inWorldSpace && !s.RotationModule.enabled
      && s.UVModule.enabled && s.UVModule.mode === 0 && s.UVModule.tilesX === 1 && s.UVModule.tilesY === 2
      && zeroCurve(s.UVModule.frameOverTime) === true
      && s.UVModule.startFrame.minMaxState === 0 && s.UVModule.startFrame.scalar >= 0 && s.UVModule.startFrame.scalar <= 1;
    this.randomShapeModifiers = this.worldRotatedSphereDistanceAtlas || this.circleShapeMix || worldMixedPlanarDebris || worldPlanarStretchAtlas || edgeRepeatedCurveOrbit || (spineEvent && (hasLocalSphericalEdgeForce(s)
      || hasWorldBoxDirectionMixedBillboard(s) || hasWorldBoxJitterAtlas(s)))
      || this.worldEdgeBurstSpread || worldEdgeForceAtlas || this.edgeRadiusSpeed > 0
      || (spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && [5, 12].includes(s.ShapeModule.type)
      && s.ShapeModule.randomDirectionAmount > 0 && s.ShapeModule.randomDirectionAmount <= 1
      && Number.isFinite(s.ShapeModule.randomPositionAmount) && s.ShapeModule.randomPositionAmount >= 0
      && s.ShapeModule.randomPositionAmount <= 1
      && (!s.ShapeModule.sphericalDirectionAmount || (s.ShapeModule.type === 12
        && s.ShapeModule.sphericalDirectionAmount >= 0 && s.ShapeModule.sphericalDirectionAmount <= 1))
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D
      && (!s.UVModule.enabled || edgeAtlas || (s.ShapeModule.type === 12 && s.UVModule.mode === 0
        && s.UVModule.tilesX === 3 && s.UVModule.tilesY === 3
        && zeroCurve(s.UVModule.frameOverTime) === true && s.UVModule.startFrame.minMaxState === 3))) || randomMediumRectangle || forceRandomRectangle || radialRectangleBursts || rectangleStreamShapeMix || dualCustomEdge;
    const shapeRotation = s.ShapeModule.m_Rotation;
    const tiltedCircleWithJitter = s.ShapeModule.arc.mode === 3 && s.ShapeModule.arc.spread === 0
      && (shapeRotation.x !== 0 || shapeRotation.y !== 0) && shapeRotation.z === 0
      && axes.every(axis => s.ShapeModule.m_Scale[axis] === 1);
    // The Local half-circle uses the normal position jitter and the existing X-axis orbit.
    const localCircleXOrbitJitter = this.local && s.ShapeModule.arc.mode === 0 && s.ShapeModule.arc.value === 180
      && s.ShapeModule.radius.mode === 0 && s.ShapeModule.randomDirectionAmount === 0 && !s.ShapeModule.alignToDirection
      && s.ShapeModule.randomPositionAmount === f(5.76) && s.VelocityModule.enabled && !s.VelocityModule.inWorldSpace
      && s.VelocityModule.orbitalX?.minMaxState === 0 && s.VelocityModule.orbitalX.scalar !== 0
      && Number.isFinite(s.VelocityModule.orbitalX.scalar)
      && [s.VelocityModule.orbitalY, s.VelocityModule.orbitalZ, s.VelocityModule.orbitalOffsetX, s.VelocityModule.orbitalOffsetY,
        s.VelocityModule.orbitalOffsetZ, s.VelocityModule.radial].every(zeroCurve);
    this.circlePositionJitter = !this.circleShapeMix && spineEvent
      && (!this.local || hasLocalCircleYOrbit(s) || localCircleXOrbitJitter || hasLocalPlanarCircleJitter(s) || this.tumblingViewAtlas)
      && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && s.ShapeModule.type === 10 && s.ShapeModule.randomDirectionAmount >= 0
      && s.ShapeModule.randomDirectionAmount <= 1
      && s.ShapeModule.sphericalDirectionAmount === 0 && s.ShapeModule.randomPositionAmount > 0
      && (s.ShapeModule.randomPositionAmount <= 1 || this.worldDebrisStretchBurst || this.worldDebrisForceBurst || [5, 15].includes(s.ShapeModule.randomPositionAmount)
        || this.worldViewMeshXYZ || localCircleXOrbitJitter)
      && ((!s.InitialModule.size3D && !s.InitialModule.rotation3D) || this.worldViewMeshXYZ || this.tumblingViewAtlas)
      && (tiltedCircleWithJitter || (shapeRotation.x === 0 && shapeRotation.y === 0))
      && axes.every(axis => Number.isFinite(s.ShapeModule.m_Scale[axis])
        && (s.ShapeModule.m_Scale[axis] > 0 || (axis === 'z' && this.worldDisplacedCircleMesh))
        && Number.isFinite(s.ShapeModule.m_Rotation[axis]));
    this.edgePositionJitter = spineEvent && !worldDissolveEdge && !this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && s.ShapeModule.type === 12 && s.ShapeModule.randomDirectionAmount === 0
      && s.ShapeModule.sphericalDirectionAmount === 0 && Number.isFinite(s.ShapeModule.randomPositionAmount)
      && s.ShapeModule.randomPositionAmount > 0 && !s.InitialModule.size3D && (!s.InitialModule.rotation3D || this.tumblingViewAtlas)
      && s.ShapeModule.m_Scale.x === 1 && s.ShapeModule.m_Scale.y === 1 && [0, 1].includes(s.ShapeModule.m_Scale.z)
      && shapeRotation.x === 0 && shapeRotation.y === 0 && Number.isFinite(shapeRotation.z)
      && (shapeRotation.z === 0 || !this.randomShapeModifiers);
    const rectangle = s.ShapeModule.type === 18 && (this.local || distanceEmission
      || (spineEvent && (s.ShapeModule.m_Rotation.z === 0 || forceRandomRectangle || rectangleStreamShapeMix || maskedExternalRectangle)));
    this.mediumSharedRectangle = spineEvent && rectangle && !this.local && s.scalingMode === 0 && !s.looping
      && axes.every(axis => s.ShapeModule.m_Rotation[axis] === 0)
      && s.NoiseModule.enabled && s.NoiseModule.quality === 1 && s.NoiseModule.octaves === 1 && !s.NoiseModule.separateAxes
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D && !s.RotationBySpeedModule?.enabled;
    const boxThickness = s.ShapeModule.boxThickness;
    const box = s.ShapeModule.type === 5 && (externalLocal || this.externalLoopingBoxBillboard || (spineEvent && (!this.local || localRampSpriteMesh || this.localBoxSpriteMesh || this.localWorldBurstAtlas)
      && boxThickness && axes.every(axis => boxThickness[axis] === 0
        && (s.ShapeModule.m_Scale[axis] > 0 || (this.localBoxSpriteMesh && s.ShapeModule.m_Scale[axis] === 0))
        && Number.isFinite(s.ShapeModule.m_Scale[axis])
        && Number.isFinite(s.ShapeModule.m_Rotation[axis]))));
    const sphere = (this.local || spineEvent || viewBillboard) && (s.ShapeModule.type === 0 || hemisphereTrail || hemisphereBurst || this.worldHemisphereOrbitRate)
      && (axes.every(axis => s.ShapeModule.m_Scale[axis] === 1) || this.localSphereStreamMesh || hemisphereTrail || sphereDistance)
      && (this.worldRotatedSphereDistanceAtlas || (s.ShapeModule.m_Rotation.x === 0 && s.ShapeModule.m_Rotation.y === 0));
    const localDonut = spineEvent && this.local && s.scalingMode === 0 && s.ShapeModule.type === 17
      && axes.every(axis => s.ShapeModule.m_Scale[axis] === 1 && s.ShapeModule.m_Rotation[axis] === 0)
      && s.ShapeModule.radius.value > 0 && Number.isFinite(s.ShapeModule.radius.value)
      && s.ShapeModule.donutRadius !== undefined && s.ShapeModule.donutRadius > 0
      && Number.isFinite(s.ShapeModule.donutRadius) && s.ShapeModule.arc.value === 360 && s.ShapeModule.arc.spread === 0;
    const flatEdgeAtlas = spineEvent && hasWorldFlatEdgeScalarAtlas(s);
    this.localEdgeAxisStretch = spineEvent && hasLocalEdgeAxisStretch(s);
    const edge = spineEvent && s.ShapeModule.type === 12 && s.ShapeModule.radius.value > 0
      && Number.isFinite(s.ShapeModule.radius.value) && s.ShapeModule.m_Scale.x > 0
      && Number.isFinite(s.ShapeModule.m_Scale.x)
      && (s.ShapeModule.m_Rotation.x === 0 || dualCustomEdge || this.edgeRadiusSpeed > 0 || flatEdgeAtlas) && s.ShapeModule.m_Rotation.y === 0
      && (shapeRotation.z === 0 || this.edgePositionJitter || this.localEdgeAxisStretch || hasLocalPlanarEdgeBurst(s) || this.loopingPlanarEdge || worldPlanarEdgeRadiusPingPong || hasWorldRotatedEdgeBurst(s)
        || (this.randomShapeModifiers && Number.isFinite(shapeRotation.z)));
    this.randomEdgeAtlas = edge && edgeAtlas && this.randomShapeModifiers
      && axes.every(axis => s.ShapeModule.m_Rotation[axis] === 0 && s.ShapeModule.m_Scale[axis] === 1);
    this.worldShapeOnlyEdge = edge && !this.local && s.scalingMode === 2 && !s.looping
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D;
    this.worldEdgeMeshRotation = spineEvent && edge && hasWorldEdgeMeshRotation(s);
    this.worldEdgeBirthParent = edge && hasWorldEdgeBirthParent(s);
    this.worldEdgeLocalStream = this.worldEdgeMeshRotation && hasWorldEdgeLocalStream(s);
    this.worldCircleLocalStreamXYZ = spineEvent && hasWorldCircleLocalStreamXYZ(s);
    this.worldCircleMeshRotation = (spineEvent || distanceEmission) && hasWorldCircleMeshRotation(s);
    this.localCircleMeshRotation = hasLocalCircleMeshRotation(s) || hasLocalConeXYZCurveMesh(s);
    this.worldGridCustomStream = spineEvent && hasWorldGridCustomStream(s);
    const worldDualCustom = spineEvent && (hasWorldDualCustomCircle(s) || dualCustomEdge || externalDissolveEdge);
    this.worldCustomDataBillboard = (spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && ([10, 18].includes(s.ShapeModule.type) || this.randomShapeModifiers) && !s.UVModule.enabled
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D
      && s.CustomDataModule.mode0 === 1 && s.CustomDataModule.mode1 === 0 && s.CustomDataModule.vectorComponentCount0 === 4
      && [s.CustomDataModule.vector0_0, s.CustomDataModule.vector0_1, s.CustomDataModule.vector0_2, s.CustomDataModule.vector0_3]
        .every(value => value && [0, 1, 2, 3].includes(value.minMaxState))) || worldDualCustom || this.worldGridCustomStream;
    const burstSpread = (spineEvent || this.local) && (s.ShapeModule.type === 10 || this.localConeVolumeJitter) && s.ShapeModule.arc.mode === 3
      && (s.ShapeModule.arc.spread === 0 || (spineEvent && hasWorldQuantizedCircleBurst(s)))
      && emissionRate === 0 && rateMode === 0
      && s.EmissionModule.m_Bursts.every(burst => burst.cycleCount === 1 || burst.repeatInterval > 0);
    const arc = s.ShapeModule.arc;
    const [coneBurst] = s.EmissionModule.m_Bursts;
    const pingPongCone = cone && spineEvent && !this.local && s.scalingMode === 0 && !s.looping && !s.VelocityModule.enabled
      && arc.mode === 2 && arc.value === 360 && arc.spread === 0 && arc.speed?.minMaxState === 0
      && Number.isFinite(arc.speed.scalar) && arc.speed.scalar > 0 && rateMode === 0 && emissionRate === 0
      && zeroCurve(s.EmissionModule.rateOverDistance) && s.EmissionModule.m_Bursts.length === 1
      && coneBurst.time === 0 && coneBurst.cycleCount === 0 && coneBurst.countCurve.minMaxState === 0
      && coneBurst.countCurve.scalar === 1 && Number.isFinite(coneBurst.repeatInterval) && coneBurst.repeatInterval > 0
      && coneBurst.probability >= 0 && coneBurst.probability <= 1;
    this.coneArcSpeed = pingPongCone || this.localCircleArcStream || this.worldCircleArcSweep ? arc.speed!.scalar : 0;
    const coneScale = s.ShapeModule.m_Scale;
    const ellipticConeYOrbit = spineEvent && hasWorldEllipticConeYOrbit(s);
    const validConeScale = ellipticConeYOrbit || (spineEvent && hasWorldDebrisAtlas(s) && isFlattenedConeBase(s))
      || loopingShapeOnlyCone || coneScale.x === 1 && ((coneScale.y === 1
      && (coneScale.z === 1 || (this.local && coneScale.z === 0)))
      || (spineEvent && coneScale.y > 0 && coneScale.y <= 1 && coneScale.z === 0 && s.ShapeModule.angle === 0));
    // A PlayOnAwake system can also receive separate FXM births. Retain its own distance emitter.
    const awakePathBurst = (worldMode === 'path-distance' || spineEvent) && hasWorldAwakePathBurst(s);
    this.emissionStopped = externalEmission || externalLocal || (explicitWorldBursts && !awakePathBurst) || manualWorldBirth;
    this.shapeOnlyScaling = this.local && s.scalingMode === 2;
    this.distanceShapeScaling = distanceEmission && s.scalingMode === 2 && (s.ShapeModule.type === 18 || spineDistance || sphereDistance);
    this.externalLoopingCircleMesh = spineEvent && explicitWorldBursts && hasWorldExternalLoopingCircleVelocityMesh(s);
    this.worldShapeOnlyVelocityMesh = loopingShapeOnlyCone || (spineEvent && (hasWorldShapeOnlyCircleVelocityMesh(s) || hasWorldShapeOnlyDistanceNoiseMesh(s)));
    this.worldShapeOnlyStretch = spineEvent && hasWorldShapeOnlyCircleStretch(s);
    const shape = s.ShapeModule;
    const hasShapeTexture = !!shape.m_Texture?.m_PathID && shape.m_Texture.m_PathID !== '0';
    this.worldMaskedRateMesh = spineEvent && hasWorldMaskedRectangleRate(s);
    this.worldShapeOnlyRectangle = spineEvent && !this.local && s.scalingMode === 2 && rectangle
      && hasShapeTexture && shape.enabled && !distanceEmission && !s.looping && rateMode === 0
      && (emissionRate === 0 || this.worldMaskedRateMesh);
    if (this.worldShapeOnlyRectangle || (spineEvent && hasWorldAlphaMaskedRectangleBurst(s)) || grayscaleRectangleStream) {
      const threshold = shape.m_TextureClipThreshold;
      if (!shapeMask || shape.m_TextureClipChannel !== 3 || threshold === undefined || !(threshold >= 0 && threshold <= 1)
        || !shape.m_TextureAlphaAffectsParticles || Boolean(shape.m_TextureColorAffectsParticles) !== grayscaleRectangleStream
        || Boolean(shapeMask.rgbMatchesAlpha) !== grayscaleRectangleStream || shape.m_TextureBilinearFiltering)
        throw new Error('Unsupported World Rectangle emission texture');
    } else if (maskedExternalRectangle ? !shapeMask : shapeMask) {
      throw new Error('World Rectangle emission texture has no supported emitter');
    }
    this.frameGravity = gravity;
    const { size3D, startSize, startSizeY, startSizeZ } = s.InitialModule;
    const speedOnly = s.VelocityModule;
    // The speed curve changes travel distance without adding a velocity direction.
    this.localCircleMeshSpeedModifier = spineEvent && this.local && s.scalingMode === 0
      && s.ShapeModule.enabled && s.ShapeModule.type === 10 && !s.looping && size3D && !s.InitialModule.rotation3D
      && speedOnly.enabled && !speedOnly.inWorldSpace && speedOnly.speedModifier.minMaxState === 1
      && [...axes, ...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(speedOnly[axis]));
    const spineWorldCircle = spineEvent && !this.local && s.ShapeModule.type === 10;
    const stationaryDistanceParticles = spineDistance && rateMode === 0 && emissionRate === 0
      && !s.EmissionModule.m_Bursts.length && zeroCurve(s.InitialModule.startSpeed) === true;
    this.randomCircleBurstSpread = ((this.worldDebrisStretchBurst || this.worldDebrisForceBurst)
      && s.ShapeModule.type === 10 && arc.value === 360)
      || (spineEvent && (hasWorldPlanarRandomCircleBurst(s) || hasWorldDissolveFlameBurst(s, 10))) || spineWorldCircle && burstSpread && s.scalingMode === 0 && !s.looping
      && this.circlePositionJitter && s.ShapeModule.randomDirectionAmount > 0
      && (tiltedCircleWithJitter || (shapeRotation.z === 0 && s.ShapeModule.m_Scale.x !== 1
        && s.ShapeModule.m_Scale.y === 1 && s.ShapeModule.m_Scale.z === 1));
    this.randomCircleDirection = (spineEvent && (hasLocalCircleDirectionMix(s) || hasLocalDirectionalCircleOrbit(s)
      || hasWorldLoopingRadialCircle(s))) || this.randomCircleBurstSpread
      || (this.worldDisplacedCircleMesh && s.ShapeModule.randomDirectionAmount > 0)
      || spineWorldCircle && s.scalingMode === 0 && (!s.looping || stationaryDistanceParticles)
      && s.ShapeModule.randomDirectionAmount > 0 && s.ShapeModule.randomDirectionAmount <= 1
      && s.ShapeModule.m_Rotation.x === 0 && s.ShapeModule.m_Rotation.y === 0
      && (axes.every(axis => s.ShapeModule.m_Scale[axis] === 1) || this.tumblingViewAtlas);
    const spineWorldEdge = edge && !this.local && s.scalingMode === 0 && !s.looping
      && !s.InitialModule.rotation3D && zeroCurve(s.InitialModule.startRotation) && !s.RotationModule.enabled;
    const spineWorldCone = spineEvent && !this.local && cone && s.scalingMode === 0 && !s.looping;
    const localCircleBurstStretch = spineEvent && hasLocalCircleBurstStretch(s);
    const worldBoxBillboardBursts = spineEvent && box && hasWorldBoxBillboardBursts(s);
    const worldRectangleAxisSize = spineEvent && rectangle && hasWorldRectangleAxisSizeBurst(s);
    const localRectangleAxisSize = spineEvent && rectangle && hasLocalControlledRectangleAxisSize(s);
    this.separateStartSize = size3D && (originDistanceAxisSprite || this.worldOriginDistanceStream || this.radialCircleSpriteBurst || worldBoxBillboardBursts || worldRectangleAxisSize || localRectangleAxisSize || (spineEvent && hasWorldRectangleAxisStretchBurst(s)) || rectangleRawStream || rawStream || spineWorldCircle || spineWorldEdge || this.localEdgeAxisStretch || pingPongCone || this.localCircleSpriteMesh || this.localRangeSizeStretch || localCircleBurstStretch || this.externalLocalCircleRangeStretch
      || this.localCircleMeshSpeedModifier || this.localWorldAtlasMesh
      || this.localBoxSpriteMesh || this.localMeshAtlas || forceRandomRectangle || (spineEvent && hasLocalLoopingRectangleAxisSize(s))
      || (spineEvent && hasWorldViewRepeatedAtlas(s))
      || (localRampSpriteMesh && [5, 10].includes(s.ShapeModule.type)
        && [startSize, startSizeY, startSizeZ].some(size => size?.minMaxState === 3))
      || this.worldShapeOnlyRectangle || this.worldViewMeshDrift || this.worldDissolvingIceMesh || this.worldTumblingNoiseMesh || loopingShapeOnlyCone || this.externalLoopingCircleMesh) && [startSize, startSizeY, startSizeZ].every(
      size => size && [0, 3].includes(size.minMaxState));
    const { startRotationX, startRotationY, startRotation } = s.InitialModule;
    this.worldFacingRotation = spineEvent && (hasWorldFacingRotationSource(s) || hasWorldFacingSizedCircleSource(s));
    const worldLocalStartRotation = spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && s.ShapeModule.type === 10 && !size3D && s.InitialModule.rotation3D
      && [startRotationX, startRotationY, startRotation].every(axis => axis?.minMaxState === 3
        && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
      && s.RotationModule.enabled && !s.RotationModule.separateAxes && s.RotationModule.curve.minMaxState === 3
      && !s.RotationBySpeedModule?.enabled && !s.NoiseModule.enabled && !s.ForceModule.enabled
      && (!s.VelocityModule.enabled || (!s.VelocityModule.inWorldSpace
        && [...axes, ...zeroOrbitCurves, 'radial' as const].every(axis => zeroCurve(s.VelocityModule[axis]))
        && s.VelocityModule.orbitalZ?.minMaxState === 0 && Number.isFinite(s.VelocityModule.orbitalZ.scalar)))
      && s.UVModule.enabled && s.UVModule.mode === 0 && s.UVModule.tilesX === 1 && s.UVModule.tilesY === 2;
    const loopingWorldTumblingHalfAtlas = spineEvent && hasLoopingWorldTumblingHalfAtlas(s);
    const worldViewCircleRotation = spineEvent && (hasWorldCircleViewStartAndLifetimeRotation(s) || hasWorldViewTumblingHalfAtlas(s)
      || loopingWorldTumblingHalfAtlas);
    const worldRotation3D = worldViewCircleRotation || worldPlanarEdgeRadiusPingPong || this.externalLoopingBoxBillboard || this.worldFlatConeMesh || this.worldConeXYZMesh || this.worldFacingRotation || worldLocalStartRotation || this.worldCircleLocalStreamXYZ || this.worldViewMeshDrift || ((distanceEmission || this.worldViewMeshXYZ)
      && [startRotationX, startRotationY, startRotation].every(rotation => rotation?.minMaxState === 3));
    const viewRotation3D = this.worldDebrisForceBurst || (spineEvent && (hasLocalCircleViewRotationAtlas(s) || hasWorldEdgeViewLeafBurst(s)))
      || (viewBillboard && !this.local && [startRotationX, startRotationY, startRotation]
        .every(rotation => rotation && [0, 3].includes(rotation.minMaxState)));
    const localTiltedSpriteSequence = spineEvent && hasLocalTiltedSpriteSequence(s);
    const meshRotation3D = (this.localWorldCircleOrbit || localMeshStream || this.localViewEdgeMesh || localTiltedSpriteSequence
      || (spineEvent && hasLocalTumblingHalfAtlas(s))) && [startRotationX, startRotationY, startRotation]
      .every(rotation => rotation && ([0, 3].includes(rotation.minMaxState) || (this.localCircleArcStream && rotation.minMaxState===1)));
    const zeroRotation3D = spineEvent && !s.RotationModule.enabled
      && [startRotationX, startRotationY, startRotation].every(zeroCurve);
    const rotation = s.RotationModule;
    const uv = s.UVModule;
    const curveSpriteAxes = s.ShapeModule.type === 10 && !size3D && !s.VelocityModule.enabled
      && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && uv.timeMode === 0 && uv.animationType === 0
      && uv.cycles === 1 && !uv.flipU && !uv.flipV && zeroCurve(uv.startFrame) === true && zeroCurve(uv.frameOverTime) === true;
    const worldHalfAtlasAxes = spineEvent && hasWorldCircleTwoCurveHalfAtlas(s);
    const worldCircleTumblingGrid = spineEvent && hasWorldCircleTumblingGrid(s);
    this.worldTwoCurveAxes = this.worldDebrisForceBurst || worldHalfAtlasAxes || (worldCircleTumblingGrid && rotation.curve.minMaxState === 2) || (spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && [10, 18].includes(s.ShapeModule.type) && s.ShapeModule.enabled
      && (!size3D || (s.ShapeModule.type === 10 && !s.VelocityModule.enabled
        && [startSize, startSizeY, startSizeZ].every(axis => axis?.minMaxState === 0 && Number.isFinite(axis.scalar) && axis.scalar > 0)))
      && !s.InitialModule.rotation3D && !s.NoiseModule.enabled && !s.ForceModule.enabled
      && (curveSpriteAxes || (uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2))
      && rotation.enabled && rotation.separateAxes
      && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === 2
        && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar)));
    const worldEllipseRotation = spineEvent && rotation.separateAxes && hasWorldEllipseLocalAtlas(s);
    this.worldAxisRotation = worldEllipseRotation || this.worldFlatConeMesh || this.worldConeXYZMesh || this.worldFacingRotation || worldLocalStartRotation || this.worldEdgeBirthParent || this.worldTwoCurveAxes || (spineWorldCircle || this.randomEdgeAtlas || this.mediumSharedRectangle || !!this.cylinderForce) && !s.InitialModule.rotation3D && rotation.enabled && rotation.separateAxes
      && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === 3
        && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar));
    const constantSize3D = (box && spineEvent && hasWorldBoxFixedStartSize(s))
      || ((this.local || worldAlignedBurst) && [startSize, startSizeY, startSizeZ].every(
      size => size?.minMaxState === 0 && Number.isFinite(size.scalar) && size.scalar >= 0));
    const externalSize3D = externalLocal && [0, 3].includes(startSize.minMaxState) && [startSizeY, startSizeZ].every(
      size => size && (size.minMaxState === 0 || (size.minMaxState === 3 && size.scalar === size.minScalar))
        && Number.isFinite(size.scalar) && size.scalar >= 0);
    const limit = s.ClampVelocityModule;
    const { drag, multiplyDragByParticleSize, multiplyDragByParticleVelocity } = limit;
    const localAxisLimits = this.local && !limit.inWorldSpace && axes.every(axis => {
      const maximum = limit[axis];
      return maximum?.minMaxState === 0 && Number.isFinite(maximum.scalar) && maximum.scalar >= 0;
    });
    const lifetimeSizeDrag = spineEvent && !size3D && s.SizeModule.enabled && !s.SizeModule.separateAxes
      && [1, 2].includes(s.SizeModule.curve.minMaxState);
    const constantDrag = drag.minMaxState === 0 && Number.isFinite(drag.scalar) && drag.scalar >= 0
      && (!multiplyDragByParticleSize || (localCircleBurstStretch && drag.scalar === 0) || ((rawStream || this.worldViewMeshDrift) && this.separateStartSize)
        || (!size3D && !s.SizeModule.enabled) || lifetimeSizeDrag);
    this.circleAxisSizeDrag = spineEvent && hasWorldCircleAxisLeafBurst(s) && limit.enabled
      && !limit.inWorldSpace && !limit.separateAxis && limit.dampen === 0
      && drag.minMaxState === 3 && [drag.minScalar, drag.scalar].every(value => Number.isFinite(value) && value >= 0)
      && multiplyDragByParticleSize === true && multiplyDragByParticleVelocity === true
      && s.SizeModule.enabled && !s.SizeModule.separateAxes && [1, 2].includes(s.SizeModule.curve.minMaxState);
    const rectangleStartSizeDrag = rectangleRawStream && !s.SizeModule.enabled && drag.minMaxState === 3 && limit.dampen === 0
      && [drag.scalar, drag.minScalar].every(value => Number.isFinite(value) && value >= 0)
      && multiplyDragByParticleSize === true && multiplyDragByParticleVelocity === true;
    const spineDrag = spineEvent && [1, 3].includes(drag.minMaxState)
      && (!multiplyDragByParticleSize || lifetimeSizeDrag || this.worldViewMeshDrift || this.circleAxisSizeDrag || rectangleStartSizeDrag);
    const edgeDrag = edge && !limit.separateAxis && multiplyDragByParticleVelocity
      && (this.local ? drag.minMaxState === 2 : drag.minMaxState === 3 && !multiplyDragByParticleSize);
    const velocity = s.VelocityModule;
    this.worldEdgeRadialVelocity = this.tumblingViewAtlas && !this.local && edge && velocity.enabled && !velocity.inWorldSpace
      && [...zeroOrbitCurves, 'orbitalZ' as const].every(axis => zeroCurve(velocity[axis]))
      && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar);
    if (this.worldEdgeMeshRotation && velocity.enabled && ((!velocity.inWorldSpace && !this.worldEdgeLocalStream)
      || [...zeroOrbitCurves, 'orbitalZ' as const].some(axis => !zeroCurve(velocity[axis]))
      || !velocity.radial || ![0, 3].includes(velocity.radial.minMaxState)))
      throw new Error('Unsupported World Edge mesh velocity module');
    this.worldOrbitY = (spineEvent && hasWorldPlanarSharedMediumNoise(s)) || loopingWorldConeVolume || ellipticConeYOrbit || !this.local && spineEvent && (cone || this.randomEdgeAtlas) && velocity.enabled && !velocity.inWorldSpace
      && velocity.orbitalY?.minMaxState === 3
      && [velocity.orbitalX, velocity.orbitalZ, velocity.radial, velocity.orbitalOffsetX,
        velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve);
    this.worldOrbitX = loopingWorldTumblingHalfAtlas || (spineWorldCircle || flatEdgeAtlas) && velocity.enabled && !velocity.inWorldSpace
      && velocity.orbitalX?.minMaxState === 3 && [velocity.orbitalX.scalar, velocity.orbitalX.minScalar].every(Number.isFinite)
      && [velocity.orbitalY, velocity.orbitalZ, velocity.radial, velocity.orbitalOffsetX,
        velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve);
    const circleOrbit = spineWorldCircle && [velocity.orbitalZ, velocity.radial].every(value => value
      && ([0, 3].includes(value.minMaxState) || (this.randomCircleBurstSpread && value === velocity.radial && value.minMaxState === 1))
      && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
      && (!zeroCurve(velocity.orbitalZ) || !zeroCurve(velocity.radial));
    this.worldOrbitZ = (spineEvent && hasWorldCircleAxialOrbit(s))
      || (!this.local && velocity.enabled && !velocity.inWorldSpace && zeroOrbitCurves.every(key => zeroCurve(velocity[key]))
      && (circleOrbit || (hemisphereTrail && velocity.orbitalZ?.minMaxState === 3 && velocity.radial?.minMaxState === 3)
        || ((viewBillboard || (spineEvent && rectangle) || spineWorldCone)
        && velocity.orbitalZ?.minMaxState === 3 && zeroCurve(velocity.radial) === true)));
    const localViewXOrbit = viewBillboard && s.ShapeModule.type === 10 && s.ShapeModule.arc.value === 180
      && velocity.orbitalX?.minMaxState === 0 && Number.isFinite(velocity.orbitalX.scalar) && velocity.orbitalX.scalar !== 0;
    const localAxisOrbit = this.local && (spineEvent || localViewXOrbit) && velocity.enabled && !velocity.inWorldSpace
      && s.scalingMode === 0 && !s.looping
      && [velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve);
    this.localOrbitAxis = localAxisOrbit && s.ShapeModule.type === 10 && velocity.orbitalX?.minMaxState === 0
      && Number.isFinite(velocity.orbitalX.scalar) && velocity.orbitalX.scalar !== 0 && zeroCurve(velocity.orbitalY)
      && (zeroCurve(velocity.radial) || (velocity.radial?.minMaxState === 0
        && Number.isFinite(velocity.radial.scalar) && velocity.radial.scalar >= 0)) ? 0
      : localAxisOrbit && ((cone && velocity.orbitalY?.minMaxState === 3) || hasLocalCircleYOrbit(s))
        && zeroCurve(velocity.orbitalX) && zeroCurve(velocity.radial) ? 1 : 2;
    const localTumblingOrbit = this.tumblingViewAtlas && this.local && velocity.enabled && !velocity.inWorldSpace
      && [velocity.orbitalOffsetX, velocity.orbitalOffsetY, velocity.orbitalOffsetZ].every(zeroCurve)
      && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ].every(axis => axis && [0, 3].includes(axis.minMaxState)
        && Number.isFinite(axis.scalar) && Number.isFinite(axis.minScalar))
      && velocity.radial?.minMaxState === 0 && Number.isFinite(velocity.radial.scalar);
    this.localOrbitXYZ = spineEvent && (hasLocalCircleXYZOrbit(s) || hasLocalTwoAxisOrbit(s) || hasLocalRectangleRangeOrbit(s) || hasLocalEdgeRadiusLoopOrbit(s) || localTumblingOrbit
      || hasLocalDirectionalCircleOrbit(s) || (this.localCirclePaperMeshAtlas && hasLocalCirclePaperOrbit(s)) || this.localLoopingCone);
    if (this.local && velocity.enabled && ((velocity.inWorldSpace && !this.localWorldCircleOrbit
      && !this.localWorldAtlasMesh && !this.localWorldBurstAtlas && axes.some(axis => !zeroCurve(velocity[axis])))
      || [velocity.orbitalZ, velocity.radial].some(input => !input || ![0, 3].includes(input.minMaxState))
      || (!this.localOrbitXYZ && this.localOrbitAxis === 2 && zeroOrbitCurves.some(key => !zeroCurve(velocity[key])))))
      throw new Error('Unsupported Local Circle velocity module');
    const noise = s.NoiseModule;
    const localLoopNoise = viewBillboard && hasLocalLoopingHighNoiseView(s);
    const worldLoopNoise = spineEvent && hasWorldLoopingNoiseSprite(s);
    this.highNoiseAppearance = noise.enabled && this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.type === 10 && !s.InitialModule.size3D && !s.InitialModule.rotation3D
      && (!s.RotationModule.enabled || localCircleNoiseTrail) && !s.RotationBySpeedModule?.enabled && !s.SizeModule.separateAxes
      && noise.quality === 2 && noise.octaves === 1 && !noise.separateAxes
      && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
      && noise.scrollSpeed.minMaxState === 0 && Number.isFinite(noise.scrollSpeed.scalar)
      && [noise.rotationAmount, noise.sizeAmount].every(value => value.minMaxState === 0
        && Number.isFinite(value.scalar) && value.scalar >= 0);
    this.highOctaveNoise = noise.enabled && noise.quality === 2 && noise.octaves === 2
      && (!noise.separateAxes || (!!noise.strengthY && !!noise.strengthZ))
      && noise.octaveScale !== undefined && noise.octaveMultiplier !== undefined
      && Number.isFinite(noise.octaveScale) && noise.octaveScale > 0
      && Number.isFinite(noise.octaveMultiplier) && noise.octaveMultiplier >= 0
      && [0, 1].includes(noise.scrollSpeed.minMaxState) && Number.isFinite(noise.scrollSpeed.scalar);
    this.mediumSharedCircleSize = loopingSizeNoise || (spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && s.ShapeModule.type === 10 && !size3D && !s.InitialModule.rotation3D
      && noise.enabled && noise.quality === 1 && noise.octaves === 1 && !noise.separateAxes && !noise.remapEnabled
      && noise.strength.minMaxState === 2 && noise.positionAmount.minMaxState === 0 && noise.positionAmount.scalar === 1
      && zeroCurve(noise.rotationAmount) === true && noise.sizeAmount.minMaxState === 1
      && Number.isFinite(noise.sizeAmount.scalar) && noise.sizeAmount.scalar >= 0);
    const tiltedMediumCircle = spineEvent && hasWorldTiltedCircleMediumAtlas(s);
    if (noise.enabled) {
      const high = noise.quality === 2 && noise.octaves === 1 && (zeroCurve(noise.scrollSpeed) || this.highNoiseAppearance || localLoopNoise || worldLoopNoise || this.worldParticleRibbon)
        && (!noise.separateAxes || (!!noise.strengthY && !!noise.strengthZ));
      const medium = spineEvent && (this.worldTumblingNoiseMesh || s.ShapeModule.type === 10 || coneDistanceNoise || this.worldShapeOnlyEdge || this.mediumSharedRectangle || randomMediumRectangle || !!this.meshEdgeEmitter) && noise.quality === 1
        && (this.mediumSharedCircleSize || this.mediumSharedRectangle || hasWorldPlanarSharedMediumNoise(s) || hasWorldConstantMediumNoiseBurst(s) || tiltedMediumCircle
          || (noise.separateAxes && noise.strengthY && noise.strengthZ))
        && [1, 2].includes(noise.octaves)
        && (noise.octaves === 1 || (Number.isFinite(noise.octaveScale) && noise.octaveScale! > 0
          && Number.isFinite(noise.octaveMultiplier) && noise.octaveMultiplier! >= 0))
        && (noise.scrollSpeed.minMaxState === 0 || ((this.worldShapeOnlyEdge || this.worldShapeOnlyMediumCircle) && noise.scrollSpeed.minMaxState === 1))
        && Number.isFinite(noise.scrollSpeed.scalar);
      if ((!this.local && !(spineEvent && s.ShapeModule.type === 10) && !this.worldTumblingNoiseMesh && !coneDistanceNoise && !this.worldShapeOnlyEdge && !this.mediumSharedRectangle && !randomMediumRectangle && !this.meshEdgeEmitter)
        || (!high && !medium && !this.highOctaveNoise)
        // The authored three remap curves are the identity, so the existing curl is unchanged.
        || (noise.remapEnabled && !loopingSizeNoise && !(spineEvent && (hasWorldShapeOnlyDistanceNoiseMesh(s) || hasLocalPlanarIdentityRemapNoise(s))))
        || !Number.isFinite(noise.frequency) || noise.frequency <= 0
        || (!this.highNoiseAppearance && !this.mediumSharedCircleSize && ![noise.rotationAmount, noise.sizeAmount].every(zeroCurve)))
        throw new Error('Unsupported particle noise settings');
      if (high || this.highOctaveNoise) this.noiseOffset = swordParticleNoiseOffset(seed);
    }
    const supportedModules = new Set(['InitialModule', 'ShapeModule', 'EmissionModule', 'SizeModule', 'ColorModule',
      'UVModule', 'VelocityModule', 'ClampVelocityModule', 'CustomDataModule', 'RotationModule', 'RotationBySpeedModule', 'NoiseModule']);
    if (spineEvent) supportedModules.add('SubModule');
    if (staticPhysics) {
      if(!spineEvent||s.moveWithTransform!==1||s.ShapeModule.type!==10||s.scalingMode!==0||s.looping||s.InitialModule.rotation3D
        ||s.InitialModule.size3D||s.ForceModule.enabled||s.VelocityModule.enabled||s.RotationModule.enabled)
        throw new Error('Unsupported original static World particle source');
      supportedModules.add('ExternalForcesModule');supportedModules.add('CollisionModule');
    }
    if (this.cylinderForce || sphereDrag || (manualWorldBirth && hasEmptyBirthForceList(s))
      || (spineEvent && hasWorldEdgeNullForceBursts(s)) || worldLoopNoise) supportedModules.add('ExternalForcesModule');
    const collision = s.CollisionModule;
    if (worldCollision) {
      if (!spineEvent || !hasWorldParticleKillCollision(s) || localKillCircleRadius !== undefined || staticPhysics || emptyCollisionLayer)
        throw new Error('Unsupported World particle collision');
      supportedModules.add('CollisionModule');
    }
    if (emptyCollisionLayer) {
      if (!spineEvent || (!this.local && !hasWorldEmptyCollisionLoop(s) && !hasWorldEmptyCollisionStationaryCircle(s)) || !collision?.enabled || collision.type !== 1 || collision.collisionMode !== 1
        || collision.collisionMessages || collision.colliderForce || localKillCircleRadius !== undefined || staticPhysics)
        throw new Error('Invalid empty particle collision layer');
      supportedModules.add('CollisionModule');
    }
    this.localInwardCircleContact = localKillCircleRadius !== undefined && spineEvent
      && (hasLocalInwardCircleContact(s) || hasLocalInwardCircleStreamContact(s));
    if (localKillCircleRadius !== undefined) {
      const minSpeedCircleKill = hasLocalAwakeMinSpeedCircleKill(s);
      if (!this.local || !spineEvent || s.scalingMode !== 0 || !Number.isFinite(localKillCircleRadius) || localKillCircleRadius <= 0
        || !collision?.enabled || collision.type !== 1 || collision.collisionMode !== 1 || collision.quality !== 0
        || collision.collisionMessages || (collision.interiorCollisions && !minSpeedCircleKill) || collision.colliderForce
        || !Number.isFinite(collision.radiusScale) || !(collision.radiusScale > 0)
        || (!this.localInwardCircleContact && ((!hasLocalInwardCircleKillStretch(s)
          && (collision.m_Dampen.minMaxState !== 0 || collision.m_Dampen.scalar !== 1))
          || !zeroCurve(collision.m_Bounce) || (!minSpeedCircleKill
            && (collision.m_EnergyLossOnCollision.minMaxState !== 0 || collision.m_EnergyLossOnCollision.scalar !== 1)))))
        throw new Error('Unsupported Local particle circle collision');
      supportedModules.add('CollisionModule');
    }
    const force = s.ForceModule;
    this.forceEnabled = force.enabled && !axes.every(axis => zeroCurve(force[axis]));
    const randomizedWorldEdgeForce = spineEvent && !this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.type === 12 && force.randomizePerFrame === true && force.inWorldSpace === true
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D && !s.VelocityModule.enabled && !s.NoiseModule.enabled
      && axes.every(axis => force[axis]?.minMaxState === 3
        && Number.isFinite(force[axis]!.scalar) && Number.isFinite(force[axis]!.minScalar));
    const worldAlignedCircleForce = worldAlignedBurst && !this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.enabled && s.ShapeModule.type === 10 && s.ShapeModule.arc.mode === 0
      && !s.InitialModule.size3D && !s.InitialModule.rotation3D && !s.VelocityModule.enabled && !s.NoiseModule.enabled
      && !force.inWorldSpace && force.randomizePerFrame === false && zeroCurve(force.x) && zeroCurve(force.z)
      && force.y?.minMaxState === 3 && Number.isFinite(force.y.minScalar) && Number.isFinite(force.y.scalar);
    if (force.enabled && (!this.forceEnabled || randomizedWorldEdgeForce || worldAlignedCircleForce || ((spineEvent || this.externalLocalRate) && (s.scalingMode === 0 || this.worldShapeOnlyRectangle) && force.randomizePerFrame === false
      && typeof force.inWorldSpace === 'boolean' && (!this.local || !force.inWorldSpace)
      && axes.every(axis => force[axis] && [0, 1, 2, 3].includes(force[axis]!.minMaxState)))))
      supportedModules.add('ForceModule');
    if (this.particleTrail || this.worldParticleRibbon) supportedModules.add('TrailModule');
    for (const [name, module] of Object.entries(s)) if (name.endsWith('Module') && module && typeof module === 'object'
      && 'enabled' in module && module.enabled && !supportedModules.has(name))
      throw new Error(`Unsupported circle particle module ${name}`);
    const ownTransformScale = (this.local && s.scalingMode === 1) || this.worldEdgeBirthParent;
    const circleEuler = s.ShapeModule.m_Rotation;
    const tiltedBoxDragCircle = spineWorldCircle && sphereDrag?.source.parameters.m_Shape === 3
      && axes.every(axis => Number.isFinite(circleEuler[axis]));
    const planarCircle = spineWorldCircle && ((circleEuler.y === 0 && (circleEuler.x === 0 || Math.abs(circleEuler.x) === 180))
      || (circleEuler.x === 0 && Math.abs(circleEuler.y) === 180 && !s.ShapeModule.sphericalDirectionAmount));
    const tiltedCircleBurst = burstSpread && (worldMixedCircleRampBurst || isTiltedWorldCircleBurst(s) || (spineEvent && hasLocalTiltedCircleBurst(s))
      || (this.randomCircleBurstSpread && tiltedCircleWithJitter));
    const rotatedSphericalCircle = spineWorldCircle && s.scalingMode === 0 && !s.looping && circleEuler.x === 0
      && Math.abs(circleEuler.y) === 180 && circleEuler.z === 0 && s.ShapeModule.sphericalDirectionAmount === 1
      && s.ShapeModule.m_Scale.x > 0 && s.ShapeModule.m_Scale.y === s.ShapeModule.m_Scale.x
      && s.ShapeModule.m_Scale.z === s.ShapeModule.m_Scale.x;
    const radialShapeDirection = (planarCircle || rotatedSphericalCircle || this.radialCircleSpriteBurst) && s.ShapeModule.sphericalDirectionAmount === 1
      && axes.every(axis => s.ShapeModule.m_Position[axis] === 0);
    // A Rectangle can retain its radial birth direction with zero start
    // speed. The authored velocity supplies motion and the renderer does not
    // align the particle to that birth direction.
    const zeroSpeedRadialRectangle = spineEvent && rectangle && !this.local && s.scalingMode === 0 && !s.looping
      && s.ShapeModule.sphericalDirectionAmount === 1 && !s.ShapeModule.alignToDirection
      && !s.ShapeModule.randomDirectionAmount && !s.ShapeModule.randomPositionAmount
      && !s.InitialModule.rotation3D && zeroCurve(s.InitialModule.startSpeed) === true;
    const speedRotation = s.RotationBySpeedModule;
    if (speedRotation?.enabled && !this.localCircleSpeedAtlas && !worldPaperDistance && !this.worldCircleAxisSpeedViewBurst && !(spineEvent && hasLocalCircleAxisSpeedRotation(s))
      && ((!spineEvent && !viewBillboard && !this.worldCircleMeshRotation && !this.localCircleMeshRotation) || s.InitialModule.rotation3D || speedRotation.separateAxes
      || (speedRotation.curve.minMaxState !== 0 && !this.worldConeVolumeOrbit) || !Number.isFinite(speedRotation.curve.scalar)))
      throw new Error('Unsupported speed-based particle rotation');
    const emitterOrigin = !s.ShapeModule.enabled && (((spineEvent || distanceEmission)
      && s.scalingMode === 0 && (!s.InitialModule.rotation3D || this.worldOriginDistanceStream || originDistanceAxisSprite)) || (viewBillboard && !this.local)
      || (this.local && (spineEvent || externalLocal) && zeroCurve(s.InitialModule.startSpeed)));
    if ((!this.local && s.moveWithTransform !== 1)
      || (s.scalingMode !== 0 && !ownTransformScale && !this.shapeOnlyScaling && !this.distanceShapeScaling
        && !this.worldShapeOnlyRectangle && !this.worldShapeOnlyEdge && !this.worldShapeOnlyVelocityMesh && !this.worldShapeOnlyStretch && !this.worldShapeOnlyMediumCircle) || (s.prewarm && !this.externalLocalRate
        && !this.worldViewPaperMesh && !this.localLoopingCone && !this.worldPrewarmedDissolve && !this.worldOriginDistanceStream && !this.prewarmedCircleDistance)
      || (s.looping && !this.externalLoopingBoxBillboard && !this.externalLoopingCircleMesh && ((!this.local && !distanceEmission && !loopingSpineCircle && !loopingWorldConeVolume && !loopingShapeOnlyCone && !this.loopingPlanarEdge) || !(s.lengthInSec > 0)
        || (!this.repeatBursts && s.EmissionModule.m_Bursts.some(
          burst => burst.countCurve.minMaxState !== 0 || burst.countCurve.scalar !== 0))))
      || (!s.ShapeModule.enabled && !emitterOrigin)
      || (s.ShapeModule.type !== 10 && !rectangle && !cone && !coneVolume && !sphere && !box && !edge && !localDonut && !emitterOrigin && !this.meshEdgeEmitter)
      || (cone && ((!validConeScale && !this.localLoopingCone) || !(s.ShapeModule.angle! >= 0 && s.ShapeModule.angle! < 90)
        || axes.some(axis => !Number.isFinite(s.ShapeModule.m_Rotation[axis]))))
      || (s.ShapeModule.radius.mode && s.ShapeModule.type !== 10 && !this.localViewEdgeMesh && !this.worldEdgeBurstSpread && !this.edgeRadiusSpeed) || (arc.mode !== 0 && !burstSpread && !(rectangle && worldPlanarStretchAtlas) && !hemisphereBurst && !pingPongCone && !this.localCircleArcStream && !this.worldCircleArcSweep && !this.meshEdgeEmitter && !this.localLoopingCone
        && !this.localEdgeAxisStretch
        && !(this.worldEdgeBurstSpread && (this.worldDebrisStretchBurst || hasWorldDissolveFlameBurst(s, 12)))
        && !((this.randomShapeModifiers || this.tumblingViewAtlas && this.edgePositionJitter) && arc.mode === 3 && arc.spread === 0))
      // Circle uses radius thickness and arc spread; radius spread is for SingleSidedEdge.
      || (s.ShapeModule.radius.spread && !(this.localCirclePaperMeshAtlas && hasLocalCirclePaperOrbit(s)
        && s.ShapeModule.radius.spread === 1)) || s.ShapeModule.arc.spread < 0 || s.ShapeModule.arc.spread > 1
      || (s.ShapeModule.randomDirectionAmount && !this.randomCircleDirection && !this.randomShapeModifiers && !this.coneRandomDirection)
      || (s.ShapeModule.sphericalDirectionAmount && !radialShapeDirection && !zeroSpeedRadialRectangle && !radialRectangleBursts
        && !localMeshEdge && !localSphericalCircleDebris && !(this.randomShapeModifiers && s.ShapeModule.type === 12))
      || (s.ShapeModule.randomPositionAmount && !this.randomShapeModifiers && !this.circlePositionJitter && !this.edgePositionJitter && !this.localConeVolumeJitter && !this.worldConePositionJitter)
      || (s.ShapeModule.alignToDirection
        && !(rectangle && zeroCurve(s.InitialModule.startSpeed) && axes.every(axis => s.ShapeModule.m_Rotation[axis] === 0)))
      || s.ShapeModule.radiusThickness < 0 || s.ShapeModule.radiusThickness > 1
      || (!emitterOrigin && !cone && !flatConeVolume && !loopingWorldConeVolume && !this.worldConeVolumeOrbit && !this.localConeVolumeJitter && !this.localLoopingCone && !worldAlignedBurst && !planarCircle && !tiltedCircleBurst && !tiltedMediumCircle && !tiltedBoxDragCircle && !rotatedSphericalCircle && !this.worldRotatedSphereDistanceAtlas && !box && !dualCustomEdge && !this.edgeRadiusSpeed && !this.meshEdgeEmitter && !this.cylinderForce && !randomMediumRectangle && !flatEdgeAtlas
        && !(this.localCircleSpriteMesh && axes.every(axis => Number.isFinite(circleEuler[axis]))) && (circleEuler.x || circleEuler.y))
      || !Number.isFinite(s.ShapeModule.m_Rotation.z)
      || (size3D && !constantSize3D && !externalSize3D && !this.separateStartSize)
      || (s.InitialModule.rotation3D && !worldRotation3D && !viewRotation3D && !zeroRotation3D && !meshRotation3D
        && !this.worldEdgeMeshRotation && !this.tumblingViewAtlas && !this.worldCircleAxisSpeedViewBurst)
      || !Number.isFinite(s.InitialModule.randomizeRotationDirection) || s.InitialModule.randomizeRotationDirection < 0
      || s.InitialModule.randomizeRotationDirection > 1
      || (![0, 3].includes(s.InitialModule.gravityModifier.minMaxState)
        && !((spineEvent || (worldAlignedBurst && !s.looping) || (this.local && viewBillboard))
          && s.lengthInSec > 0 && [1, 2].includes(s.InitialModule.gravityModifier.minMaxState)))
      || s.InitialModule.gravitySource
      || (s.RotationModule.enabled && (s.RotationModule.separateAxes
        ? !s.RotationModule.x || !s.RotationModule.y || (!this.local && !this.worldAxisRotation && !this.worldViewMeshDrift && !this.worldOriginDistanceStream
          && !this.tumblingViewAtlas
          && !this.radialCircleSpriteBurst && ![s.RotationModule.x, s.RotationModule.y, s.RotationModule.curve]
          .every(rotation => (viewRotation3D && [0, 3].includes(rotation.minMaxState))
            || (this.worldEdgeMeshRotation && [0, 1, 3].includes(rotation.minMaxState))
            || ((worldRotation3D || worldAlignedBurst) && rotation.minMaxState === 2)
            || (worldViewCircleRotation && rotation.minMaxState === 3)))
        : ![0, 1, 3].includes(s.RotationModule.curve.minMaxState) && !((distanceEmission || worldAlignedBurst || externalLocal || externalEmission
          || localCircleRotationBurst || localLoopNoise || this.localWorldBurstAtlas || this.worldDissolvingIceBurst || this.externalLoopingBoxBillboard || (spineEvent && (hasWorldLifetimeRotationCurves(s) || hasWorldDebrisAtlas(s) || hasWorldLoopingCircleSpriteDebris(s)
            || hasLocalCircleLifetimeRotationGrid(s) || hasLocalEdgeLifetimeRotationCurves(s))))
          && s.RotationModule.curve.minMaxState === 2)))
      || (limit.enabled && limit.separateAxis && !localAxisLimits && !this.worldPlanarRectangleOrbit)
      || (s.SizeModule.separateAxes && ((!spineEvent && !this.local) || !s.SizeModule.y || !s.SizeModule.z))
      || (s.ClampVelocityModule.enabled && drag.scalar !== 0 && !constantDrag && !spineDrag && !edgeDrag
        && !(this.local && [1, 2, 3].includes(drag.minMaxState) && !multiplyDragByParticleSize && multiplyDragByParticleVelocity))
      || (s.CustomDataModule.mode0 !== 1 && !this.worldFlatConeMesh && !this.worldConeXYZMesh) || (s.CustomDataModule.mode1 !== 0
        && !localRampSpriteMesh && !localFullMeshStream && !this.worldStaticMeshStream && !worldDualCustom && !compactRampCustom2
        && !this.worldCircleLocalStreamXYZ && !this.worldDissolvingIceMesh && !this.worldHalfCircleRadialSmoke && !this.localWorldAtlasMesh)
      || (s.CustomDataModule.vectorComponentCount0 !== 2 && !localTiltedSpriteSequence
        && !(spineEvent && hasWorldViewCircleSpriteSequence(s)) && !this.worldFlatConeMesh && !this.worldConeXYZMesh && !rawStream && !circleLeafRawStream && !rectangleRawStream && !fullRampBillboard && !this.worldCustomDataBillboard
        && !localSpriteMesh && !localRampSpriteMesh && !localFullMeshStream && !this.worldStaticMeshStream && !hemisphereTrail && !localCircleTrail && !localCircleNoiseTrail && !this.worldFlatCircleTrail && !this.worldEdgeRangeTrail && !localCircleRotationBurst && !this.worldViewMeshXYZ && !this.worldEdgeLocalStream && !this.worldCircleLocalStreamXYZ && !this.worldOriginDistanceStream
        && !this.worldCircleMeshAtlas && !this.worldViewPaperMesh && !worldMixedCircleRampBurst
        && !(spineEvent && hasWorldEdgeRampBursts(s)) && !worldHalfAtlasAxes && !this.worldHalfCircleRadialSmoke && !this.localWorldAtlasMesh)
      || (rateMode !== 0 && !this.randomTimeRate && !(spineEvent && rateMode === 1 && s.lengthInSec > 0))
      || !Number.isFinite(emissionRate) || emissionRate < 0
      || (!this.local && !spineEvent && worldMode !== 'view-billboard' && emissionRate !== 0)
      || (s.EmissionModule.rateOverDistance.minMaxState !== 0 && !this.curveDistanceRate)
      || (!externalEmission && !externalLocal && !distanceEmission && !manualWorldBirth && s.EmissionModule.rateOverDistance.scalar)
      || (distanceEmission && ((this.local && !localDistanceBursts) || !(s.EmissionModule.rateOverDistance.scalar > 0)
        || !Number.isFinite(s.EmissionModule.rateOverDistance.scalar)
        || (!this.distanceShapeScaling && !spineDistanceBursts && !localDistanceBursts && s.EmissionModule.m_Bursts.length !== 0)))
      || (externalEmission && (this.local || s.looping))
      || (externalLocal && (!this.local || (s.looping && !this.externalLocalRate) || s.scalingMode !== 0 || (!emitterOrigin && !rectangle && !box && s.ShapeModule.type !== 10)))
      || (!externalLocal && !externalEmission && !pingPongCone && s.EmissionModule.m_Bursts.some(b => b.probability !== 1
        || (b.cycleCount !== 1 && !(b.repeatInterval > 0)) || (b.countCurve.minMaxState !== 0
        && !(spineEvent && (hasRepeatingBurstCountCurve(s, b, this.localMeshAtlas) || isUnboundedWorldCurveBurst(s, b)))
        && !(b.countCurve.minMaxState === 3
          && (((this.local || spineEvent) && !s.looping && b.cycleCount === 1)
            || ((this.local || worldAlignedBurst || spineEvent) && b.time === 0 && b.cycleCount === 1)
            || (cone && b.countCurve.minScalar === b.countCurve.scalar)
            || (this.local && this.repeatBursts) || localRectangleAxisSize || (spineEvent && hasWorldEdgeNullForceBursts(s)) || (viewBillboard && hasLocalCircleRepeatedRangeBillboard(s))
            || isUnboundedRangeBurst(s, b) || this.externalLoopingCircleMesh || this.externalLoopingBoxBillboard
            || (spineEvent && explicitWorldBursts && hasExternallyEmittedWorldBoxAtlas(s))
            || (this.worldOrbitY && b.repeatInterval > 0)
            || (hemisphereTrail && b.time === 0 && b.cycleCount === 0 && b.repeatInterval > 0)
            || (this.worldShapeOnlyRectangle && b.cycleCount === 0 && b.repeatInterval > 0)
            || (randomMediumRectangle && b.time === 0 && Number.isSafeInteger(b.cycleCount) && b.cycleCount > 1
              && b.repeatInterval > 0 && Number.isFinite(b.repeatInterval))
            || (maskedExternalRectangle && b.time === 0 && b.cycleCount === 3 && b.repeatInterval === f(.1))
            || (this.randomShapeModifiers && b.time === 0 && b.cycleCount === 0 && b.repeatInterval > 0)
            || (spineEvent && !s.looping && (s.ShapeModule.type === 10 || this.worldShapeOnlyEdge || this.localBoxSpriteMesh || worldBoxBillboardBursts || radialRectangleBursts || hasWorldViewRepeatedAtlas(s))
              && b.cycleCount > 1
              && b.repeatInterval > 0))
          && Number.isInteger(b.countCurve.minScalar) && Number.isInteger(b.countCurve.scalar)
          && b.countCurve.minScalar >= 0 && b.countCurve.scalar >= 0)))))
      throw new Error('Particle source exceeds the supported shape or module branch');
    this.initial = [0, 1, 2, 3].map(lane => new Random(seed, lane));
    this.shape = [0, 1, 2, 3].map(lane => new Random(seed, lane));
    if (this.forceEnabled && s.ForceModule.randomizePerFrame)
      this.forceRandom = [0, 1, 2, 3].map(lane => new Random(seed, lane));
    this.emissionRandom = new Random(seed);
    this.nextCycles = s.EmissionModule.m_Bursts.map(() => 0);
  }
  snapshot(): readonly CharacterWorldParticle[] { return this.particles; }
  setDistanceOrigin(emitter: ArrayLike<number>): void {
    this.validateStep(0, emitter, this.source.simulationSpeed);
    if (!this.distanceEmission) throw new Error('Particle system has no distance emitter');
    this.distanceEmitter = [emitter[12], emitter[13], emitter[14]];
  }
  emitWorldAt(position: readonly [number, number, number], emitter: ArrayLike<number>, count: number,
    shapeRotation?: readonly [number, number, number, number]): void {
    // The shape-only circle can start its own burst and receive authored FXM bursts in later phases.
    if (this.worldMode !== 'external' && !this.explicitWorldBursts && !(this.worldShapeOnlyMediumCircle && shapeRotation))
      throw new Error('Particle system does not accept external world emission');
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid external particle count');
    const transform = Array.from(emitter);
    transform.splice(12, 3, ...position);
    this.validateStep(0, transform, this.source.simulationSpeed);
    const rotation = shapeRotation && characterEffectTrs([0, 0, 0], shapeRotation, [1, 1, 1]);
    this.emit(Math.min(count, this.source.InitialModule.maxNumParticles - this.particles.length), 0, transform,
      undefined, undefined, rotation);
  }
  emitLocalAt(position: readonly [number, number, number], shapeRotation: readonly [number, number, number, number], count: number): void {
    if (this.worldMode !== 'external-local') throw new Error('Particle system does not accept external local emission');
    if (!Number.isSafeInteger(count) || count < 0 || ![...position, ...shapeRotation].every(Number.isFinite))
      throw new Error('Invalid external local particle burst');
    const rotation = characterEffectTrs([0, 0, 0], shapeRotation, [1, 1, 1]);
    this.emit(Math.min(count, this.source.InitialModule.maxNumParticles - this.particles.length), 0, identity,
      undefined, axis => position[axis], rotation);
  }
  emitBirthWorldAt(position: readonly [number, number, number], emitter: ArrayLike<number>, age: number): void {
    if (!this.manualWorldBirth || !Number.isFinite(age) || age < 0) throw new Error('Invalid original World Birth emission');
    const matrix = Array.from(emitter);
    matrix.splice(12, 3, ...position);
    this.validateStep(0, matrix, this.source.simulationSpeed);
    this.emit(Math.min(1, this.source.InitialModule.maxNumParticles - this.particles.length), age, matrix);
  }
  get time(): number { return this.playbackTime; }
  get emitting(): boolean { return !this.emissionStopped && (this.source.looping || this.playbackTime < this.source.lengthInSec); }
  get stopped(): boolean { return !this.emitting && !this.particles.length && !this.particleTrail?.alive; }
  get trailsAlive(): boolean { return this.particleTrail?.alive ?? false; }
  trailGeometry(texture: string, scale: number, worldToCamera?: readonly number[]) {
    if (!this.worldParticleRibbon) return this.particleTrail?.geometry(texture, scale);
    if (!worldToCamera) throw new Error('Particle ribbon needs its viewer camera');
    return buildCharacterParticleRibbon(this.source.TrailModule!, this.particles, particle => this.renderAppearance(particle),
      texture, scale, worldToCamera);
  }
  setWorldTrailUnitScale(scale: number) {
    if ((!this.worldEdgeRangeTrail && (!this.source.TrailModule?.worldSpace || !this.local)) || !(scale > 0) || !Number.isFinite(scale))
      throw new Error('Invalid World particle trail unit conversion');
    this.worldTrailUnitScale = scale;
  }
  /** Original Stop(true, StopEmitting) preserves particles and the time cursor;
   * natural simulation stops only when the remaining packed particles expire. */
  stopEmitting(): void { this.emissionStopped = true; }
  resumeEmitting(): void { this.emissionStopped = false; }
  /** Original GameObject deactivation clears live particles immediately but
   * preserves the public time cursor and random lanes (native 1 Hz END trace).
   * Reactivation/reuse is a separate guarded lifecycle. */
  clearOnDisable(): void { this.particles = []; this.particleTrail?.clear(); this.emissionStopped = true; }
  randomState() { return { initial: this.initial.map(r => r.snapshot()), shape: this.shape.map(r => r.snapshot()) }; }
  forceRandomState() {
    return (this.forceRandom ?? [0, 1, 2, 3].map(lane => new Random(this.seed, lane))).map(random => random.snapshot());
  }

  /** GetCurrentSize3D/GetCurrentColor API branch, whose input is the public
   * Particle lifetime pair rather than the internal percentage-age array. */
  currentAppearance(p: CharacterWorldParticle) {
    const age = p.startLifetime ? Math.max(0, f(f(p.startLifetime - p.remainingLifetime) / p.startLifetime)) : 0;
    return this.appearanceAt(p, age);
  }
  renderAppearance(p: CharacterWorldParticle) {
    const age = Math.max(0, f(p.agePercent * f(.01))), s = this.source;
    const scale = this.sizeFactorAt(age, p.randomSeed);
    const size = { x: f(p.startSize3D.x * scale),
      y: f(p.startSize3D.y * (s.SizeModule.separateAxes ? this.sizeFactorAt(age, p.randomSeed, 'y') : scale)),
      z: f(p.startSize3D.z * (s.SizeModule.separateAxes ? this.sizeFactorAt(age, p.randomSeed, 'z') : scale)) };
    if (p.noiseSizeFactor !== undefined) for (const axis of axes) size[axis] = f(size[axis] * p.noiseSizeFactor);
    const color = { ...p.startColor };
    if (!s.ColorModule.enabled) return { size, color };
    const factor = s.ColorModule.gradient.minMaxState === 3
      ? characterParticleTwoGradientColor(s.ColorModule.gradient, age, p.randomSeed, true)
      : characterParticleRenderGradient(s.ColorModule.gradient.maxGradient, age);
    // Native SIMD Color32 product: ((a*b+128) + ((a*b+128)>>8))>>8.
    for (const key of ['r', 'g', 'b', 'a'] as const) {
      const product = color[key] * factor[key] + 128;
      color[key] = (product + (product >> 8)) >> 8;
    }
    return { size, color };
  }
  /** World billboards face the viewer. Local particles can also orient their source mesh along velocity. */
  mesh(renderer: CharacterWorldParticleRenderer, lossyScale: readonly number[], worldToCamera?: readonly number[],
    localToWorld?: ArrayLike<number>, sourceMesh?: ParticleMesh, viewWidth = Infinity, sprite?: CharacterWorldParticleSprite) {
    if (this.worldMaskedRateMesh) {
      if (!isWorldMaskedRectangleLocalMesh(this.source, renderer) || !sourceMesh || !localToWorld
        || lossyScale.length !== 3 || lossyScale.some(value => !(value > 0) || !Number.isFinite(value)))
        throw new Error('Unsupported original masked Rectangle Local mesh');
      return this.localStreamMesh(sourceMesh, localToWorld);
    }
    if (this.worldViewPaperMesh) {
      if (!isWorldViewPaperMesh(this.source, renderer) || !sourceMesh || worldToCamera?.length !== 16
        || worldToCamera.some(value => !Number.isFinite(value)) || lossyScale.length !== 3
        || lossyScale.some(value => !(value > 0) || !Number.isFinite(value)) || (this.local && !localToWorld))
        throw new Error('Invalid original View paper mesh geometry');
      return this.worldRotatingMesh(sourceMesh, lossyScale, worldToCamera, renderer.m_SortMode, false, this.local ? localToWorld : undefined);
    }
    if (this.localViewEdgeMesh) {
      if (!isLocalViewEdgeMesh(this.source, renderer) || !sourceMesh || !worldToCamera || !localToWorld
        || worldToCamera.length !== 16 || worldToCamera.some(value => !Number.isFinite(value))
        || lossyScale.length !== 3 || lossyScale.some(value => !(value > 0) || !Number.isFinite(value)))
        throw new Error('Unsupported Local View Edge mesh geometry');
      return this.localViewMesh(sourceMesh, localToWorld, lossyScale, worldToCamera);
    }
    if (this.worldFlatConeMesh || this.worldConeXYZMesh) {
      if (renderer.m_RenderMode !== 4 || renderer.m_RenderAlignment !== 1 || renderer.m_SortMode !== 1
        || !renderer.m_AllowRoll || renderer.m_ApplyActiveColorSpace || renderer.m_UseCustomVertexStreams
        || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== .5
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis])
        || !sourceMesh || worldToCamera?.length !== 16 || worldToCamera.some(value => !Number.isFinite(value))
        || lossyScale.length !== 3 || lossyScale[2] !== 0 || lossyScale.slice(0, 2).some(value => !(value > 0) || !Number.isFinite(value)))
        throw new Error('Unsupported World-aligned flat-cone particle mesh');
      return this.worldRotatingMesh(sourceMesh, lossyScale, worldToCamera, renderer.m_SortMode, true);
    }
    if (this.worldDisplacedCircleMesh) {
      if (!isWorldDisplacedCircleMesh(this.source, renderer) || !sourceMesh || worldToCamera?.length !== 16
        || worldToCamera.some(value => !Number.isFinite(value)) || lossyScale.length !== 3
        || lossyScale.some(value => !Number.isFinite(value) || value <= 0))
        throw new Error('Unsupported View-aligned displaced Circle mesh');
      return this.worldRotatingMesh(sourceMesh, lossyScale, worldToCamera, renderer.m_SortMode, false, undefined, renderer.m_Pivot);
    }
    if (this.worldViewMeshXYZ) {
      if (!isWorldParticleRotationMesh(this.source, renderer) || !sourceMesh || !worldToCamera
        || worldToCamera.length !== 16 || worldToCamera.some(value => !Number.isFinite(value))
        || lossyScale.length !== 3 || lossyScale.some((value, axis) =>
          !Number.isFinite(value) || (this.worldViewMeshDrift && axis === 2 ? value < 0 : value <= 0)))
        throw new Error('Unsupported World View XYZ mesh geometry');
      const forceSprite = isWorldForceSpriteViewMesh(this.source, renderer);
      if (forceSprite && (!sprite || sprite.frameRects || sprite.uvRect.some((value, index) => value !== [0, 0, 1, 1][index])))
        throw new Error('Missing original single full-texture mesh sprite');
      const result = this.worldRotatingMesh(sourceMesh, lossyScale, worldToCamera, renderer.m_SortMode, renderer.m_RenderAlignment === 1);
      return forceSprite ? { ...result, texture: sprite!.texture } : result;
    }
    if (this.worldStaticMeshStream && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2) {
      if (!sourceMesh || !localToWorld || !renderer.m_AllowRoll || !renderer.m_UseCustomVertexStreams
        || renderer.m_VertexStreams.join(',') !== localMeshStreamLayout || renderer.m_SortMode !== 1
        || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== .5
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis])
        || lossyScale.length !== 3 || lossyScale.some(scale => !(scale > 0) || !Number.isFinite(scale)))
        throw new Error('Unsupported stationary World full-stream Mesh');
      return this.worldStaticStreamMesh(sourceMesh, localToWorld);
    }
    if (this.localWorldAtlasMesh) {
      if (!sourceMesh || !localToWorld || !worldToCamera || renderer.m_RenderMode !== 4 || renderer.m_RenderAlignment !== 1
        || renderer.m_AllowRoll || renderer.m_ApplyActiveColorSpace || renderer.m_SortMode !== 1
        || !renderer.m_UseCustomVertexStreams || renderer.m_VertexStreams.join(',') !== '0,3,4,8,21,5,24,34,38'
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis]))
        throw new Error('Unsupported World-aligned Local particle texture sheet');
      return this.localViewMesh(sourceMesh, localToWorld, lossyScale, worldToCamera, true);
    }
    if (this.localWorldCircleOrbit) {
      if (!sourceMesh || !localToWorld || !worldToCamera || renderer.m_RenderMode !== 4 || renderer.m_RenderAlignment !== 1
        || renderer.m_SortMode !== 1 || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== .5
        || !renderer.m_AllowRoll || !renderer.m_ApplyActiveColorSpace || !renderer.m_UseCustomVertexStreams
        || renderer.m_VertexStreams.join(',') !== '0,3,4,32' || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis])
        || lossyScale.some(value => !Number.isFinite(value) || value <= 0))
        throw new Error('Unsupported World-aligned Local circle mesh geometry');
      return this.localViewMesh(sourceMesh, localToWorld, lossyScale, worldToCamera, true);
    }
    if (this.localCircleMeshRotation && renderer.m_RenderAlignment === 2) {
      const uv = this.source.UVModule;
      const meshSource = renderer.m_RenderMode === 4 && !uv.enabled && sourceMesh
        && (renderer.m_VertexStreams.join(',') === localMeshStreamLayout
          || (hasLocalConeXYZCurveMesh(this.source) && renderer.m_VertexStreams.join(',') === '0,3,4,32')) ? sourceMesh : undefined;
      const billboard = renderer.m_RenderMode === 0 && uv.enabled && uv.mode === 0 && uv.timeMode === 0
        && uv.tilesX === 2 && uv.tilesY === 2 && uv.animationType === 0 && uv.cycles === 1
        && zeroCurve(uv.frameOverTime) && zeroCurve(uv.startFrame) && !uv.flipU && !uv.flipV
        && renderer.m_VertexStreams.join(',') === '0,3,4,32';
      if ((!meshSource && !billboard) || !localToWorld || !renderer.m_AllowRoll || !renderer.m_UseCustomVertexStreams
        || renderer.m_SortMode !== 1 || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== .5
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis]))
        throw new Error('Unsupported Local Circle scalar-rotation geometry');
      const quad = { positions: billboardCorners.map(([x, y]) => [x * .5, y * .5, 0]),
        uv: [[0, 1], [.5, 1], [.5, .5], [0, .5]], indices: [0, 1, 2, 0, 2, 3] };
      return this.localStreamMesh(meshSource ?? quad, localToWorld);
    }
    if (this.localCircleSpriteMesh && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2) {
      if (!sourceMesh || !localToWorld || !sprite || sprite.frameRects || !renderer.m_AllowRoll
        || !renderer.m_UseCustomVertexStreams || renderer.m_VertexStreams.join(',') !== '0,3,4,32'
        || renderer.m_SortMode !== 1 || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== 1
        || renderer.m_ApplyActiveColorSpace || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis])
        || Array.from(localToWorld).some(value => !Number.isFinite(value)))
        throw new Error('Unsupported Local Circle Sprite mesh geometry');
      return this.localStreamMesh(sourceMesh, localToWorld, sprite);
    }
    if (this.worldCircleMeshAtlas) {
      if (!isWorldCircleMeshAtlas(this.source, renderer) || !sourceMesh || !localToWorld
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis]) || lossyScale.length !== 3
        || lossyScale.some((value, axis) => !Number.isFinite(value) || (axis === 2 ? value < 0 : value <= 0)))
        throw new Error('Unsupported World Local-aligned circle mesh texture sheet');
      return this.worldEdgeMesh(sourceMesh, localToWorld, lossyScale, true, false);
    }
    if (this.worldOriginDistanceStream) {
      if (!isWorldOriginDistanceStreamMesh(this.source, renderer) || !sourceMesh || !localToWorld
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis]) || lossyScale.length !== 3
        || lossyScale.some(scale => !Number.isFinite(scale) || scale < 0) || lossyScale.filter(scale => scale > 0).length < 2)
        throw new Error('Unsupported World origin distance stream mesh');
      return this.worldEdgeMesh(sourceMesh, localToWorld, lossyScale, true, false);
    }
    if ((this.worldCircleLocalStreamXYZ || this.worldEdgeMeshRotation || (this.worldCircleMeshRotation && !this.source.UVModule.enabled))
      && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2) {
      if (!sourceMesh || !localToWorld || !renderer.m_AllowRoll || !renderer.m_UseCustomVertexStreams
        || renderer.m_VertexStreams.join(',') !== (this.worldCircleMeshRotation || this.worldEdgeLocalStream || this.worldCircleLocalStreamXYZ ? localMeshStreamLayout : '0,3,4,32')
        || renderer.m_SortMode !== (this.worldEdgeLocalStream || this.worldCircleLocalStreamXYZ ? 3 : 1)
        || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== .5
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis])
        || lossyScale.length !== 3 || lossyScale.some((scale, axis) => (!(scale > 0)
          && !((this.worldCircleMeshRotation || this.worldEdgeLocalStream || this.worldCircleLocalStreamXYZ) && axis === 2 && scale === 0)) || !Number.isFinite(scale)))
        throw new Error('Unsupported World Local-aligned Edge mesh');
      return this.worldEdgeMesh(sourceMesh, localToWorld, lossyScale, this.worldEdgeLocalStream || this.worldCircleLocalStreamXYZ);
    }
    if (this.localCirclePaperMeshAtlas && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2) {
      if (!sourceMesh || !localToWorld || !renderer.m_AllowRoll || !renderer.m_UseCustomVertexStreams
        || renderer.m_VertexStreams.join(',') !== localMeshStreamLayout || renderer.m_SortMode !== 1
        || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== 10 || !renderer.m_ApplyActiveColorSpace
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis]))
        throw new Error('Unsupported Local Circle mesh texture sheet renderer');
      return this.localStreamMesh(sourceMesh, localToWorld);
    }
    if (this.localMeshAtlas && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2) {
      if (!sourceMesh || !localToWorld || renderer.m_AllowRoll || !renderer.m_UseCustomVertexStreams
        || renderer.m_VertexStreams.join(',') !== localMeshStreamLayout || renderer.m_SortMode !== 1
        || renderer.m_MinParticleSize !== 0 || renderer.m_MaxParticleSize !== 5 || renderer.m_ApplyActiveColorSpace
        || renderer.m_Flip.x !== 0 || renderer.m_Flip.z !== 0 || ![0, .5].includes(renderer.m_Flip.y)
        || axes.some(axis => renderer.m_Pivot[axis]))
        throw new Error('Unsupported Local mesh texture sheet streams');
      return this.localStreamMesh(sourceMesh, localToWorld, undefined, undefined, renderer.m_Flip.y);
    }
    if (this.localOriginDissolve && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2) {
      if (!sourceMesh || !localToWorld || !renderer.m_AllowRoll || renderer.m_ApplyActiveColorSpace
        || !renderer.m_UseCustomVertexStreams || renderer.m_VertexStreams.join(',') !== localMeshStreamLayout
        || renderer.m_SortMode !== 1 || renderer.m_MaxParticleSize !== .5 || renderer.m_MinParticleSize !== 0
        || axes.some(axis => renderer.m_Flip[axis] || renderer.m_Pivot[axis]))
        throw new Error('Unsupported Local origin dissolve mesh');
      return this.localStreamMesh(sourceMesh, localToWorld);
    }
    if (renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 2) {
      const source = this.source;
      const rampMesh = source.CustomDataModule.vectorComponentCount0 === 4
        && source.CustomDataModule.mode1 === 1 && source.CustomDataModule.vectorComponentCount1 === 1;
      const spriteMesh = (source.CustomDataModule.vectorComponentCount0 === 1 || rampMesh) && source.UVModule.enabled
        && source.UVModule.mode === 1 && source.UVModule.sprites?.length === 1 && !!sprite
        && !sprite.frameRects && zeroCurve(source.UVModule.frameOverTime) && zeroCurve(source.UVModule.startFrame)
        && source.UVModule.timeMode === 0 && source.UVModule.cycles === 1 && !source.UVModule.flipU && !source.UVModule.flipV;
      if (this.worldMode !== 'spine-event' || !this.local || source.scalingMode !== 0 || (source.ShapeModule.enabled && !this.localSphereStreamMesh && !this.localCircleArcStream)
        || (source.UVModule.enabled && !spriteMesh) || !zeroCurve(source.InitialModule.startSpeed) || !sourceMesh || !localToWorld
        || !renderer.m_AllowRoll || !renderer.m_UseCustomVertexStreams
        || renderer.m_VertexStreams.join(',') !== (spriteMesh ? rampMesh ? '0,3,4,34,35' : '0,3,4,31' : localMeshStreamLayout)
        || renderer.m_SortMode !== (this.localCircleArcStream?3:1) || renderer.m_MinParticleSize !== 0
        || (spriteMesh ? ![.5, 1, 2].includes(renderer.m_MaxParticleSize) : renderer.m_MaxParticleSize !== .5)
        || axes.some(axis => renderer.m_Flip[axis]
          || (rampMesh ? !Number.isFinite(renderer.m_Pivot[axis]) : renderer.m_Pivot[axis])))
        throw new Error('Unsupported Local particle mesh streams');
      return this.localStreamMesh(sourceMesh, localToWorld, spriteMesh ? sprite : undefined, rampMesh ? renderer.m_Pivot : undefined, 0, this.localCircleArcStream?3:1);
    }
    const uv = this.source.UVModule;
    const externalWorld = this.worldMode === 'external';
    const worldAlignedBurst = this.worldMode === 'world-aligned-burst';
    const forceRectangleRoll = this.worldMode === 'spine-event' && hasWorldForceRandomRectangle(this.source)
      && !!localToWorld && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10;
    const facingForceLeaf = this.worldMode === 'spine-event'
      && (isWorldFacingForceLeaf(this.source, renderer) || isWorldFacingRotationLeaf(this.source, renderer));
    const facingSizedCircle = facingForceLeaf && this.separateStartSize && hasWorldFacingSizedCircleSource(this.source);
    const facing = !this.local && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 3
      && renderer.m_AllowRoll && (renderer.m_MaxParticleSize === .5 || facingForceLeaf) && !!worldToCamera;
    const streamLayout = renderer.m_VertexStreams.join(',') === '0,3,4,8,21,5,24,34,38';
    // The source NKC material reads position/color/UV0 only. Its distance
    // emitter still serializes the full mesh stream with just Custom1.xy.
    const shapelessStandardStream = this.worldMode === 'spine-event' && !this.local && streamLayout
      && this.source.scalingMode === 0 && !this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10
      && this.source.EmissionModule.rateOverDistance.scalar > 0 && !uv.enabled
      && this.source.CustomDataModule.enabled && this.source.CustomDataModule.mode0 === 1
      && this.source.CustomDataModule.vectorComponentCount0 === 2 && this.source.CustomDataModule.mode1 === 0;
    const originDistanceAxisSprite = this.worldMode === 'spine-event' && !!sprite && !sprite.frameRects
      && isWorldOriginDistanceAxisSprite(this.source, renderer);
    const singleWorldSprite = originDistanceAxisSprite || this.worldMode === 'spine-event' && !this.local && !!sprite && !sprite.frameRects
      && uv.enabled && uv.mode === 1 && uv.sprites?.length === 1 && [10, 12].includes(this.source.ShapeModule.type)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && (renderer.m_MaxParticleSize === 1
        || (this.worldTwoCurveAxes && renderer.m_MaxParticleSize === 10 && !renderer.m_ApplyActiveColorSpace))
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D;
    const rawStream = streamLayout && (this.separateStartSize || this.worldCustomDataBillboard) && !!localToWorld
      && !(renderer.m_MaxParticleSize === 100 && isWorldDualCustomBillboard(this.source, renderer));
    const shapeOnlyEdgeBillboard = (this.worldShapeOnlyEdge || this.worldShapeOnlyMediumCircle) && !!localToWorld
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10;
    const worldSize3D = this.separateStartSize && !this.local && this.worldMode === 'spine-event';
    const burstView = this.explicitWorldBursts && this.source.ShapeModule.type === 10
      && (!this.source.InitialModule.size3D || (renderer.m_RenderMode === 1 && this.separateStartSize))
      && !this.source.InitialModule.rotation3D
      && !this.source.RotationModule.separateAxes && !this.source.RotationBySpeedModule?.enabled
      && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll && renderer.m_SortMode === 1
      && renderer.m_MaxParticleSize === 1;
    const localViewAxisSize = this.worldMode === 'spine-event' && !!localToWorld && isLocalViewEdgeWithAxisSize(this.source, renderer);
    const view = renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0
      && (!this.source.InitialModule.size3D || rawStream || worldSize3D || localViewAxisSize) && !this.shapeOnlyScaling && (!this.local || !!localToWorld);
    const worldViewCircleSpriteSequence = view && this.worldMode === 'spine-event'
      && isWorldViewCircleSpriteSequence(this.source, renderer, sprite);
    // Source World Edge lightsticks use scalar TwoCurves roll and no texture sheet.
    const worldEdgeRollCurves = view && !this.local && this.worldMode === 'spine-event'
      && this.source.scalingMode === 0 && !this.source.looping && this.source.playOnAwake
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 12
      && !this.source.InitialModule.rotation3D && this.source.RotationModule.enabled && !this.source.RotationModule.separateAxes
      && this.source.RotationModule.curve.minMaxState === 2 && !this.source.RotationBySpeedModule?.enabled
      && !this.source.VelocityModule.enabled && !this.source.ForceModule.enabled && !this.source.NoiseModule.enabled
      && !this.source.UVModule.enabled && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
      && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5;
    const loopingEdgeView = view && this.worldMode === 'spine-event' && isWorldPlanarEdgeBurstLoopBillboard(this.source, renderer);
    const localMeshEdgeView = view && this.worldMode === 'spine-event' && !!this.meshEdgeEmitter
      && isLocalMeshEdgePingPongView(this.source, renderer);
    const localOrbitViewAtlas = view && this.worldMode === 'spine-event' && hasLocalCircleYOrbit(this.source)
      && !this.source.playOnAwake && !this.source.ForceModule.enabled && !this.source.NoiseModule.enabled
      && !this.source.RotationBySpeedModule?.enabled && !this.source.RotationModule.separateAxes
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
      && uv.tilesX === 3 && uv.tilesY === 3 && zeroCurve(uv.startFrame) === true
      && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0
      && uv.frameOverTime.scalar >= uv.frameOverTime.minScalar && uv.frameOverTime.scalar <= 1
      && !uv.flipU && !uv.flipV && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && Number.isFinite(renderer.m_Pivot.x) && renderer.m_Pivot.y === 0 && renderer.m_Pivot.z === 0;
    const localRectangleLoop = view && this.worldMode === 'spine-event' && isLocalRectangleLoopBillboard(this.source, renderer);
    const worldViewPivot = view && !this.local && this.worldMode === 'spine-event'
      && this.source.scalingMode === 0 && !this.source.looping && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.rotation3D && !this.source.InitialModule.size3D
      && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
      && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && Number.isFinite(renderer.m_Pivot.y);
    const localConeViewSizeTwo = view && this.local && this.worldMode === 'spine-event'
      && this.source.scalingMode === 0 && !this.source.looping && this.source.playOnAwake
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 4 && this.source.ShapeModule.m_Scale.z === 0
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0
      && uv.tilesX === 3 && uv.tilesY === 3 && uv.frameOverTime.minMaxState === 1
      && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2;
    const localCircleRangeView = view && this.worldMode === 'view-billboard' && hasLocalCircleRepeatedRangeBillboard(this.source)
      && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10;
    const localViewAtlas = view && this.worldMode === 'spine-event' && streamLayout
      && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
      && hasLocalViewAtlasSource(this.source);
    const localCircleDissolveView = view && this.worldMode === 'spine-event' && isLocalCircleDissolveView(this.source, renderer);
    const worldPrewarmedDissolveView = view && this.worldMode === 'spine-event' && isWorldPrewarmedDissolveView(this.source, renderer);
    const gridCustomStream = this.worldGridCustomStream && isWorldGridCustomStreamBillboard(this.source, renderer);
    const rolledLocalBillboard = this.worldMode === 'spine-event' && !!localToWorld
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10 && renderer.m_ApplyActiveColorSpace
      && renderer.m_UseCustomVertexStreams && (uv.enabled ? renderer.m_VertexStreams.join(',') === '0,3,4,32' : streamLayout);
    const circleAxisLeaf = rolledLocalBillboard && hasWorldCircleAxisLeafBurst(this.source);
    const rectangleRoll = rolledLocalBillboard && hasWorldRectangleRolledBurst(this.source);
    const radialSmoke = this.worldHalfCircleRadialSmoke && !!localToWorld && streamLayout
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 100 && renderer.m_ApplyActiveColorSpace;
    const sphereDistanceAtlas = this.worldRotatedSphereDistanceAtlas && isWorldRotatedSphereDistanceAtlas(this.source, renderer);
    const worldLocalStream = this.worldMode === 'spine-event' && !!localToWorld
      && (sphereDistanceAtlas || radialSmoke || ((circleAxisLeaf || rectangleRoll) && streamLayout) || isWorldLocalStreamBillboard(this.source, renderer) || isWorldDualCustomBillboard(this.source, renderer) || gridCustomStream || (this.worldCustomDataBillboard && streamLayout
        && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
        && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10));
    const oldestStream = (this.worldMode === 'spine-event' || this.worldMode === 'path-distance')
      && isOldestStreamBillboard(this.source, renderer);
    const rectangleViewStretch = this.worldMode === 'spine-event' && !!worldToCamera
      && isWorldRectangleAxisViewStretch(this.source, renderer);
    const streamDissolve = rectangleViewStretch || localCircleDissolveView || oldestStream || worldLocalStream
      || (view && (rawStream || (streamLayout && !this.local && this.worldMode === 'spine-event'
      && uv.mode === 0 && (uv.uvChannelMask === 1 || isWorldRectangleViewStreamAtlas(this.source, renderer)))));
    const worldBoxBurstView = view && worldSize3D && isWorldBoxBurstView(this.source, renderer);
    const rectangleViewAxisSize = view && worldSize3D && hasWorldRectangleAxisSizeBurst(this.source)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const repeatedAtlas = view && worldSize3D && isWorldViewRepeatedAtlas(this.source, renderer);
    const wideCircleViewAtlas = view && worldSize3D && renderer.m_MaxParticleSize === 50 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && !renderer.m_ApplyActiveColorSpace
      && (hasWorldTiltedCircleMediumAtlas(this.source) || (this.source.ShapeModule.type === 10
        && this.source.ShapeModule.arc.value === 180 && !this.source.looping && !this.source.playOnAwake
        && this.source.RotationModule.enabled && !this.source.RotationModule.separateAxes
        && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
        && uv.startFrame.minMaxState === 0 && [.25, .75].includes(uv.startFrame.scalar)
        && zeroCurve(uv.frameOverTime) === true));
    const hierarchyScaledViewBurst = view && this.worldMode === 'spine-event' && isHierarchyScaledWorldViewBurst(this.source, renderer);
    const worldCircleAxisSpeedView = view && this.worldCircleAxisSpeedViewBurst
      && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && renderer.m_MaxParticleSize === f(.2) && renderer.m_MinParticleSize === 0
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const worldViewAxisSize = worldCircleAxisSpeedView || hierarchyScaledViewBurst || worldBoxBurstView || rectangleViewAxisSize || repeatedAtlas
      || (view && worldSize3D && isWorldViewAxisSizeBillboard(this.source, renderer))
      || (view && isWorldEmptyCollisionLoopView(this.source, renderer));
    const tumblingView = this.tumblingViewAtlas && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
      && renderer.m_MaxParticleSize === .5 && renderer.m_SortMode === 1;
    const localCircleViewRotationAtlas = view && this.worldMode === 'spine-event' && isLocalCircleViewRotationAtlas(this.source, renderer);
    const debrisForceView = view && this.worldDebrisForceBurst && isWorldDebrisForceView(renderer);
    const worldViewTumblingHalfAtlas = view && this.worldMode === 'spine-event'
      && isTumblingHalfAtlasRenderer(renderer)
      && (hasWorldViewTumblingHalfAtlas(this.source) || hasLoopingWorldTumblingHalfAtlas(this.source));
    const circleAxisSpeedView = view && this.worldMode === 'spine-event' && hasLocalCircleAxisSpeedRotation(this.source)
      && !renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const viewRotation3D = worldCircleAxisSpeedView || circleAxisSpeedView || worldViewTumblingHalfAtlas || debrisForceView || (hierarchyScaledViewBurst && this.worldAxisRotation)
      || (view && this.source.InitialModule.rotation3D
        && ((!this.local && renderer.m_AllowRoll) || tumblingView || localCircleViewRotationAtlas));
    const localWorldRate = this.externalLocalRate && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && !renderer.m_AllowRoll && renderer.m_SortMode === 3 && renderer.m_MaxParticleSize === 2
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const localWorldRoll = this.worldMode === 'external-local' && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && renderer.m_AllowRoll
      && !this.source.ShapeModule.enabled && !this.source.InitialModule.rotation3D;
    const localConeWorldBillboard = this.worldMode === 'spine-event' && !!localToWorld && isLocalConeWorldBillboard(this.source, renderer);
    const localWorldBurstAtlas = this.localWorldBurstAtlas && !!localToWorld
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && (this.source.ShapeModule.type === 5 ? renderer.m_AllowRoll && renderer.m_MaxParticleSize === 2
        : !renderer.m_AllowRoll && renderer.m_MaxParticleSize === 10);
    const localWorldRectangleSize = this.worldMode === 'spine-event' && !!localToWorld
      && isLocalRectangleAxisSizeBillboard(this.source, renderer);
    const localRectangleAxisSize = this.worldMode === 'spine-event' && !!localToWorld
      && isLocalControlledRectangleAxisSize(this.source, renderer);
    const localWorldForceAtlas = this.local && this.worldMode === 'spine-event' && !!localToWorld
      && this.source.scalingMode === 0 && !this.source.looping && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && this.source.InitialModule.startRotation.minMaxState === 3 && this.source.RotationModule.enabled
      && !this.source.RotationModule.separateAxes && this.source.RotationModule.curve.minMaxState === 3
      && this.source.ForceModule.enabled && !this.source.ForceModule.inWorldSpace && !this.source.ForceModule.randomizePerFrame
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
      && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
      && uv.mode === 0 && uv.tilesX === 3 && uv.tilesY === 2 && uv.cycles === 1 && zeroCurve(uv.startFrame) === true
      && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1;
    const localWorld = localWorldForceAtlas || localConeWorldBillboard || localWorldBurstAtlas || localWorldRectangleSize || (this.local && !!localToWorld && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && !this.shapeOnlyScaling && !this.source.InitialModule.size3D
      && (localWorldRoll || oldestStream || (!renderer.m_AllowRoll
        && !this.source.InitialModule.startRotation.scalar && this.source.InitialModule.startRotation.minMaxState === 0))
      && (!this.source.RotationModule.enabled || localWorldRate));
    const localWorldGrid = localWorldForceAtlas || localWorldBurstAtlas || localWorldRectangleSize || (localWorld && this.worldMode === 'spine-event' && isLocalWorldGridBillboard(this.source, renderer));
    const localNoRotation = !this.source.InitialModule.rotation3D && zeroCurve(this.source.InitialModule.startRotation)
      && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled;
    const separateBillboardSize = originDistanceAxisSprite || (forceRectangleRoll && this.separateStartSize) || worldSize3D && localNoRotation && renderer.m_RenderMode === 0 && !renderer.m_AllowRoll
      && [10, 12].includes(this.source.ShapeModule.type);
    const localRectangleBurstRoll = this.local && this.worldMode === 'spine-event' && this.source.scalingMode === 0
      && !this.source.looping && !this.source.prewarm && !this.source.playOnAwake
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 18
      && !this.source.ShapeModule.randomDirectionAmount && !this.source.ShapeModule.randomPositionAmount
      && !this.source.ShapeModule.sphericalDirectionAmount && !this.source.ShapeModule.alignToDirection
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && this.source.InitialModule.startRotation.minMaxState === 3
      && this.source.RotationModule.enabled && !this.source.RotationModule.separateAxes
      && this.source.RotationModule.curve.minMaxState === 1 && !this.source.RotationBySpeedModule?.enabled
      && !this.source.NoiseModule.enabled && !this.source.ForceModule.enabled
      && this.source.VelocityModule.enabled && !this.source.VelocityModule.inWorldSpace
      && this.source.EmissionModule.enabled && zeroCurve(this.source.EmissionModule.rateOverTime) === true
      && zeroCurve(this.source.EmissionModule.rateOverDistance) === true
      && this.source.EmissionModule.m_Bursts.length === 1 && this.source.EmissionModule.m_Bursts.every(burst =>
        burst.time === 0 && burst.cycleCount === 0 && burst.repeatInterval > 0 && Number.isFinite(burst.repeatInterval)
        && burst.probability === 1 && burst.countCurve.minMaxState === 3
        && burst.countCurve.scalar === burst.countCurve.minScalar && Number.isSafeInteger(burst.countCurve.scalar) && burst.countCurve.scalar > 0)
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0
      && uv.tilesX === 2 && uv.tilesY === 1 && uv.cycles === 1 && zeroCurve(uv.frameOverTime) === true && zeroCurve(uv.startFrame) === true
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1 && renderer.m_UseCustomVertexStreams
      && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const localGridBillboardRoll = localRectangleBurstRoll || (([10, 17].includes(this.source.ShapeModule.type) || (this.source.ShapeModule.type === 4 && this.distanceEmission))
      && !this.source.looping
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D && !this.source.RotationBySpeedModule?.enabled
      && this.source.RotationModule.enabled && !this.source.RotationModule.separateAxes
      && this.source.RotationModule.curve.minMaxState === 1 && renderer.m_MaxParticleSize === 1
      && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.frameOverTime.minMaxState === 0);
    const localLifetimeRotationGrid = hasLocalCircleLifetimeRotationGrid(this.source) && renderer.m_MaxParticleSize === 2;
    const localCircle = this.source.ShapeModule;
    const localRotation = this.source.RotationModule;
    const emission = this.source.EmissionModule;
    const localCircleSpeedRoll = this.local && this.worldMode === 'spine-event' && !!localToWorld
      && this.source.scalingMode === 0 && !this.source.looping
      && localCircle.enabled && localCircle.type === 10 && localCircle.arc.mode === 0
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && localRotation.enabled && !localRotation.separateAxes && localRotation.curve.minMaxState === 3
      && this.source.RotationBySpeedModule?.enabled && !this.source.RotationBySpeedModule.separateAxes
      && this.source.RotationBySpeedModule.curve.minMaxState === 0
      && !this.source.NoiseModule.enabled && !this.source.ForceModule.enabled
      && zeroCurve(emission.rateOverTime) && zeroCurve(emission.rateOverDistance)
      && emission.m_Bursts.length === 1 && emission.m_Bursts[0].time === 0
      && emission.m_Bursts[0].probability === 1 && emission.m_Bursts[0].countCurve.minMaxState === 0
      && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1
      && zeroCurve(uv.frameOverTime) && zeroCurve(uv.startFrame) && uv.cycles === f(.0001)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_SortMode === 1
      && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === 10
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const localCircleSpeedAtlasRoll = this.localCircleSpeedAtlas && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
      && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const localCircleWorldBurstRoll = this.localWorldBurstAtlas && isLocalCircleWorldBurstAtlasRoll(this.source, renderer);
    const localTiltedSpriteSequence = this.local && this.worldMode === 'spine-event' && !!localToWorld
      && isLocalTiltedSpriteSequence(this.source, renderer, sprite);
    const localTumblingHalfAtlas = this.local && this.worldMode === 'spine-event' && isLocalTumblingHalfAtlas(this.source, renderer);
    const localBillboard = !localTumblingHalfAtlas && !localTiltedSpriteSequence && this.local && this.worldMode === 'spine-event' && !!localToWorld
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !this.shapeOnlyScaling
      && (oldestStream || renderer.m_SortMode === 0 || (renderer.m_SortMode === 1
        && (!renderer.m_AllowRoll || localNoRotation || localGridBillboardRoll || localLifetimeRotationGrid || localCircleSpeedRoll || localCircleSpeedAtlasRoll || localCircleWorldBurstRoll)));
    const localCircleNoiseTrail = localBillboard && isLocalCircleNoiseTrail(this.source, renderer);
    const externalLocal = this.worldMode === 'external-local' && !!localToWorld && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll;
    const externalBillboard = externalLocal && renderer.m_RenderMode === 0 && renderer.m_MaxParticleSize === 2;
    const worldDistance = (this.worldMode === 'path-distance' || this.distanceShapeScaling)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && !renderer.m_AllowRoll && !this.source.InitialModule.size3D && renderer.m_MaxParticleSize === 2;
    const { startRotation } = this.source.InitialModule;
    const rotation = this.source.RotationModule;
    const localCurveFixedGrid = this.worldMode === 'spine-event' && (isWorldLocalCurveFixedGridBillboard(this.source, renderer)
      || (this.worldCircleLocalOrbit && isWorldCircleLocalOrbitalBillboard(this.source, renderer)));
    const localAxisVelocityStretch = this.worldMode === 'spine-event' && !!worldToCamera
      && isWorldLocalAxisCircleVelocityStretch(this.source, renderer);
    const scalarSpineRoll = this.worldMode === 'spine-event' && !this.source.InitialModule.rotation3D
      && (!rotation.enabled || (!rotation.separateAxes && (rotation.curve.minMaxState === 1
        || (this.source.ShapeModule.type === 10 && renderer.m_RenderAlignment === 2 && rotation.curve.minMaxState === 3)
        || (this.worldCircleMeshRotation && rotation.curve.minMaxState === 0)
        || ((singleWorldSprite || isWorldLocalCurveGridBillboard(this.source, renderer)) && hasWorldLifetimeRotationCurves(this.source)))))
      && renderer.m_SortMode === 1;
    const worldCircleRoll = !this.local && scalarSpineRoll && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && !this.source.RotationBySpeedModule?.enabled
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && renderer.m_AllowRoll && renderer.m_MaxParticleSize === 1;
    const unrotatedWorldCircle = this.worldMode === 'spine-event' && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.rotation3D && !this.source.RotationModule.enabled
      && !this.source.RotationBySpeedModule?.enabled && startRotation.minMaxState === 0 && startRotation.scalar === 0
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2;
    const maskedRectangleBillboard = this.explicitWorldBursts && hasExternalWorldMaskedRectangle(this.source);
    const rollingNoiseCircle = (this.highOctaveNoise || maskedRectangleBillboard || isWorldMediumNoiseBillboard(this.source, renderer))
      && this.source.NoiseModule.separateAxes && this.worldMode === 'spine-event'
      && (this.source.ShapeModule.type === 10 || maskedRectangleBillboard || hasWorldRandomMediumRectangle(this.source))
      && !this.source.InitialModule.rotation3D && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10;
    const distanceWorldCircle = this.worldMode === 'path-distance' && !this.local && this.source.scalingMode === 0
      && this.source.ShapeModule.type === 10 && !this.source.VelocityModule.enabled
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1;
    const mediumRectangleBillboard = this.mediumSharedRectangle && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1;
    const worldCircleTumblingGrid = this.worldAxisRotation && this.worldMode === 'spine-event' && isWorldCircleTumblingGrid(this.source, renderer);
    const worldBurstAxes = worldCircleTumblingGrid || (this.worldAxisRotation && this.worldMode === 'spine-event' && isWorldCircleBurstAxes(this.source, renderer));
    const animatedBurstSize = worldBurstAxes && this.source.InitialModule.size3D;
    const awakeBirthBillboard = this.manualWorldBirth && hasAwakeShapelessWorldBirth(this.source)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
      && renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === .5 && renderer.m_SortMode === 1;
    const externalBoxBillboard = this.externalLoopingBoxBillboard && renderer.m_RenderMode === 0
      && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll && renderer.m_SortMode === 3
      && renderer.m_MaxParticleSize === 2 && !renderer.m_ApplyActiveColorSpace;
    const worldEventBillboard = !this.local && (this.worldMode === 'spine-event' || externalWorld || oldestStream || distanceWorldCircle)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 1
      && (!renderer.m_AllowRoll || unrotatedWorldCircle || rollingNoiseCircle || worldCircleRoll || mediumRectangleBillboard || worldBurstAxes || awakeBirthBillboard || externalBoxBillboard
        || (this.worldMode === 'spine-event' && isWorldPlanarRectangleOrbitBillboard(this.source, renderer)));
    // The source fixed-atlas Circle retains the client's Gamma vertex colors with ApplyActiveColorSpace enabled.
    const gammaWorldCircleAtlas = worldEventBillboard && unrotatedWorldCircle && renderer.m_AllowRoll
      && this.source.scalingMode === 0 && !this.source.looping && !this.source.InitialModule.size3D
      && this.source.ShapeModule.enabled && this.source.ShapeModule.arc.mode === 0
      && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && uv.uvChannelMask === -1
      && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && !uv.flipU && !uv.flipV
      && zeroCurve(uv.startFrame) === true && (zeroCurve(uv.frameOverTime) === true
        || (uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === f(.54)));
    const worldConeVolumeSpin = this.worldConeVolumeOrbit && worldEventBillboard && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1 && !renderer.m_ApplyActiveColorSpace
      && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar >= 0 && uv.startFrame.scalar <= 1;
    const worldCircleRollRange = this.source.scalingMode === 0 && !this.source.looping
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && rotation.enabled && !rotation.separateAxes && !this.source.RotationBySpeedModule?.enabled
      && !this.source.NoiseModule.enabled && !this.source.ForceModule.enabled && !this.source.VelocityModule.enabled
      && [startRotation, rotation.curve].every(value => value.minMaxState === 3
        && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar))
      && uv.enabled && uv.mode === 0 && [1, 2].includes(uv.tilesX) && uv.tilesY === 2
      && uv.startFrame.minMaxState === 0 && zeroCurve(uv.frameOverTime) === true;
    const worldCurveBillboard = worldEventBillboard && this.worldMode === 'spine-event' && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1
      && ((renderer.m_MaxParticleSize === 10 || (this.sphereDrag && renderer.m_MaxParticleSize === 2))
        && hasWorldLifetimeRotationCurves(this.source)
        || renderer.m_MaxParticleSize === 2 && worldCircleRollRange);
    const worldEventAxisScale = worldEventBillboard && (!this.source.InitialModule.size3D || separateBillboardSize)
      && !this.source.RotationModule.enabled;
    const distanceBillboard = worldDistance || (view && this.worldMode === 'path-distance');
    const distanceCircleAxisSize = worldDistance && this.source.playOnAwake && this.source.scalingMode === 0
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10
      && this.source.ShapeModule.arc.mode === 0 && this.source.ShapeModule.arc.value === 360
      && !this.source.InitialModule.rotation3D && !this.source.looping && rotation.enabled && !rotation.separateAxes
      && [2, 3].includes(rotation.curve.minMaxState) && !this.source.RotationBySpeedModule?.enabled
      && zeroCurve(this.source.EmissionModule.rateOverTime) === true && !this.source.EmissionModule.m_Bursts.length
      && uv.enabled && uv.mode === 0 && uv.tilesX === 1 && uv.tilesY === 2
      && uv.startFrame.minMaxState === 0 && zeroCurve(uv.frameOverTime) === true;
    const flattenedViewSphere = view && !this.local && lossyScale[2] === 0 && this.source.ShapeModule.type === 0
      && (this.worldMode === 'spine-event' || this.worldMode === 'view-billboard') && !viewRotation3D;
    const localAxisBillboard = !this.local && !!localToWorld && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
      && (!this.source.InitialModule.size3D || separateBillboardSize || circleAxisLeaf || rectangleRoll);
    const localAxisDistance = localAxisBillboard && this.worldMode === 'path-distance'
      && renderer.m_SortMode === 1 && (renderer.m_AllowRoll || this.source.ShapeModule.type === 10);
    const localAtlasRoll = localAxisBillboard && this.worldMode === 'spine-event'
      && !!sprite?.frameRects?.length && sprite.frameRects.length === uv.sprites?.length
      && isWorldLocalAtlasBillboard(this.source, renderer);
    const flatEdgeAtlas = localAxisBillboard && this.worldMode === 'spine-event' && hasWorldFlatEdgeScalarAtlas(this.source)
      && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
      && renderer.m_MinParticleSize === 0 && renderer.m_UseCustomVertexStreams
      && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
    const boxDirectionRoll = localAxisBillboard && this.worldMode === 'spine-event' && hasWorldBoxDirectionMixedBillboard(this.source)
      && renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && axes.every(axis => renderer.m_Flip[axis] === 0 && renderer.m_Pivot[axis] === 0);
    const rollingSpineLocal = (this.worldMode === 'spine-event' && isWorldLoopingConeLocalBillboard(this.source, renderer)) || localCurveFixedGrid || flatEdgeAtlas || boxDirectionRoll || circleAxisLeaf || rectangleRoll || localAtlasRoll || forceRectangleRoll || (this.worldMode === 'spine-event' && isWorldBoxLocalScalarBillboard(this.source, renderer)) || scalarSpineRoll && ((this.source.ShapeModule.type === 10
      && ([1, 10].includes(renderer.m_MaxParticleSize) || (this.worldCircleMeshRotation && renderer.m_MaxParticleSize === .5)))
      || (hasZeroAngleConeVolume(this.source) && !this.source.RotationBySpeedModule?.enabled && renderer.m_MaxParticleSize === 1)
      || (this.source.ShapeModule.type === 12 && !this.source.RotationBySpeedModule?.enabled
        && (renderer.m_MaxParticleSize === 1 || this.randomEdgeAtlas && renderer.m_MaxParticleSize === 10)));
    const worldHalfAtlasAxes = this.worldTwoCurveAxes && localAxisBillboard && isWorldCircleTwoCurveHalfAtlas(this.source, renderer);
    const rollingWorldLocalAxes = worldHalfAtlasAxes || (this.worldAxisRotation && localAxisBillboard && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
      && renderer.m_VertexStreams.join(',') === '0,3,4,32');
    const localAxisEdgeAtlas = localAxisBillboard && this.edgePositionJitter && this.worldMode === 'spine-event'
      && !this.source.InitialModule.rotation3D && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 2
      && renderer.m_MaxParticleSize === 2 && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
      && ((uv.tilesX === 2 && uv.tilesY === 2 && uv.frameOverTime.minMaxState === 0)
        || (uv.tilesX === 5 && uv.tilesY === 3 && uv.frameOverTime.minMaxState === 1));
    const loopingLocalAtlas = localAxisBillboard && this.worldMode === 'spine-event'
      && (isWorldLoopingLocalAtlas(this.source, renderer)
        || (hasWorldCirclePaperDistance(this.source) && isWorldCircleLocalRoll(this.source, renderer)));
    const hemisphereBillboard = this.worldMode === 'spine-event' && !!localToWorld && isWorldHemisphereBurstBillboard(this.source, renderer);
    const worldLocal = hemisphereBillboard || loopingLocalAtlas || localAxisEdgeAtlas || rollingWorldLocalAxes || shapeOnlyEdgeBillboard || worldLocalStream || localAxisDistance || (localAxisBillboard && (!renderer.m_AllowRoll || rollingSpineLocal)
      && (renderer.m_SortMode === 3 || ((this.worldMode === 'spine-event' || externalWorld) && renderer.m_SortMode === 1)));
    const mixedCircleRamp = worldLocalStream && hasWorldMixedCircleRampBurst(this.source);
    const worldLocalRollScale = worldLocal && this.worldMode === 'spine-event'
      && (radialSmoke || mixedCircleRamp || localCurveFixedGrid || circleAxisLeaf || rectangleRoll || isWorldCircleLocalRoll(this.source, renderer));
    const worldLocalCircleSizeTwo = worldLocal && this.worldMode === 'spine-event'
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10 && !this.source.looping
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && !this.source.VelocityModule.enabled && !this.source.ForceModule.enabled && !this.source.NoiseModule.enabled
      && (!this.source.RotationModule.enabled || this.worldTwoCurveAxes)
      && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2
      && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2;
    const hemisphereViewStretch = this.worldHemisphereOrbitRate && !!worldToCamera && isWorldHemisphereOrbitStretch(renderer);
    const flattened = lossyScale[2] === 0 && (localCircleWorldBurstRoll || localAxisVelocityStretch || hemisphereViewStretch || ((view || worldLocal || worldEventBillboard) && this.worldMode === 'spine-event')
      || flattenedViewSphere || worldDistance || worldAlignedBurst
      || (this.edgeRadiusSpeed > 0 && isLocalEdgeRadiusLoopStretch(this.source, renderer)));
    const worldLocalAxes = this.worldAxisRotation && worldLocal && (!renderer.m_AllowRoll || rollingWorldLocalAxes);
    const planarViewRotation = this.worldAxisRotation && view && !this.local && this.worldMode === 'spine-event'
      && !this.source.InitialModule.rotation3D && this.source.RotationModule.separateAxes
      && zeroCurve(this.source.RotationModule.x) && zeroCurve(this.source.RotationModule.y)
      && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
      && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const worldNoiseAxes = this.worldAxisRotation && worldEventBillboard && this.worldMode === 'spine-event'
      && (((this.source.EmissionModule.rateOverDistance.scalar > 0 || (this.source.EmissionModule.rateOverTime.scalar === 0
        && !this.source.VelocityModule.enabled && this.source.EmissionModule.m_Bursts.length === 1
        && this.source.EmissionModule.m_Bursts[0].time === 0
        && this.source.EmissionModule.m_Bursts[0].countCurve.minMaxState === 0
        && this.source.EmissionModule.m_Bursts[0].countCurve.scalar === 50)) && this.source.NoiseModule.enabled
        && this.source.NoiseModule.quality === 1 && this.source.NoiseModule.octaves === 1 && this.source.NoiseModule.separateAxes
        && !renderer.m_AllowRoll && renderer.m_MaxParticleSize === 10 && renderer.m_SortMode === 1)
        || mediumRectangleBillboard);
    const cylinderLeafAxes = !!this.cylinderForce && this.worldAxisRotation && worldEventBillboard && !renderer.m_AllowRoll
      && renderer.m_SortMode===1 && renderer.m_MaxParticleSize===1;
    const worldLeafAxes = cylinderLeafAxes || this.worldAxisRotation && worldEventBillboard && this.worldMode === 'spine-event'
      && this.source.scalingMode === 0 && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10
      && !this.source.NoiseModule.enabled && !this.source.VelocityModule.enabled && !this.source.ForceModule.enabled
      && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
      && this.source.EmissionModule.rateOverTime.scalar === 0 && this.source.EmissionModule.rateOverDistance.scalar === 0
      && this.source.EmissionModule.m_Bursts.length === 1 && this.source.EmissionModule.m_Bursts[0].time === 0
      && this.source.EmissionModule.m_Bursts[0].countCurve.minMaxState === 0
      && this.source.EmissionModule.m_Bursts[0].countCurve.scalar === 12
      && this.source.UVModule.enabled && this.source.UVModule.mode === 0
      && this.source.UVModule.tilesX === 1 && this.source.UVModule.tilesY === 2;
    const rotatingWorldLocal = worldLocal && (this.worldMode === 'spine-event' || externalWorld) && !this.source.InitialModule.rotation3D
      && (!this.source.RotationModule.enabled || !this.source.RotationModule.separateAxes || worldLocalAxes);
    const velocityScale = renderer.m_VelocityScale ?? 0;
    const lengthScale = renderer.m_LengthScale ?? 0;
    const highNoiseWorldStretch = worldSize3D && this.highOctaveNoise && this.source.scalingMode === 0
      && !this.source.looping && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.rotation3D && zeroCurve(this.source.InitialModule.startRotation) === true
      && !rotation.enabled && !this.source.RotationBySpeedModule?.enabled && !this.source.ForceModule.enabled
      && this.source.NoiseModule.quality === 2 && this.source.NoiseModule.octaves === 2
      && !this.source.NoiseModule.separateAxes && !this.source.NoiseModule.remapEnabled
      && this.source.NoiseModule.strength.minMaxState === 3
      && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 1 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2 && renderer.m_CameraVelocityScale === 0
      && velocityScale === 0 && [1, 2].includes(lengthScale)
      && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1;
    const mediumNoiseWorldStretch = worldSize3D && this.worldMode === 'spine-event'
      && isWorldMediumNoiseStretch(this.source, renderer);
    const noiseWorldStretch = highNoiseWorldStretch || mediumNoiseWorldStretch;
    const scalarNoiseWorldStretch = this.worldMode === 'spine-event' && (isWorldScalarMediumNoiseStretch(this.source, renderer)
      || (this.explicitWorldBursts && isExternalWorldScalarNoiseStretch(this.source, renderer)));
    const planarWorldStretch = scalarNoiseWorldStretch || noiseWorldStretch || worldSize3D && this.source.ShapeModule.type === 10 && renderer.m_RenderAlignment === 1
      && !this.source.looping && !this.source.InitialModule.rotation3D && zeroCurve(this.source.InitialModule.startRotation)
      && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && this.source.ClampVelocityModule?.enabled && !this.source.ClampVelocityModule.separateAxis;
    const fixedBoxWorldStretch = !this.local && this.worldMode === 'spine-event' && hasWorldBoxFixedStartSize(this.source)
      && renderer.m_RenderAlignment === 1 && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
      && velocityScale === 0 && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2;
    const fixedCircleWorldStretch = worldSize3D && isWorldCircleFixedLengthPlanarStretch(this.source, renderer);
    const collisionStretch = !!this.worldCollision && isWorldCircleCollisionStretch(this.source, renderer);
    const worldFixedLengthScalarStretch = this.worldMode === 'spine-event' && isWorldFixedLengthScalarStretch(this.source, renderer);
    const spherePlanarStretch = !!this.sphereDrag && isWorldSphereDragStretch(this.source, renderer);
    const distanceCircleStretch = this.curveDistanceRate && isWorldDistanceCircleLengthStretch(this.source, renderer);
    const planarStretchAtlas = this.worldMode === 'spine-event' && isWorldPlanarStretchAtlas(this.source, renderer);
    const rotatedEdgeGridStretch = this.worldMode === 'spine-event' && isWorldRotatedEdgeGridStretch(this.source, renderer);
    const spineWorldStretch = rotatedEdgeGridStretch || planarStretchAtlas || scalarNoiseWorldStretch || distanceCircleStretch || spherePlanarStretch || worldFixedLengthScalarStretch || collisionStretch || renderer.m_RenderMode === 1 && renderer.m_AllowRoll
      && (fixedBoxWorldStretch || fixedCircleWorldStretch || noiseWorldStretch || (worldSize3D && (renderer.m_RenderAlignment === 2 || planarWorldStretch)
        && renderer.m_MaxParticleSize === 10));
    const coneViewStretch = !this.local && this.worldMode === 'spine-event' && this.source.ShapeModule.type === 4
      && (!this.source.InitialModule.size3D || (this.coneArcSpeed > 0 && this.separateStartSize))
      && !this.source.InitialModule.rotation3D && !rotation.enabled
      && !this.source.RotationBySpeedModule?.enabled
      && (!this.source.VelocityModule.enabled || this.worldOrbitZ || this.worldConeOffsetOrbit || this.worldConePositionJitter) && !!worldToCamera
      && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0
      && (renderer.m_AllowRoll || this.worldConeOffsetOrbit || this.worldConePositionJitter || (this.coneRandomDirection && zeroCurve(this.source.InitialModule.startRotation)))
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5
      && renderer.m_CameraVelocityScale === 0 && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection
      && velocityScale > 0 && Number.isFinite(velocityScale) && lengthScale > 0 && Number.isFinite(lengthScale);
    const localScalarCircleStretch = isLocalScalarCircleViewStretch(this.source, renderer);
    const localCircleStretch = this.separateStartSize && renderer.m_RenderAlignment === 0
      && hasLocalCircleBurstStretch(this.source);
    const externalCircleStretch = this.externalLocalCircleRangeStretch && renderer.m_RenderMode === 1
      && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
      && renderer.m_SortMode === 1 && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 10
      && renderer.m_CameraVelocityScale === 0 && velocityScale === 0 && lengthScale > 0 && Number.isFinite(lengthScale)
      && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection
      && renderer.m_Pivot.x === 0 && renderer.m_Pivot.z === 0 && renderer.m_Pivot.y >= 0 && renderer.m_Pivot.y <= 1
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const externalAxisCircleStretch = externalCircleStretch && hasExternalLocalCircleAxisNoiseStretch(this.source);
    const localCombinedStretch = !!localToWorld && !!worldToCamera
      && (externalCircleStretch || (this.worldMode === 'spine-event' && isLocalCombinedStretch(this.source, renderer)));
    const burstViewStretch = burstView && !!worldToCamera && renderer.m_RenderMode === 1
      && renderer.m_CameraVelocityScale === 0 && velocityScale === 0 && Number.isFinite(lengthScale) && lengthScale > 0
      && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection;
    const controlledCircleView = isWorldControlledCircleView(this.source, renderer);
    const burstSpreadSpriteStretch = this.worldMode === 'spine-event' && !!worldToCamera
      && !!sprite && !sprite.frameRects && isWorldBurstSpreadSpriteStretch(this.source, renderer);
    const edgeViewStretch = !this.local && this.worldMode === 'spine-event' && !!worldToCamera
      && this.source.scalingMode === 0 && !this.source.looping && this.source.ShapeModule.type === 12
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D && !rotation.enabled
      && !this.source.RotationBySpeedModule?.enabled && !this.source.VelocityModule.enabled
      && !this.source.ForceModule.enabled && !this.source.NoiseModule.enabled
      && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 0 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5 && renderer.m_CameraVelocityScale === 0
      && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true
      && [f(.02), f(.1)].includes(velocityScale) && [1, 5].includes(lengthScale)
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const shapeOnlyStretch = this.worldShapeOnlyStretch && !!worldToCamera
      && renderer.m_RenderMode === 1 && renderer.m_RenderAlignment === 4 && renderer.m_SortMode === 1
      && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_MaxParticleSize === 10
      && renderer.m_CameraVelocityScale === 0 && velocityScale === f(.2) && lengthScale === 1
      && !renderer.m_FreeformStretching && renderer.m_RotateWithStretchDirection === true;
    const emitterCircleStretch = this.worldMode === 'spine-event' && this.explicitWorldBursts && !!worldToCamera
      && isWorldExternalCircleLengthStretch(this.source, renderer);
    const loopingCircleViewStretch = this.worldMode === 'spine-event' && !!worldToCamera
      && isWorldLoopingCircleViewStretch(this.source, renderer);
    const debrisViewStretch = this.worldDebrisStretchBurst && !!worldToCamera && isWorldDebrisStretch(renderer);
    const edgeCurveOrbitStretch = this.worldMode === 'spine-event' && !!worldToCamera
      && isWorldEdgeRepeatedCurveOrbitStretch(this.source, renderer);
    const radialCircleAtlas = this.worldMode === 'spine-event' && !!worldToCamera && !!sprite?.frameRects
      && sprite.frameRects.length === uv.sprites?.length && isWorldCircleRadialSpriteSequence(this.source, renderer);
    const radialCircleAtlasStretch = radialCircleAtlas && renderer.m_RenderMode === 1;
    const circleViewStretch = radialCircleAtlasStretch || rectangleViewStretch || debrisViewStretch || edgeCurveOrbitStretch
      || (this.worldMode === 'spine-event' && !!worldToCamera && isWorldCircleHeadPivotStretch(this.source, renderer))
      || (this.worldMode === 'spine-event' && !!worldToCamera && isWorldEdgeGridLengthStretch(this.source, renderer))
      || localAxisVelocityStretch || loopingCircleViewStretch || emitterCircleStretch || shapeOnlyStretch || edgeViewStretch
      || burstSpreadSpriteStretch || (this.worldMode === 'spine-event' && !!worldToCamera
      && (isWorldAlignedCircleVelocityStretch(this.source, renderer)
        || isWorldSingleSpriteShapeStretch(this.source, renderer))) || hemisphereViewStretch || (!this.local && this.worldMode === 'spine-event' && !!worldToCamera
      && this.source.scalingMode === 0 && (!this.source.looping || controlledCircleView) && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && (zeroCurve(this.source.InitialModule.startRotation) === true
        // A View-aligned stretch without roll uses the velocity direction for the quad.
        || (renderer.m_RenderAlignment === 0 && !renderer.m_AllowRoll && !this.source.VelocityModule.enabled
          && this.source.InitialModule.startRotation.minMaxState === 0
          && Number.isFinite(this.source.InitialModule.startRotation.scalar))
        || (this.source.InitialModule.startRotation.minMaxState === 3
          && Number.isFinite(this.source.InitialModule.startRotation.scalar)
          && Number.isFinite(this.source.InitialModule.startRotation.minScalar)))
      && !rotation.enabled && !this.source.RotationBySpeedModule?.enabled
      && (!this.source.VelocityModule.enabled || this.worldOrbitX || this.worldOrbitZ || (this.source.VelocityModule.enabled
        && [...zeroOrbitCurves, 'orbitalZ' as const, 'radial' as const].every(axis => zeroCurve(this.source.VelocityModule[axis]))))
      && renderer.m_RenderMode === 1 && [0, 2].includes(renderer.m_RenderAlignment)
      && renderer.m_SortMode === 1 && [.5, 10].includes(renderer.m_MaxParticleSize) && renderer.m_CameraVelocityScale === 0
      && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection
      && velocityScale > 0 && Number.isFinite(velocityScale) && lengthScale > 0 && Number.isFinite(lengthScale));
    const viewLengthStretch = coneViewStretch || circleViewStretch || burstViewStretch || (this.worldMode === 'spine-event' && !!worldToCamera
      && isWorldCircleLengthStretch(this.source, renderer));
    const rollingWorldBurst = worldAlignedBurst && renderer.m_AllowRoll && renderer.m_MaxParticleSize === 1
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D;
    const worldStretch = spherePlanarStretch || (spineWorldStretch || (worldAlignedBurst && renderer.m_RenderMode === 1
      && renderer.m_RenderAlignment === 1 && (renderer.m_MaxParticleSize === 2 || rollingWorldBurst)))
      && renderer.m_CameraVelocityScale === 0 && renderer.m_FreeformStretching === false
      && renderer.m_RotateWithStretchDirection && velocityScale >= 0 && Number.isFinite(velocityScale)
      && lengthScale > 0 && Number.isFinite(lengthScale);
    const worldViewFullTexture = view && !this.local && this.worldMode === 'spine-event' && !uv.enabled
      && this.source.ShapeModule.type === 10 && this.source.ForceModule.enabled
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D && !rotation.enabled
      && !renderer.m_AllowRoll && renderer.m_SortMode === 0 && renderer.m_MaxParticleSize === .5;
    const fullTexture = worldEdgeRollCurves || worldCircleAxisSpeedView || (rawStream && !gridCustomStream) || worldViewFullTexture || shapelessStandardStream || (circleViewStretch && !uv.enabled) || ((rotatingWorldLocal || localBillboard || worldCurveBillboard
      || (spineWorldStretch && worldStretch)) && !uv.enabled);
    const fixedLocalBillboardFlip = worldLocal && !this.local && this.worldMode === 'spine-event'
      && this.source.scalingMode === 0 && !this.source.looping && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && !this.source.ForceModule.enabled && !this.source.NoiseModule.enabled
      && this.source.RotationModule.enabled && !this.source.RotationModule.separateAxes
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
      && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === f(.9999)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
      && renderer.m_Flip.x === 1 && renderer.m_Flip.y === 0 && renderer.m_Flip.z === 0;
    const curveOrbitLocalFlip = worldLocal && this.worldMode === 'spine-event'
      && hasWorldCircleRepeatedCurveOrbit(this.source)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
      && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 2
      && renderer.m_Flip.x === .5 && renderer.m_Flip.y === .5
      && axes.every(axis => renderer.m_Pivot[axis] === 0);
    const flipBillboard = (loopingLocalAtlas || curveOrbitLocalFlip || externalBoxBillboard || fixedLocalBillboardFlip || singleWorldSprite || shapeOnlyEdgeBillboard || streamDissolve || circleViewStretch || (spineWorldStretch && worldStretch) || (view && !this.local
      && (this.worldMode === 'spine-event' || this.worldMode === 'view-billboard'))) && renderer.m_Flip.z === 0
      && [renderer.m_Flip.x, renderer.m_Flip.y].every(value => value >= 0 && value <= 1);
    const externalStretch = externalLocal && renderer.m_MaxParticleSize === 2 && velocityScale > 0;
    const stretched = !!worldToCamera && renderer.m_RenderMode === 1
      && renderer.m_CameraVelocityScale === 0 && renderer.m_LengthScale === 0 && Number.isFinite(velocityScale)
      && renderer.m_FreeformStretching === false && renderer.m_RotateWithStretchDirection
      && (externalStretch || (renderer.m_RenderAlignment === 0 && velocityScale < 0 && renderer.m_AllowRoll
        && !this.source.InitialModule.size3D && (this.local ? !!localToWorld && !this.shapeOnlyScaling : (!this.source.VelocityModule.enabled || this.worldMode === 'spine-event'))));
    const cameraBillboard = facing || view || stretched || viewLengthStretch || localCombinedStretch;
    const radialSpriteBillboard = this.radialCircleSpriteBurst && !!localToWorld && !!worldToCamera
      && !!sprite && !sprite.frameRects && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
      && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && renderer.m_MaxParticleSize === 2 && renderer.m_Pivot.x === 0 && renderer.m_Pivot.y === 1.5 && renderer.m_Pivot.z === 0;
    const shapeOnlyDistanceSprite = this.worldMode === 'spine-event' && isWorldShapeOnlyDistanceSprite(this.source, renderer);
    const shapeOnlyDistanceNoiseMesh = this.worldMode === 'spine-event' && isWorldShapeOnlyDistanceNoiseMesh(this.source, renderer);
    const localCircleDebris = localBillboard && this.localInwardCircleContact && isLocalInwardCircleDebris(this.source, renderer)
      && sprite?.frameRects?.length === uv.sprites?.length;
    const worldForceSingleSprite = worldEventBillboard && this.worldMode === 'spine-event' && !!sprite && !sprite.frameRects
      && uv.sprites?.length === 1 && this.source.ShapeModule.type === 10 && !this.source.InitialModule.size3D
      && !this.source.InitialModule.rotation3D && this.source.ForceModule.enabled && this.source.ForceModule.inWorldSpace
      && !this.source.ForceModule.randomizePerFrame && renderer.m_MaxParticleSize === 2 && !renderer.m_AllowRoll
      && !renderer.m_ApplyActiveColorSpace && this.source.scalingMode === 0 && !this.source.looping;
    const worldCircleSpriteBillboard = worldEventBillboard && this.worldMode === 'spine-event' && !!sprite
      && this.source.ShapeModule.type === 10 && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && this.source.VelocityModule.enabled && !this.source.VelocityModule.inWorldSpace && renderer.m_MaxParticleSize === 1
      && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace && this.source.scalingMode === 0 && !this.source.looping;
    const flatCircle = this.source.ShapeModule.m_Scale.z === 0;
    const worldCircleSingleSprite = worldCircleSpriteBillboard && !sprite?.frameRects && uv.sprites?.length === 1
      && (flatCircle || hasWorldQuantizedCircleBurst(this.source));
    const viewCircleSingleSprite = view && !this.local && this.worldMode === 'spine-event' && !!sprite && !sprite.frameRects
      && uv.sprites?.length === 1 && uv.tilesX === 2 && uv.tilesY === 1 && zeroCurve(uv.frameOverTime) === true
      && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .5 && this.source.ShapeModule.type === 10
      && this.source.scalingMode === 0 && !this.source.looping && !this.source.VelocityModule.enabled
      && !this.source.RotationModule.enabled && !this.source.InitialModule.rotation3D && !this.source.InitialModule.size3D
      && renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10;
    const worldFlatCircleSpriteFrames = worldCircleSpriteBillboard && flatCircle && !!sprite?.frameRects
      && uv.sprites?.length === sprite.frameRects.length && sprite.frameRects.length > 1
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar >= 0 && uv.startFrame.scalar <= 1
      && zeroCurve(uv.frameOverTime) === true;
    const radialWorldViewSequence = view && !this.local && !this.source.playOnAwake
      && renderer.m_MaxParticleSize === 10 && renderer.m_MinParticleSize === 0
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && this.source.ShapeModule.arc.mode === 0 && this.source.ShapeModule.arc.value === 360
      && this.source.ShapeModule.radiusThickness === 1 && this.source.ShapeModule.m_Scale.x === 1.5
      && this.source.ShapeModule.m_Scale.y === 1 && this.source.ShapeModule.m_Scale.z === 1
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && !this.source.NoiseModule.enabled && !this.source.ForceModule.enabled
      && this.source.VelocityModule.enabled && !this.source.VelocityModule.inWorldSpace
      && this.source.VelocityModule.radial?.minMaxState === 0 && this.source.VelocityModule.radial.scalar > 0
      && uv.mode === 1 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1 && uv.uvChannelMask === -1;
    const circleBurstSpriteSequence = this.worldMode === 'spine-event' && !!sprite?.frameRects
      && sprite.frameRects.length > 1 && sprite.frameRects.length === uv.sprites?.length
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10
      && this.source.scalingMode === 0 && !this.source.looping
      && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && (radialWorldViewSequence || (this.local ? view && renderer.m_MaxParticleSize === 10
        : rotatingWorldLocal && renderer.m_MaxParticleSize === 1))
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar >= 0
      && uv.startFrame.scalar >= uv.startFrame.minScalar && uv.startFrame.scalar <= 1
      && zeroCurve(uv.frameOverTime) === true;
    const spriteSheet = uv.mode === 1 && Boolean(sprite)
      && ((localCombinedStretch && !sprite?.frameRects && isLocalWorldTrailStretch(this.source, renderer))
        || (localCircleNoiseTrail && sprite?.frameRects?.length === uv.sprites?.length)
        || radialCircleAtlas || circleBurstSpriteSequence || localTiltedSpriteSequence || worldViewCircleSpriteSequence || worldFlatCircleSpriteFrames || viewCircleSingleSprite || worldCircleSingleSprite || worldForceSingleSprite || localCircleDebris || radialSpriteBillboard || (uv.tilesX === 1 && uv.tilesY === 1) || localWorldRate || (externalLocal && !sprite?.frameRects)
        || (externalWorld && (worldLocal || worldEventBillboard)) || singleWorldSprite || shapeOnlyDistanceSprite || shapeOnlyDistanceNoiseMesh || localAtlasRoll || burstSpreadSpriteStretch || (burstView && (view || burstViewStretch)));
    const localGridLifetimeAxes = this.local && this.worldMode === 'spine-event' && this.source.scalingMode === 0
      && !this.source.looping && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && rotation.enabled && rotation.separateAxes
      && [rotation.x, rotation.y, rotation.curve].every(axis => axis?.minMaxState === 2)
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
      && uv.enabled && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2;
    const localAxisSprite = this.local && !!localToWorld && !this.shapeOnlyScaling && !this.source.InitialModule.size3D
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_SortMode === 1
      && (localTumblingHalfAtlas || localTiltedSpriteSequence || renderer.m_AllowRoll && Number.isFinite(renderer.m_MaxParticleSize) && renderer.m_MaxParticleSize > 0
        && ((spriteSheet && !sprite?.frameRects) || localGridLifetimeAxes || this.localLoopingCone
          && renderer.m_MaxParticleSize === 10 && renderer.m_ApplyActiveColorSpace
          && this.source.CustomDataModule.enabled && this.source.CustomDataModule.vectorComponentCount0 === 2
          && uv.startFrame.minMaxState === 0 && renderer.m_VertexStreams.join(',') === '0,3,4,32'));
    const localAxisSheet = this.local && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2
      && !renderer.m_AllowRoll && renderer.m_MaxParticleSize === 2;
    const rotatingWorldBurst = worldAlignedBurst && renderer.m_AllowRoll;
    const velocity = this.source.VelocityModule;
    const legacyRampStream = this.local && this.worldMode === 'spine-event' && spriteSheet && !sprite?.frameRects
      && this.source.CustomDataModule.mode1 === 1 && this.source.CustomDataModule.vectorComponentCount0 === 4
      && this.source.CustomDataModule.vectorComponentCount1 === 1;
    const localBoxVelocityMesh = legacyRampStream && this.source.ShapeModule.type === 5 && renderer.m_AllowRoll
      && this.source.scalingMode === 0 && velocity.enabled && !velocity.inWorldSpace
      && axes.every(axis => [0, 3].includes(velocity[axis].minMaxState))
      && [velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(key => velocity[key])].every(zeroCurve)
      && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1;
    const rectangleVelocityMesh = this.worldShapeOnlyRectangle && !renderer.m_AllowRoll && !this.source.InitialModule.rotation3D
      && velocity.enabled && velocity.inWorldSpace && axes.every(axis => [0, 3].includes(velocity[axis].minMaxState))
      && [velocity.orbitalZ, velocity.radial, ...zeroOrbitCurves.map(key => velocity[key])].every(zeroCurve)
      && velocity.speedModifier.minMaxState === 0 && velocity.speedModifier.scalar === 1;
    const shapeOnlyVelocityMesh = (this.worldShapeOnlyVelocityMesh || this.externalLoopingCircleMesh) && !renderer.m_AllowRoll
      && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 10
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const velocityMesh = (this.local ? !!localToWorld : this.worldMode === 'spine-event')
      && renderer.m_RenderMode === 4 && renderer.m_RenderAlignment === 4
      && !!sourceMesh && this.source.InitialModule.size3D
      && ((renderer.m_AllowRoll && (!velocity.enabled || this.localCircleMeshSpeedModifier)) || rectangleVelocityMesh || localBoxVelocityMesh || shapeOnlyVelocityMesh)
      && !this.source.RotationModule.enabled
      && !this.source.InitialModule.startRotation.scalar && this.source.InitialModule.startRotation.minMaxState === 0;
    const worldLocalRandomGrid = worldLocal && !this.local && this.worldMode === 'spine-event'
      && this.source.scalingMode === 0 && !this.source.looping && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && this.source.RotationModule.enabled && !this.source.RotationModule.separateAxes
      && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && uv.mode === 0 && uv.tilesX === 3 && uv.tilesY === 2 && uv.cycles === 1 && zeroCurve(uv.startFrame) === true
      && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1;
    const animatedSheet = rotatedEdgeGridStretch || hemisphereBillboard || worldLocalRandomGrid || localOrbitViewAtlas || loopingEdgeView || (this.loopingPlanarEdge && viewLengthStretch) || externalBoxBillboard || velocityMesh && this.externalLoopingCircleMesh || facingSizedCircle || localConeWorldBillboard || localWorldGrid || localWorldRate || cameraBillboard || localAxisDistance || localAxisSheet || localBillboard || localWorldRoll || localGridLifetimeAxes || localTumblingHalfAtlas || localTiltedSpriteSequence
      || (localWorld && oldestStream) || (spineWorldStretch && worldStretch) || rotatingWorldBurst || worldEventBillboard
      || (worldLocal && (this.worldMode === 'spine-event' || externalWorld));
    const spriteFrames = spriteSheet ? sprite?.frameRects : undefined;
    const spriteFramesPerSecond = radialCircleAtlas && uv.timeMode === 2 ? uv.fps : undefined;
    const externalWorldBoxAtlas = this.explicitWorldBursts && worldEventBillboard
      && renderer.m_MaxParticleSize === 2 && renderer.m_SortMode === 1 && !renderer.m_AllowRoll
      && !renderer.m_ApplyActiveColorSpace && hasExternallyEmittedWorldBoxAtlas(this.source);
    const worldEllipseStartFrame = worldEventBillboard && this.worldMode === 'spine-event'
      && this.source.moveWithTransform === 1 && this.source.scalingMode === 0 && !this.source.looping && !this.source.playOnAwake
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 10 && this.source.ShapeModule.arc.value === 180
      && this.source.ShapeModule.arc.mode === 0 && this.source.ShapeModule.m_Scale.x === 1
      && this.source.ShapeModule.m_Scale.y === .5 && this.source.ShapeModule.m_Scale.z === 0
      && !this.source.ShapeModule.randomDirectionAmount && !this.source.ShapeModule.randomPositionAmount
      && !this.source.ShapeModule.sphericalDirectionAmount && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && !this.source.NoiseModule.enabled && !this.source.ForceModule.enabled
      && this.source.VelocityModule.enabled && !this.source.VelocityModule.inWorldSpace
      && [this.source.VelocityModule.x, this.source.VelocityModule.y].every(input => input.minMaxState === 3
        && Number.isFinite(input.scalar) && Number.isFinite(input.minScalar))
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
      && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.frameOverTime) === true
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .75
      && !uv.flipU && !uv.flipV && renderer.m_RenderAlignment === 1 && !renderer.m_AllowRoll
      && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 1
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const rolledWorldCircleGrid = rotatingWorldLocal && this.worldMode === 'spine-event'
      && !this.local && !this.source.looping && this.source.scalingMode === 0 && this.source.ShapeModule.type === 10
      && !this.source.InitialModule.size3D && this.source.InitialModule.startRotation.minMaxState === 3
      && rotation.enabled && !rotation.separateAxes && rotation.curve.minMaxState === 1
      && !this.source.RotationBySpeedModule?.enabled && !this.source.NoiseModule.enabled && !this.source.ForceModule.enabled
      && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1
      && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === 1
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
      && uv.tilesX === 3 && uv.tilesY === 3 && !uv.flipU && !uv.flipV && zeroCurve(uv.frameOverTime) === true
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === f(8 / 9);
    const ellipseLocalAtlas = worldLocal && this.worldMode === 'spine-event' && isWorldEllipseLocalAtlas(this.source, renderer);
    const worldEdgeBurstAtlas = worldLocal && this.worldMode === 'spine-event'
      && !this.local && this.source.scalingMode === 0 && !this.source.looping
      && this.source.ShapeModule.enabled && this.source.ShapeModule.type === 12
      && !this.source.InitialModule.size3D && !this.source.InitialModule.rotation3D
      && !this.source.VelocityModule.enabled && !this.source.NoiseModule.enabled
      && this.source.ForceModule.enabled && this.source.ClampVelocityModule.enabled
      && this.source.EmissionModule.m_Bursts.length === 1 && this.source.EmissionModule.m_Bursts[0].cycleCount === 1
      && renderer.m_MaxParticleSize === 2 && !renderer.m_AllowRoll && !renderer.m_ApplyActiveColorSpace
      && renderer.m_RenderMode === 0 && renderer.m_RenderAlignment === 2 && renderer.m_SortMode === 1
      && axes.every(axis => renderer.m_Pivot[axis] === 0 && renderer.m_Flip[axis] === 0)
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.cycles === 1
      && uv.tilesX === 4 && uv.tilesY === 4 && zeroCurve(uv.startFrame) === true
      && uv.frameOverTime.minMaxState === 3 && uv.frameOverTime.minScalar === 0 && uv.frameOverTime.scalar === f(.9999);
    const gridSheet = uv.mode === 0 && (worldCircleTumblingGrid || worldEdgeBurstAtlas || rotatedEdgeGridStretch || planarStretchAtlas || localWorldForceAtlas || worldLocalRandomGrid || localOrbitViewAtlas || localCircleWorldBurstRoll || ellipseLocalAtlas || flatEdgeAtlas || circleAxisLeaf || externalBoxBillboard || localConeWorldBillboard || localWorldBurstAtlas || shapeOnlyStretch || this.worldEdgeBirthParent || oldestStream || worldLocalStream || ([1, 2].includes(uv.tilesX) && uv.tilesY === 2)
      || (uv.tilesX === 2 && uv.tilesY === 1) || (localBillboard && localLifetimeRotationGrid)
      || (worldEventBillboard && this.distanceEmission && !this.source.ShapeModule.enabled
        && this.source.ShapeModule.type === 10 && uv.tilesX === 2 && uv.tilesY === 4
        && zeroCurve(uv.frameOverTime) && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .75)
      || ((worldCircleRoll || this.randomCircleBurstSpread && rotatingWorldLocal) && uv.tilesX === 2 && uv.tilesY === 4)
      || (this.staticPhysics && worldEventBillboard && uv.tilesX === 2 && uv.tilesY === 4
        && zeroCurve(uv.frameOverTime) && uv.startFrame.minMaxState === 0 && [.5, .625].includes(uv.startFrame.scalar))
      || (this.manualWorldBirth && worldEventBillboard && uv.tilesX === 2 && uv.tilesY === 4
        && zeroCurve(uv.frameOverTime) && uv.startFrame.minMaxState === 0 && uv.startFrame.scalar === .875)
      || (this.meshEdgeEmitter && worldEventBillboard && uv.tilesX === 2 && uv.tilesY === 3
        && uv.frameOverTime.minMaxState === 0 && [0, 3].includes(uv.startFrame.minMaxState))
      || (rolledWorldCircleGrid || ((worldCurveBillboard || isWorldLocalCurveGridBillboard(this.source, renderer)) && uv.tilesX === 3 && uv.tilesY === 3))
      || ((cameraBillboard || rotatingWorldBurst || worldDistance || velocityMesh || rollingNoiseCircle || localAxisEdgeAtlas)
        && [uv.tilesX, uv.tilesY].every(count => Number.isSafeInteger(count) && count > 0)));
    const randomizedFrame = ((this.worldMode === 'spine-event' && worldEventBillboard && isWorldRandomFrameBillboard(this.source, renderer, !!this.worldCollision))
      || worldCircleTumblingGrid || planarStretchAtlas || localCircleNoiseTrail || loopingLocalAtlas || localWorldForceAtlas || worldEdgeBurstAtlas || worldLocalRandomGrid || localOrbitViewAtlas || ellipseLocalAtlas || circleAxisLeaf || localConeWorldBillboard || cameraBillboard || rotatingWorldBurst || this.randomCircleBurstSpread && rotatingWorldLocal
      || (separateBillboardSize && worldEventBillboard && this.source.ShapeModule.type === 12)) && uv.frameOverTime.minMaxState === 3
      && [uv.frameOverTime.minScalar, uv.frameOverTime.scalar].every(value => Number.isFinite(value) && value >= 0);
    const fractionalRandomTile = this.worldMode === 'spine-event' && !this.local && !this.source.looping
      && (edgeViewStretch || (view && hasWorldBoxJitterAtlas(this.source))
        || (view && this.source.ShapeModule.type === 10
        && this.source.ShapeModule.arc.mode === 3 && zeroCurve(this.source.InitialModule.startRotation) === true
        && !this.source.RotationModule.enabled && renderer.m_AllowRoll && renderer.m_SortMode === 1
        && renderer.m_MaxParticleSize === .5 && renderer.m_UseCustomVertexStreams
        && renderer.m_VertexStreams.join(',') === '0,3,4,32'))
      && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && zeroCurve(uv.startFrame) === true
      && randomizedFrame && uv.frameOverTime.minScalar >= 0 && uv.frameOverTime.scalar <= 1 && uv.cycles === f(.0001);
    const fractionalBurstSheet = view && !this.local && this.worldMode === 'spine-event' && !this.source.looping
      && this.source.ShapeModule.type === 10 && this.source.ShapeModule.arc.mode === 3
      && this.source.EmissionModule.rateOverDistance.scalar === 0 && this.source.EmissionModule.m_Bursts.length === 1
      && !this.source.RotationModule.enabled && !renderer.m_AllowRoll && renderer.m_SortMode === 1
      && renderer.m_MaxParticleSize === .5 && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32'
      && uv.mode === 0 && uv.tilesX === 4 && uv.tilesY === 4 && uv.animationType === 0 && uv.rowMode === 1
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .25
      && randomizedFrame && uv.frameOverTime.minScalar === 0 && uv.frameOverTime.scalar === f(.9999) && uv.cycles === f(.0001);
    const fractionalConstantFrame = localCircleSpeedRoll || fractionalRandomTile || fractionalBurstSheet
      || (view && this.worldMode === 'spine-event' && isWorldCircleViewShortCycleAtlas(this.source, renderer))
      || (view && this.edgeRadiusSpeed > 0 && isWorldEdgeRadiusLoopBillboard(this.source, renderer))
      || (view && !this.local && this.worldMode === 'spine-event'
      && (([10, 12].includes(this.source.ShapeModule.type) && this.source.ShapeModule.randomPositionAmount === 5)
        || (this.explicitWorldBursts && this.source.ShapeModule.type === 10
          && this.source.ShapeModule.randomDirectionAmount === 1 && this.source.ShapeModule.randomPositionAmount === 0
          && !renderer.m_AllowRoll && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === .5))
      && uv.mode === 0 && uv.tilesX === 2 && uv.tilesY === 2 && randomizedFrame && uv.cycles === f(.0001));
    const curvedGrid = (externalBoxBillboard || localAxisEdgeAtlas || this.worldEdgeBirthParent || cameraBillboard || rollingNoiseCircle || oldestStream || worldLocalStream || shapeOnlyEdgeBillboard) && uv.mode === 0;
    const lifetimeFrame = localViewAtlas || (uv.frameOverTime.minMaxState === 1
      && (curvedGrid || (localBillboard && !!spriteFrames) || singleWorldSprite || localTiltedSpriteSequence
        || worldViewCircleSpriteSequence || (worldDistance && this.prewarmedCircleDistance)));
    const sheetRow = uv.mode === 0 && uv.animationType === 1 && uv.rowMode === 0 && Number.isInteger(uv.rowIndex)
      && uv.rowIndex! >= 0 && uv.rowIndex! < uv.tilesY ? uv.rowIndex! : undefined;
    const uniformXY = lossyScale[0] === lossyScale[1] || ((view || worldAlignedBurst || worldLocal || worldDistance || worldCurveBillboard || worldCircleRoll || worldNoiseAxes || worldLeafAxes || worldBurstAxes
      || (spineWorldStretch && worldStretch))
      && Math.abs(lossyScale[0] - lossyScale[1]) <= Math.max(lossyScale[0], lossyScale[1]) * 1e-6);
    const localTiltedSmokeView = view && this.worldMode === 'spine-event' && !renderer.m_AllowRoll
      && !renderer.m_ApplyActiveColorSpace && renderer.m_SortMode === 1 && renderer.m_MaxParticleSize === 100
      && hasLocalTiltedCircleBurst(this.source);
    const localLoopingNoiseView = view && this.worldMode === 'view-billboard' && !renderer.m_AllowRoll
      && renderer.m_MaxParticleSize === 10 && hasLocalLoopingHighNoiseView(this.source);
    const shape = this.source.ShapeModule;
    const externalCircleView = view && !this.local && (this.explicitWorldBursts || externalWorld)
      && !this.source.looping && !this.source.playOnAwake && !this.source.autoRandomSeed
      && this.source.scalingMode === 0 && shape.enabled && shape.type === 10
      && shape.radius.mode === 0 && shape.arc.value === 360 && (shape.arc.mode === 0 || this.worldParticleRibbon)
      && (!this.source.NoiseModule.enabled || this.worldParticleRibbon) && !this.source.ForceModule.enabled
      && rotation.enabled && !rotation.separateAxes && (rotation.curve.minMaxState === 0 || this.worldParticleRibbon)
      && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.tilesX === 2 && uv.tilesY === 2
      && uv.startFrame.minMaxState === 3 && uv.startFrame.minScalar === 0 && uv.startFrame.scalar === .5
      && zeroCurve(uv.frameOverTime) === true && renderer.m_AllowRoll && renderer.m_ApplyActiveColorSpace
      && renderer.m_MinParticleSize === 0 && renderer.m_MaxParticleSize === .5
      && renderer.m_UseCustomVertexStreams && renderer.m_VertexStreams.join(',') === '0,3,4,32';
    const sortByLifetime = renderer.m_SortMode === 3 && (localRectangleLoop || externalCircleView || radialCircleAtlas || debrisViewStretch || debrisForceView || externalBoxBillboard || localLoopingNoiseView || localWorldRate || worldLocal || (externalWorld && worldEventBillboard) || facingForceLeaf || controlledCircleView
      || (this.worldMode === 'spine-event' && view && isWorldLifetimeAtlasBillboard(this.source, renderer))
      || (this.explicitWorldBursts && hasWorldShapeOnlySphereDistance(this.source) && worldDistance));
    if ((legacyRampStream && !velocityMesh) || (this.worldAxisRotation && !radialSpriteBillboard && !worldLocalAxes && !worldNoiseAxes && !worldLeafAxes && !facingForceLeaf && !worldBurstAxes && !planarViewRotation && !debrisForceView && !(hierarchyScaledViewBurst && viewRotation3D))
      || (!radialSpriteBillboard && !velocityMesh && !cameraBillboard && !worldLocal && !localWorld && !localBillboard && !localAxisSprite && !externalBillboard && !worldStretch
        && (renderer.m_RenderMode !== 0 || renderer.m_RenderAlignment !== (this.local ? 2 : 1)
        || (renderer.m_AllowRoll && !rotatingWorldBurst && !worldEventBillboard)
        || (this.source.InitialModule.size3D && !((separateBillboardSize || animatedBurstSize) && worldEventBillboard)) || this.shapeOnlyScaling))
      || (!worldLocal && !oldestStream && !sortByLifetime && renderer.m_SortMode !== 1 && !((view || localBillboard) && renderer.m_SortMode === 0))
      || axes.some(axis => (!flipBillboard && renderer.m_Flip[axis])
        || (renderer.m_Pivot[axis] && !(axis === 'x' && localOrbitViewAtlas) && !(velocityMesh && (!this.local || legacyRampStream) && Number.isFinite(renderer.m_Pivot[axis])) && !(axis === 'x' && worldFixedLengthScalarStretch && worldStretch) && !(axis === 'y'
          && (originDistanceAxisSprite || radialSpriteBillboard || worldViewPivot || localRectangleLoop || (worldStretch && (spineWorldStretch ? Number.isFinite(renderer.m_Pivot.y) : Math.abs(renderer.m_Pivot.y) <= .5))
            || (circleViewStretch && Number.isFinite(renderer.m_Pivot.y))
            || ((stretched || viewLengthStretch) && this.worldMode === 'spine-event' && Math.abs(renderer.m_Pivot.y) <= .5)
            || (localCombinedStretch && Number.isFinite(renderer.m_Pivot.y))))))
      // These source roll paths retain the client's Gamma particle colors.
      || (!worldEdgeRollCurves && !radialSpriteBillboard && !cameraBillboard && !worldLocal && !worldDistance && !localBillboard && !localAxisSprite && !localWorldRoll && !localWorldGrid
        && (renderer.m_ApplyActiveColorSpace && !localCircleRangeView && !(localCombinedStretch && externalAxisCircleStretch) && !rotatingWorldBurst && !rollingNoiseCircle && !worldCircleRoll && !planarViewRotation && !worldBurstAxes && !awakeBirthBillboard && !gammaWorldCircleAtlas && !localCircleViewRotationAtlas && !localMeshEdgeView && !worldViewTumblingHalfAtlas
          && !(spineWorldStretch && worldStretch)
        || (renderer.m_MaxParticleSize !== 10 && !repeatedAtlas && !rollingWorldBurst && !collisionStretch && !(worldFixedLengthScalarStretch && worldStretch)
          && (renderer.m_MaxParticleSize !== 2 && !(worldEventBillboard && ([1, 5].includes(renderer.m_MaxParticleSize) || awakeBirthBillboard))
            || (!this.local && !worldAlignedBurst && !worldEventBillboard && !(spineWorldStretch && worldStretch))))))
       || (((view && !burstView) || (stretched && !externalStretch) || (worldLocal && !worldLocalStream))
        && ![.5, 10].includes(renderer.m_MaxParticleSize) && !worldCircleAxisSpeedView && !repeatedAtlas && !worldViewCircleSpriteSequence && !wideCircleViewAtlas && !(externalWorld && renderer.m_MaxParticleSize === 2) && !worldBoxBurstView && !localTiltedSmokeView
        && !(worldLocal && rollingSpineLocal && renderer.m_MaxParticleSize === 1) && !loopingLocalAtlas && !worldHalfAtlasAxes && !worldLocalCircleSizeTwo && !curveOrbitLocalFlip && !localConeViewSizeTwo && !localAxisEdgeAtlas && !shapeOnlyDistanceSprite && !localWorldBurstAtlas && !localWorldForceAtlas && !worldEdgeBurstAtlas)
      || (localBillboard && !(Number.isFinite(renderer.m_MaxParticleSize) && renderer.m_MaxParticleSize > 0))
      || renderer.m_MinParticleSize !== 0 || !(viewWidth > 0)
      || !renderer.m_UseCustomVertexStreams || (!streamDissolve && !shapelessStandardStream && !localViewAtlas && !localTiltedSpriteSequence && !worldViewCircleSpriteSequence
        && renderer.m_VertexStreams.join(',') !== (legacyRampStream ? '0,3,4,34,35' : '0,3,4,32'))
      || lossyScale.length !== 3 || lossyScale.some((value, index) =>
        !Number.isFinite(value) || (!(value > 0) && !(index === 2 && (flattened || (value === 0 && (fixedBoxWorldStretch || fixedCircleWorldStretch || noiseWorldStretch) && worldStretch)))))
      || (!radialSpriteBillboard && !stretched && !viewLengthStretch && !velocityMesh && !uniformXY && !(collisionStretch && worldStretch)
        && !scalarNoiseWorldStretch && !worldEventAxisScale && !worldLocalRollScale && !distanceCircleAxisSize && !(separateBillboardSize && worldLocal)
        && !flattenedViewSphere && !worldViewAxisSize && !facingForceLeaf && !worldCircleTumblingGrid)
      || (lossyScale[2] !== 1 && !localCircleWorldBurstRoll && !localCircleDebris && !radialSpriteBillboard && !view && !stretched && !viewLengthStretch && !worldStretch && !worldLocal && !flattened && !distanceBillboard
        && !localWorldRectangleSize && !localRectangleAxisSize && !worldAlignedBurst && !worldEventBillboard && !velocityMesh && !facingForceLeaf)
       || (!this.local && !radialSpriteBillboard && !view && !radialCircleAtlasStretch && !rectangleViewStretch && !burstViewStretch && !debrisViewStretch && !worldDistance && !externalBoxBillboard && !rotatingWorldBurst && !rotatingWorldLocal && !worldCurveBillboard && !worldCircleRoll && !worldNoiseAxes && !worldLeafAxes && !facingForceLeaf && !worldBurstAxes && !worldLocalAxes && !worldConeVolumeSpin
        && (this.source.RotationModule.enabled || this.source.RotationBySpeedModule?.enabled))
      || (!this.local && this.particles.some(p => (!radialSpriteBillboard && !view && !worldDistance && !worldStretch && !viewLengthStretch && !rotatingWorldBurst && !rotatingWorldLocal
        && !worldEventBillboard && !facingForceLeaf && !worldLocalAxes && p.rotation !== 0)
        || (!worldToCamera && p.position.z !== 0)))
      || (!fullTexture && (!uv.enabled || !(gridSheet || spriteSheet) || (uv.timeMode !== 0 && spriteFramesPerSecond === undefined)
      || (uv.animationType !== 0 && sheetRow === undefined) || uv.flipU || uv.flipV
      || ((!spriteSheet || spriteFrames) && ((uv.frameOverTime.minMaxState !== 0 && !randomizedFrame && !lifetimeFrame)
        || (animatedSheet ? uv.frameOverTime.scalar < 0 : uv.frameOverTime.scalar !== 0)
        || (uv.startFrame.minMaxState !== 0
          && !((radialCircleAtlas || worldEllipseStartFrame || shapeOnlyDistanceSprite || localWorldRate || localWorldBurstAtlas || externalWorldBoxAtlas || cameraBillboard || rotatingWorldBurst || rotatingWorldLocal || localBillboard || localGridLifetimeAxes || localAtlasRoll || worldDistance || worldCurveBillboard || rolledWorldCircleGrid || worldConeVolumeSpin || worldFlatCircleSpriteFrames || circleBurstSpriteSequence || rotatedEdgeGridStretch || !!this.meshEdgeEmitter
              || (this.randomCircleBurstSpread && rotatingWorldLocal && uv.tilesX === 2 && uv.tilesY === 2 && randomizedFrame)
              || ((this.circlePositionJitter || this.worldEdgeBurstSpread) && worldEventBillboard && uv.tilesX === 2 && uv.tilesY === 2
                && zeroCurve(uv.frameOverTime) === true))
            && uv.startFrame.minMaxState === 3))))
      || (uv.cycles !== 1 && !fractionalConstantFrame && !(shapeOnlyEdgeBillboard && Number.isSafeInteger(uv.cycles) && uv.cycles > 0)))))
      throw new Error('Unverified particle render mode or texture sheet');
    const positions: Vector[] = [], colors: CharacterWorldParticle['startColor'][] = [];
    const uv0: { x: number; y: number; z: number; w: number }[] = [], triangles: number[] = [];
    const particleData = streamDissolve || legacyRampStream ? [] as number[][] : undefined;
    const dualCustom = isWorldDualCustomBillboard(this.source, renderer);
    const distanceSortedRamp = worldLocalStream && renderer.m_SortMode === 1 && (mixedCircleRamp || hasWorldRampCustom2(this.source));
    const compactRampCustom2 = (distanceSortedRamp && !mixedCircleRamp) || (oldestStream && hasWorldRampCustom2(this.source));
    const customStream = this.source.CustomDataModule;
    // The packed vertex layout still has slots for the disabled Custom1.zw and Custom2 channels.
    const padInactiveCustomChannels = rectangleViewStretch || localCircleDissolveView || worldPrewarmedDissolveView || (worldLocalStream && (oldestStream || mixedCircleRamp || hasWorldForceCircleStream(this.source))
      && customStream.enabled && customStream.mode0 === 1 && [2, 4].includes(customStream.vectorComponentCount0) && customStream.mode1 === 0);
    const particleCustomData = radialSmoke || padInactiveCustomChannels || compactRampCustom2
      || ((oldestStream || dualCustom || ((circleAxisLeaf || rectangleRoll) && rawStream)) && customStream.vectorComponentCount0 === 4)
      ? [] as number[][] : undefined;
    const localStretchScale = localCombinedStretch ? hierarchyScale(localToWorld!) : null;
    // View-aligned particles on a flat Local hierarchy use its XY scale.
    const flattenedLocalStretch = localCombinedStretch && this.local
      && (this.randomCircleDirection || this.edgeRadiusSpeed > 0) && renderer.m_RenderAlignment === 0;
    if (localStretchScale && (localStretchScale.some((scale, axis) => !Number.isFinite(scale)
      || (scale <= 0 && !(flattenedLocalStretch && axis === 2 && scale === 0)))
      || (!localCircleStretch && !isLocalTwoAxisOrbitViewStretch(this.source, renderer) && Math.abs(localStretchScale[0] - localStretchScale[1])
        > Math.max(localStretchScale[0], localStretchScale[1]) * 1e-6)))
      throw new Error('Unsupported Local combined stretch hierarchy scale');
    const meshScale = velocityMesh ? (this.local ? hierarchyScale(localToWorld!) : lossyScale) : null;
    const billboardScale = localBillboard ? hierarchyScale(localToWorld) : null;
    let emitterBasis: number[] | undefined;
    if (worldNoiseAxes || worldLeafAxes || worldBurstAxes) {
      // World-aligned billboards use the original XYZ particle rotation in
      // the global plane, independent of the current emitter orientation.
      emitterBasis = identity;
    } else if (worldLocalAxes) {
      const [sx, sy, sz] = lossyScale;
      const m = localToWorld!;
      const right = { x: m[0] / sx, y: m[1] / sx, z: m[2] / sx };
      const up = { x: m[4] / sy, y: m[5] / sy, z: m[6] / sy };
      // A flattened source transform still supplies the local billboard plane.
      const forward = sz ? { x: m[8] / sz, y: m[9] / sz, z: m[10] / sz }
        : characterParticleNormalize({ x: right.y * up.z - right.z * up.y, y: right.z * up.x - right.x * up.z,
          z: right.x * up.y - right.y * up.x });
      emitterBasis = [right.x, right.y, right.z, 0, up.x, up.y, up.z, 0, forward.x, forward.y, forward.z];
    }
    const localAxisSizeLimit = localAxisSprite
      ? viewWidth * renderer.m_MaxParticleSize / Math.max(...hierarchyScale(localToWorld)) : Infinity;
    const viewScale = shapeOnlyStretch || localGridLifetimeAxes || this.distanceShapeScaling || shapeOnlyEdgeBillboard ? 1
      : this.local && (view || localWorld || stretched) && localToWorld ? hierarchyScale(localToWorld)[0] : lossyScale[0];
    const localViewHeightScale = (localViewAxisSize || localWorldRectangleSize) ? hierarchyScale(localToWorld!)[1] : undefined;
    if (meshScale?.some(value => !Number.isFinite(value) || value <= 0))
      throw new Error('Local particle mesh requires a nonzero hierarchy scale');
    if (billboardScale?.slice(0, 2).some(value => !Number.isFinite(value) || value <= 0))
      throw new Error('Local particle billboard requires a nonzero plane scale');
    const center = (position: Vector): Vector => this.shapeOnlyScaling && meshScale
      ? { x: position.x / meshScale[0], y: position.y / meshScale[1], z: position.z / meshScale[2] } : position;
    // Native D65569..D65683: orthographic camera-space depth + near plane,
    // capped at -1e-6; D74920 compares the raw uint32 key then uint32 index,
    // both descending. Preserve float rounding before converting the key bits.
    if (worldToCamera && (worldToCamera.length !== 16 || worldToCamera[2] !== 0 || worldToCamera[6] !== 0 || worldToCamera[10] !== -1
      || worldToCamera[14] !== -1000))
      throw new Error('Unverified particle sort camera orientation');
    const words = new DataView(new ArrayBuffer(4));
    const depth = (index: number) => {
      const position = center(this.particles[index].position);
      return this.local && localToWorld ? f(this.direction(position, localToWorld).z + localToWorld[14]) : position.z;
    };
    const key = (index: number) => {
      // CharacterEffectProbe's verified viewer camera has nearClipPlane=.1.
      // Camera data +E4 -> render job +13C (3FBB36/D6A8BE), added before the particle.
      words.setFloat32(0, Math.min(f(f(depth(index) * worldToCamera![10]) + f(f(worldToCamera![14]) + f(.1))), f(-1e-6)), true);
      return words.getUint32(0, true);
    };
    const order = this.particles.map((_p, index) => index);
    // Draw the oldest stream particles last, using the opposite lifetime order from YoungestInFront.
    if ((worldLocalStream && !radialSmoke && !distanceSortedRamp && !gridCustomStream && !sphereDistanceAtlas) || oldestStream || localAxisEdgeAtlas || loopingLocalAtlas) order.sort((a, b) => this.particles[b].remainingLifetime - this.particles[a].remainingLifetime);
    else if (sortByLifetime) order.sort((a, b) => this.particles[a].remainingLifetime - this.particles[b].remainingLifetime);
    else if (renderer.m_SortMode === 1) {
      if (worldToCamera) order.sort((a, b) => key(b) - key(a) || b - a);
      else if (localToWorld) order.sort((a, b) => depth(b) - depth(a) || b - a);
      else order.reverse();
    }
    for (const index of order) {
      const p = this.particles[index], appearance = this.renderAppearance(p);
      const startFrame = !uv.enabled ? 0 : uv.startFrame.minMaxState === 3
        ? curve(uv.startFrame, 0, salted(p.randomSeed, uvStartFrameSalt).nextFloat()) : uv.startFrame.scalar;
      let frameOffset = uv.frameOverTime.scalar;
      if (randomizedFrame) frameOffset = curve(uv.frameOverTime, 0, salted(p.randomSeed, uvFrameOverTimeSalt).nextFloat());
      if (lifetimeFrame) {
        const age = f(p.agePercent * f(.01));
        const blend = localViewAtlas ? salted(p.randomSeed, uvFrameOverTimeSalt).nextFloat() : 0;
        frameOffset = curve(uv.frameOverTime, age - Math.floor(age), blend);
      }
      // Source constant frames do not vary with the age cycle multiplier.
      const frameWithOffset = f(startFrame + f(frameOffset * (fractionalConstantFrame ? 1 : uv.cycles)));
      const frame = animatedSheet ? frameWithOffset - Math.floor(frameWithOffset) : startFrame;
      const tile = sheetRow === undefined ? Math.floor(f(frame * uv.tilesX * uv.tilesY))
        : sheetRow * uv.tilesX + Math.floor(f(frame * uv.tilesX));
      const tileLeft = f((tile % uv.tilesX) / uv.tilesX);
      const tileTop = f(1 - f(Math.floor(tile / uv.tilesX) / uv.tilesY));
      let spriteIndex = spriteFrames ? Math.min(spriteFrames.length - 1, Math.floor(frame * spriteFrames.length)) : 0;
      if (spriteFrames && spriteFramesPerSecond !== undefined) {
        // Unity FPS mode advances the fractional starting Sprite index by age in seconds.
        const ageSeconds = f(p.startLifetime - p.remainingLifetime);
        const frameIndex = f(f(startFrame * spriteFrames.length) + f(ageSeconds * spriteFramesPerSecond));
        spriteIndex = Math.floor(frameIndex) % spriteFrames.length;
      }
      const [left, bottom, right, top] = fullTexture ? [0, 0, 1, 1] : spriteSheet ? spriteFrames?.[spriteIndex] ?? sprite!.uvRect
        : [tileLeft, f(tileTop - f(1 / uv.tilesY)), f(tileLeft + f(1 / uv.tilesX)), tileTop];
      const start = positions.length;
      if (meshScale && sourceMesh) {
        const { x, y, z } = rectangleVelocityMesh || localBoxVelocityMesh || shapeOnlyDistanceNoiseMesh || this.externalLoopingCircleMesh ? {
          x: f(p.velocity.x + p.animatedVelocity.x), y: f(p.velocity.y + p.animatedVelocity.y), z: f(p.velocity.z + p.animatedVelocity.z),
        } : p.velocity;
        const speed = Math.hypot(x, y, z), horizontal = Math.hypot(x, z);
        const forward = speed ? [x / speed, y / speed, z / speed] : [0, 0, 1];
        const axisX = horizontal ? [z / horizontal, 0, -x / horizontal] : [1, 0, 0];
        const axisY = [forward[1] * axisX[2], forward[2] * axisX[0] - forward[0] * axisX[2], -forward[1] * axisX[0]];
        const size = axes.map((axis, component) => appearance.size[axis]
          * (this.shapeOnlyScaling || this.worldShapeOnlyRectangle || shapeOnlyVelocityMesh ? 1 : meshScale[component]));
        const position = center(p.position);
        for (const [vertex, [vx, vy, vz]] of sourceMesh.positions.entries()) {
          // The pivot is in particle-size units in the mesh's axes, before velocity alignment.
          // Local mesh vertices go through the node matrix after this step.
          const px = this.local && !legacyRampStream ? vx : vx - renderer.m_Pivot.x;
          const py = this.local && !legacyRampStream ? vy : vy - renderer.m_Pivot.y;
          const pz = this.local && !legacyRampStream ? vz : vz - renderer.m_Pivot.z;
          const offset = (axis: number) => (px * size[0] * axisX[axis] + py * size[1] * axisY[axis]
            + pz * size[2] * forward[axis]) / (this.local ? meshScale[axis] : 1);
          positions.push({ x: f(position.x + offset(0)), y: f(position.y + offset(1)), z: f(position.z + offset(2)) });
          const [u, v] = sourceMesh.uv[vertex];
          uv0.push({ x: f(left + u * (right - left)), y: f(bottom + v * (top - bottom)), z: p.custom1!.x, w: p.custom1!.y });
          if (legacyRampStream) {
            const custom = this.source.CustomDataModule;
            particleData!.push([custom.vector0_2!.scalar, custom.vector0_3!.scalar, custom.vector1_0!.scalar]);
          }
          colors.push(appearance.color);
        }
        triangles.push(...sourceMesh.indices.map(index => start + index));
        continue;
      }
      const size = viewLengthStretch ? f(appearance.size.y * (shapeOnlyStretch ? 1 : lossyScale[1]))
        : f((stretched || worldStretch ? appearance.size.y : appearance.size.x) * viewScale);
      const half = f((cameraBillboard || worldLocal || worldDistance || localWorld || worldAlignedBurst || worldEventBillboard || worldStretch || facingSizedCircle
        ? Math.min(size, viewWidth * renderer.m_MaxParticleSize) : Math.min(size, localAxisSizeLimit)) * .5);
      const halfHeight = facingSizedCircle || worldEventAxisScale || worldLocalRollScale || distanceCircleAxisSize || animatedBurstSize || (separateBillboardSize && worldLocal)
        ? f(Math.min(f(appearance.size.y * lossyScale[1]), viewWidth * renderer.m_MaxParticleSize) * .5) : half;
      if (radialSpriteBillboard) {
        const matrix = localToWorld!;
        const position = this.local ? this.direction(p.position, matrix) : p.position;
        const origin = this.local
          ? { x: f(position.x + matrix[12]), y: f(position.y + matrix[13]), z: f(position.z + matrix[14]) }
          : position;
        const { x, y, z } = p.rotation3D ?? { x: 0, y: 0, z: f(p.rotation * degrees) };
        const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([-x, -y, -z]), [1, 1, 1]);
        const scale = this.local ? hierarchyScale(matrix) : lossyScale;
        const extent = Math.max(appearance.size.x * scale[0], appearance.size.y * scale[1]);
        const fit = extent > 0 ? Math.min(1, viewWidth * renderer.m_MaxParticleSize / extent) * .5 : .5;
        for (const [sx, sy] of billboardCorners) {
          const corner = { x: sx * appearance.size.x * fit, y: (sy - 2 * renderer.m_Pivot.y) * appearance.size.y * fit, z: 0 };
          const offset = this.direction(this.direction(corner, rotation), matrix);
          positions.push({ x: f(origin.x + offset.x), y: f(origin.y + offset.y), z: f(origin.z + offset.z) });
          colors.push(appearance.color);
        }
      } else if (localCombinedStretch) {
        const position = this.direction(p.position, localToWorld!);
        for (const [index, axis] of axes.entries()) position[axis] = f(position[axis] + localToWorld![12 + index]);
        const velocity = this.direction({ x: f(p.velocity.x + p.animatedVelocity.x), y: f(p.velocity.y + p.animatedVelocity.y),
          z: f(p.velocity.z + p.animatedVelocity.z) }, localToWorld!);
        const direction = characterParticleNormalize(velocity);
        const transverse = characterParticleNormalize({ x: velocity.y, y: -velocity.x, z: 0 });
        const width = Math.min((localScalarCircleStretch ? appearance.size.x : appearance.size.y)
          * localStretchScale![1], viewWidth * renderer.m_MaxParticleSize) * .5;
        const size = appearance.size.x * localStretchScale![0];
        // Original BakeMesh: the velocity tail starts at the particle, while
        // Pivot offsets by twice the un-stretched size, rather than tail length.
        for (const [along, across] of stretchedCorners) {
          const offset = (axis: 'x' | 'y' | 'z') => 2 * renderer.m_Pivot.y * size * direction[axis]
            - along * (size * lengthScale * direction[axis] + velocityScale * velocity[axis])
            + across * width * transverse[axis];
          positions.push({ x: f(position.x + offset('x')), y: f(position.y + offset('y')), z: f(position.z + offset('z')) });
          colors.push(appearance.color);
        }
      } else if (circleViewStretch) {
        const velocity = { x: p.velocity.x + p.animatedVelocity.x, y: p.velocity.y + p.animatedVelocity.y,
          z: p.velocity.z + p.animatedVelocity.z };
        const direction = characterParticleNormalize(velocity);
        const cameraDepth = p.position.z - worldToCamera![14];
        // The original Stretch job projects velocity along the camera-to-head
        // ray for its transverse axis, including velocity towards the camera.
        const transverse = characterParticleNormalize({ x: velocity.y - p.position.y * velocity.z / cameraDepth,
          y: -velocity.x + p.position.x * velocity.z / cameraDepth, z: 0 });
        const size = appearance.size.x * viewScale;
        const length = Math.min(size * lengthScale + Math.hypot(velocity.x, velocity.y, velocity.z) * velocityScale,
          viewWidth * renderer.m_MaxParticleSize);
        // Source BakeMesh (View and Local): the head starts at the particle;
        // Pivot translates by twice its un-stretched size, including values >1.
        for (const [along, across] of stretchedCorners) {
          const offset = 2 * renderer.m_Pivot.y * size - along * length;
          positions.push({ x: f(p.position.x + offset * direction.x + across * transverse.x * half),
            y: f(p.position.y + offset * direction.y + across * transverse.y * half),
            z: f(p.position.z + offset * direction.z) });
          colors.push(appearance.color);
        }
      } else if (viewLengthStretch) {
        // View alignment uses the camera plane for the transverse axis, and
        // the original particle velocity for the longitudinal stretch.
        const velocity = { x: p.velocity.x + p.animatedVelocity.x, y: p.velocity.y + p.animatedVelocity.y,
          z: p.velocity.z + p.animatedVelocity.z };
        const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
        const direction = speed ? characterParticleNormalize(velocity) : { x: 1, y: 0, z: 0 };
        const tangent = Math.hypot(direction.x, direction.y);
        const widthX = tangent ? -direction.y * half / tangent : half;
        const widthY = tangent ? direction.x * half / tangent : 0;
        const length = Math.min(appearance.size.x * viewScale * lengthScale + speed * velocityScale,
          viewWidth * renderer.m_MaxParticleSize) * .5;
        for (const [along, across] of billboardCorners) {
          const offset = (along - 2 * renderer.m_Pivot.y) * length;
          positions.push({ x: f(p.position.x + offset * direction.x + across * widthX),
            y: f(p.position.y + offset * direction.y + across * widthY),
            z: f(p.position.z + offset * direction.z) });
          colors.push(appearance.color);
        }
      } else if (worldStretch) {
        const x = p.velocity.x + (planarWorldStretch ? p.animatedVelocity.x : 0);
        const y = p.velocity.y + (planarWorldStretch ? p.animatedVelocity.y : 0);
        const speed = Math.hypot(x, y);
        const dx = speed ? x / speed : 1, dy = speed ? y / speed : 0;
        const length = Math.min(appearance.size.x * viewScale * lengthScale + speed * velocityScale,
          viewWidth * renderer.m_MaxParticleSize) * .5;
        // For nonuniform World stretch, X controls the length term while
        // each perpendicular width component uses its own axis scale.
        const halfY = (collisionStretch || scalarNoiseWorldStretch) && lossyScale[0] !== lossyScale[1]
          ? f(Math.min(appearance.size.y * lossyScale[1], viewWidth * renderer.m_MaxParticleSize) * .5) : half;
        for (const [along, across] of billboardCorners) {
          const offset = (along - 2 * renderer.m_Pivot.y) * length;
          const width = across - 2 * renderer.m_Pivot.x;
          positions.push({ x: f(p.position.x + offset * dx - width * half * dy),
            y: f(p.position.y + offset * dy + width * halfY * dx), z: p.position.z });
          colors.push(appearance.color);
        }
      } else if (stretched) {
        const position = this.local ? this.direction(p.position, localToWorld!) : p.position;
        if (this.local) for (const [index, axis] of axes.entries()) position[axis] += localToWorld![12 + index];
        const totalVelocity = {
          x: p.velocity.x + p.animatedVelocity.x, y: p.velocity.y + p.animatedVelocity.y, z: p.velocity.z + p.animatedVelocity.z,
        };
        const velocity = this.local ? this.direction(totalVelocity, localToWorld!) : totalVelocity;
        const pz = position.z - worldToCamera[14];
        const dx = pz * velocity.y - (position.y + worldToCamera[13]) * velocity.z;
        const dy = (position.x + worldToCamera[12]) * velocity.z - pz * velocity.x;
        const widthScale = Math.hypot(dx, dy);
        const wx = widthScale ? -dx * half / widthScale : 0;
        const wy = widthScale ? -dy * half / widthScale : 0;
        for (const [along, across] of stretchedCorners) {
          const stretch = (along - renderer.m_Pivot.y) * velocityScale;
          positions.push({ x: f(position.x - stretch * velocity.x + across * wx),
            y: f(position.y - stretch * velocity.y + across * wy),
            z: f(position.z - stretch * velocity.z) });
          colors.push(appearance.color);
        }
      } else if (facing) {
        // Facing billboards look at the eye even under an orthographic projection.
        const normal = characterParticleNormalize({ x: p.position.x + worldToCamera[12],
          y: p.position.y + worldToCamera[13], z: p.position.z - worldToCamera[14] });
        const right = characterParticleNormalize({ x: normal.z, y: 0, z: -normal.x });
        const up = { x: normal.y * right.z, y: normal.z * right.x - normal.x * right.z, z: -normal.y * right.x };
        const angles = facingForceLeaf ? p.rotation3D : undefined;
        const rotation = angles && characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([-angles.x, -angles.y, -angles.z]), [1, 1, 1]);
        for (const [sx, sy] of billboardCorners) {
          if (rotation) {
            const baseHalf = half / lossyScale[0];
            const baseHalfY = facingSizedCircle ? halfHeight / lossyScale[1] : baseHalf;
            const rotated = this.direction({ x: sx * baseHalf, y: sy * baseHalfY, z: 0 }, rotation);
            const corner = { x: rotated.x * lossyScale[0], y: rotated.y * lossyScale[1], z: rotated.z * lossyScale[2] };
            positions.push({
              x: f(p.position.x + corner.x * right.x + corner.y * up.x + corner.z * normal.x),
              y: f(p.position.y + corner.x * right.y + corner.y * up.y + corner.z * normal.y),
              z: f(p.position.z + corner.x * right.z + corner.y * up.z + corner.z * normal.z),
            });
          } else {
            positions.push({ x: f(p.position.x + half * (sx * right.x + sy * up.x)),
              y: f(p.position.y + half * sy * up.y), z: f(p.position.z + half * (sx * right.z + sy * up.z)) });
          }
          colors.push(appearance.color);
        }
      } else if (emitterBasis) {
        const { x, y, z } = p.rotation3D!;
        const sign = this.worldTwoCurveAxes ? -1 : 1;
        const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([sign * x, sign * y, sign * z]), [1, 1, 1]);
        for (const [sx, sy] of billboardCorners) {
          const scaleBasis = this.worldTwoCurveAxes || animatedBurstSize || worldCircleTumblingGrid;
          const basisHalfX = scaleBasis ? half / lossyScale[0] : half;
          const basisHalfY = animatedBurstSize ? halfHeight / lossyScale[1] : basisHalfX;
          const rotated = this.direction({ x: sx * basisHalfX, y: sy * basisHalfY, z: 0 }, rotation);
          if (scaleBasis) for (const [index, axis] of axes.entries()) rotated[axis] *= lossyScale[index];
          const offset = this.direction(rotated, emitterBasis);
          positions.push({ x: f(p.position.x + offset.x), y: f(p.position.y + offset.y), z: f(p.position.z + offset.z) });
          colors.push(appearance.color);
        }
      } else if (worldLocal) {
        const pivotY = originDistanceAxisSprite ? 2 * renderer.m_Pivot.y : 0;
        const angle = rotatingWorldLocal ? p.rotation3D!.z * Math.PI / 180 : 0;
        const c = Math.cos(angle), s = Math.sin(angle);
        for (const [sx, sy] of billboardCorners) {
          const offset = this.direction({
            x: (c * sx - s * sy) * half / lossyScale[0],
            y: (s * sx + c * (sy - pivotY)) * halfHeight / lossyScale[1],
            z: 0,
          }, localToWorld);
          positions.push({ x: f(p.position.x + offset.x), y: f(p.position.y + offset.y), z: f(p.position.z + offset.z) });
          colors.push(appearance.color);
        }
      } else if (worldDistance || externalBoxBillboard || (worldEventBillboard && p.rotation3D?.z)) {
        // World-aligned quads use Unity's ZXY rotation with negated emitter angles.
        const { x, y, z } = p.rotation3D!;
        const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([-x, -y, -z]), [1, 1, 1]);
        for (const [sx, sy] of billboardCorners) {
          const offset = this.direction({ x: sx * half, y: sy * halfHeight, z: 0 }, rotation);
          positions.push({ x: f(p.position.x + offset.x), y: f(p.position.y + offset.y), z: f(p.position.z + offset.z) });
          colors.push(appearance.color);
        }
      } else if (localBillboard && billboardScale) {
        const width = appearance.size.x * billboardScale[0], height = appearance.size.y * billboardScale[1];
        const extent = Math.max(width, height);
        const scale = extent ? Math.min(1, viewWidth * renderer.m_MaxParticleSize / extent) : 1;
        const angle = p.rotation3D!.z * Math.PI / 180;
        const c = Math.cos(angle), s = Math.sin(angle);
        const position = this.direction(p.position, localToWorld!);
        const rotation = localCircleNoiseTrail ? characterEffectTrs([0, 0, 0],
          characterEffectEulerQuaternion([p.rotation3D!.x, p.rotation3D!.y, p.rotation3D!.z]), [1, 1, 1]) : undefined;
        for (const [sx, sy] of billboardCorners) {
          const x = sx * appearance.size.x * scale * .5, y = sy * appearance.size.y * scale * .5;
          const offset = rotation ? this.direction({ x, y, z: 0 }, rotation) : { x: c * x - s * y, y: s * x + c * y, z: 0 };
          const corner = this.direction(offset, localToWorld!);
          positions.push({ x: f(position.x + localToWorld![12] + corner.x),
            y: f(position.y + localToWorld![13] + corner.y), z: f(position.z + localToWorld![14] + corner.z) });
          colors.push(appearance.color);
        }
      } else if (view || localWorld) {
        const position = localToWorld ? this.direction(p.position, localToWorld) : p.position;
        const x = position.x + (localToWorld?.[12] ?? 0);
        const y = position.y + (localToWorld?.[13] ?? 0);
        const z = position.z + (localToWorld?.[14] ?? 0);
        if (viewRotation3D) {
          const angles = p.rotation3D!;
          const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([-angles.x, -angles.y, -angles.z]), [1, 1, 1]);
          const halfHeight = hierarchyScaledViewBurst || worldCircleAxisSpeedView
            ? Math.min(appearance.size.y * lossyScale[1], viewWidth * renderer.m_MaxParticleSize) * .5 : half;
          for (const [sx, sy] of billboardCorners) {
            const corner = this.direction({ x: sx * half, y: sy * halfHeight, z: 0 }, rotation);
            positions.push({ x: f(x + corner.x), y: f(y + corner.y), z: f(z + corner.z) });
            colors.push(appearance.color);
          }
        } else {
          const angle = p.rotation3D!.z * Math.PI / 180;
          const c = Math.cos(angle), s = Math.sin(angle);
          const heightScale = flattenedViewSphere || worldViewAxisSize ? lossyScale[1] : viewScale;
          const halfHeight = rawStream || worldSize3D || flattenedViewSphere || worldViewAxisSize || localViewAxisSize || localWorldRectangleSize
            ? Math.min(appearance.size.y * (localViewHeightScale ?? heightScale), viewWidth * renderer.m_MaxParticleSize) * .5 : half;
          const pivotY = worldViewPivot || localRectangleLoop ? renderer.m_Pivot.y : 0;
          const pivotX = localOrbitViewAtlas ? renderer.m_Pivot.x : 0;
          for (const [sx, sy] of billboardCorners) {
            const height = (sy - 2 * pivotY) * halfHeight;
            const width = (sx - 2 * pivotX) * half;
            positions.push({ x: f(x + width * c + height * s),
              y: f(y + height * c - width * s), z: f(z) });
            colors.push(appearance.color);
          }
        }
      } else {
        const rotation = this.local || rotatingWorldBurst ? characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion(
          (localGridLifetimeAxes || localTumblingHalfAtlas || localTiltedSpriteSequence) ? [-p.rotation3D!.x, -p.rotation3D!.y, -p.rotation3D!.z]
            : [p.rotation3D!.x, p.rotation3D!.y, p.rotation3D!.z]), [1, 1, 1]) : null;
        const height = externalBillboard ? .5 * appearance.size.y : halfHeight;
        for (const [sx, sy] of billboardCorners) {
          const corner = { x: sx * half, y: sy * height, z: 0 };
          const offset = rotation ? this.direction(corner, rotation) : corner;
          positions.push({ x: f(p.position.x + offset.x), y: f(p.position.y + offset.y), z: f(p.position.z + offset.z) });
          colors.push(appearance.color);
        }
      }
      const flipRandom = flipBillboard && new Random(p.randomSeed);
      const flipX = flipRandom && renderer.m_Flip.x > flipRandom.nextFloat();
      const flipY = flipRandom && renderer.m_Flip.y > flipRandom.nextFloat();
      const dissolve = rawStream ? characterParticleCustom1Curve(this.source.CustomDataModule.vector0_2, f(p.agePercent * f(.01)), p.randomSeed, 2) : 0;
      for (const [sx, sy] of billboardCorners) {
        const rightCorner = (sx > 0) !== flipX;
        const bottomCorner = (sy < 0) !== flipY;
        uv0.push({ x: rightCorner ? right : left, y: bottomCorner ? bottom : top, z: p.custom1!.x, w: worldViewCircleSpriteSequence ? 0 : p.custom1!.y });
        if (particleCustomData) {
          const custom = this.source.CustomDataModule, age = f(p.agePercent * f(.01));
          // The smoke material reads C1.zw for dissolve tiling and C2.yz
          // for intensity and Sub texture roll. Its dissolve amount is C1.x.
          particleCustomData.push(radialSmoke ? [
            characterParticleCustom1Curve(custom.vector0_2, age, p.randomSeed, 2),
            characterParticleCustom1Curve(custom.vector0_3, age, p.randomSeed, 3),
            characterParticleCustom2Curve(custom.vector1_1, age, p.randomSeed, 1),
            characterParticleCustom2Curve(custom.vector1_2, age, p.randomSeed, 2),
          ] : padInactiveCustomChannels ? [
            custom.vectorComponentCount0 === 4 ? characterParticleCustom1Curve(custom.vector0_2, age, p.randomSeed, 2) : 0,
            custom.vectorComponentCount0 === 4 ? characterParticleCustom1Curve(custom.vector0_3, age, p.randomSeed, 3) : 0, 0, 0]
            : compactRampCustom2 ? [0, 0, curve(custom.vector1_0!, age), 0]
            : [characterParticleCustom1Curve(custom.vector0_2, age, p.randomSeed, 2),
            characterParticleCustom1Curve(custom.vector0_3, age, p.randomSeed, 3),
            ...(dualCustom ? [curve(custom.vector1_0!, age), curve(custom.vector1_1!, age)] : [])]);
        }
        if (particleData) {
          if (rawStream) {
            particleData.push([Number(rightCorner), 1 - Number(bottomCorner), dissolve]);
            continue;
          }
          // UV2 carries the adjacent flipbook tile, while AgePercent remains per particle.
          const next = (tile + 1) % (uv.tilesX * uv.tilesY);
          const u = (next % uv.tilesX + Number(rightCorner)) / uv.tilesX;
          const v = 1 - (Math.floor(next / uv.tilesX) + Number(bottomCorner)) / uv.tilesY;
          particleData.push([u, v, Math.min(1, f(p.agePercent * f(.01)))]);
        }
      }
      triangles.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
    return { positions, colors, uv0, triangles, particleData, particleCustomData, worldSpace: radialSpriteBillboard || view || localWorld || localBillboard || localCombinedStretch || (this.local && stretched),
      ...(spriteSheet ? { texture: sprite!.texture } : {}) };
  }
  private worldRotatingMesh(source: ParticleMesh, scale: readonly number[], camera: readonly number[], sortMode: number,
    worldAligned = false, localPaperToWorld?: ArrayLike<number>, pivot?: Vector) {
    const positions: Vector[] = [], colors: CharacterWorldParticle['startColor'][] = [];
    const uv0: { x: number; y: number; z: number; w: number }[] = [], triangles: number[] = [];
    const particleData: number[][] | undefined = worldAligned && !this.source.CustomDataModule.enabled ? undefined : [];
    const particleCustomData: number[][] | undefined = this.worldViewPaperMesh || this.worldDisplacedCircleMesh ? [] : undefined;
    // Original BakeMesh: source vertices -> particle Euler -> render alignment.
    // World simulation keeps the centers and ignores the emitter's facing yaw.
    const basis = worldAligned ? identity : [camera[0], camera[4], camera[8], 0, camera[1], camera[5], camera[9], 0,
      -camera[2], -camera[6], -camera[10], 0, 0, 0, 0, 1];
    const depth = (position: Vector) =>
      Math.min(-1e-6, f(camera[2] * position.x + camera[6] * position.y + camera[10] * position.z + camera[14]));
    const ordered = this.particles.map((particle, index) => {
      if (!localPaperToWorld) return { particle, center: particle.position, index };
      const offset = this.direction(particle.position, localPaperToWorld);
      const center = { x: f(offset.x + localPaperToWorld[12]), y: f(offset.y + localPaperToWorld[13]),
        z: f(offset.z + localPaperToWorld[14]) };
      return { particle, center, index };
    });
    if (sortMode === 1) ordered.sort((a, b) => depth(a.center) - depth(b.center) || (localPaperToWorld ? b.index - a.index : 0));
    else if (sortMode === 2) ordered.sort((a, b) => b.particle.remainingLifetime - a.particle.remainingLifetime);
    else if (sortMode === 3) ordered.sort((a, b) => a.particle.remainingLifetime - b.particle.remainingLifetime);
    for (const { particle, center } of ordered) {
      const appearance = this.renderAppearance(particle), angles = particle.rotation3D!;
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([angles.x, angles.y, angles.z]), [1, 1, 1]);
      const start = positions.length;
      const custom = this.source.CustomDataModule, age = f(particle.agePercent * f(.01));
      const data = !particleData ? undefined : [custom.vectorComponentCount0 >= 3 ? characterParticleCustom1Curve(custom.vector0_2, age, particle.randomSeed, 2) : 0,
        custom.vectorComponentCount0 >= 4 ? characterParticleCustom1Curve(custom.vector0_3, age, particle.randomSeed, 3) : 0,
        this.worldDissolvingIceMesh ? characterParticleCustom2XCurve(custom.vector1_0, age, particle.randomSeed) : 0];
      const atlas = this.worldViewPaperMesh ? this.paperMeshAtlasRect(particle) : undefined;
      for (const [index, [x, y, z]] of source.positions.entries()) {
        const rotated = this.direction({ x: (x - (pivot?.x ?? 0)) * appearance.size.x, y: (y - (pivot?.y ?? 0)) * appearance.size.y,
          z: (z - (pivot?.z ?? 0)) * appearance.size.z }, rotation);
        const offset = this.direction({ x: rotated.x * scale[0], y: rotated.y * scale[1], z: rotated.z * scale[2] }, basis);
        positions.push({ x: f(center.x + offset.x), y: f(center.y + offset.y), z: f(center.z + offset.z) });
        const [u, v] = source.uv[index];
        // The source mesh has UV0 only. Slot selection changes the main UV, while
        // the packed custom stream carries intensity, blend, and age-based dissolve.
        uv0.push({ x: atlas ? atlas[0] + u * .5 : u, y: atlas ? atlas[1] + v * .5 : this.worldTumblingNoiseMesh ? f(.5 + v * .5) : v,
          z: particle.custom1!.x, w: particle.custom1!.y });
        colors.push(appearance.color);
        if (atlas && particleCustomData && data) {
          particleData!.push([u, v, 0]);
          particleCustomData.push([data[0], 0, 0, 0]);
        } else if (data) {
          particleData!.push(data);
          if (this.worldDisplacedCircleMesh) particleCustomData!.push([u, v, 0, 0]);
        }
      }
      triangles.push(...source.indices.map(index => start + index));
    }
    return { positions, colors, uv0, triangles, worldSpace: true, texture: undefined, particleData, particleCustomData };
  }
  private localViewMesh(source: ParticleMesh, toWorld: ArrayLike<number>, scale: readonly number[], camera: readonly number[], worldAligned = false) {
    const positions: Vector[] = [], colors: CharacterWorldParticle['startColor'][] = [];
    const uv0: { x: number; y: number; z: number; w: number }[] = [], triangles: number[] = [];
    const particleData: number[][] | undefined = this.localWorldAtlasMesh ? [] : undefined;
    const basis = worldAligned ? identity : [camera[0], camera[4], camera[8], 0, camera[1], camera[5], camera[9], 0,
      -camera[2], -camera[6], -camera[10], 0, 0, 0, 0, 1];
    const roll = worldAligned ? 0 : Math.atan2(camera[4], camera[5]) * degrees;
    const ordered = this.particles.map((particle, index) => {
      const offset = this.direction(particle.position, toWorld);
      const center = { x: f(offset.x + toWorld[12]), y: f(offset.y + toWorld[13]), z: f(offset.z + toWorld[14]) };
      const depth = Math.min(-1e-6, f(camera[2] * center.x + camera[6] * center.y + camera[10] * center.z + camera[14]));
      return { particle, center, index, depth };
    }).sort((a, b) => a.depth - b.depth || b.index - a.index);
    for (const { particle, center } of ordered) {
      const appearance = this.renderAppearance(particle), angles = particle.rotation3D!;
      // Source BakeMesh: AllowRoll=false subtracts camera roll from particle Z,
      // then applies hierarchy scale and the complete camera rotation.
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([angles.x, angles.y, angles.z - roll]), [1, 1, 1]);
      const start = positions.length;
      const { UVModule: uv, CustomDataModule: custom } = this.source;
      const atlas = this.localWorldAtlasMesh;
      const randomFrame = atlas ? curve(uv.startFrame, 0, salted(particle.randomSeed, uvStartFrameSalt).nextFloat()) : 0;
      const tile = atlas ? Math.floor(f((randomFrame - Math.floor(randomFrame)) * uv.tilesX * uv.tilesY)) : 0;
      const age = particle.meshCustomAge ?? f(particle.agePercent * f(.01));
      const data = atlas ? [characterParticleCustom1Curve(custom.vector0_2, age, particle.randomSeed, 2), 0,
        characterParticleCustom2XCurve(custom.vector1_0, age, particle.randomSeed)] : undefined;
      for (const [i, [x, y, z]] of source.positions.entries()) {
        const rotated = this.direction({ x: x * appearance.size.x, y: y * appearance.size.y, z: z * appearance.size.z }, rotation);
        const offset = this.direction({ x: rotated.x * scale[0], y: rotated.y * scale[1], z: rotated.z * scale[2] }, basis);
        positions.push({ x: f(center.x + offset.x), y: f(center.y + offset.y), z: f(center.z + offset.z) });
        const [u, v] = source.uv[i];
        uv0.push({ x: atlas ? f((tile % uv.tilesX + u) / uv.tilesX) : u,
          y: atlas ? f(1 + (v - 1 - Math.floor(tile / uv.tilesX)) / uv.tilesY) : v,
          z: particle.custom1!.x, w: particle.custom1!.y });
        if (data) particleData!.push(data);
        colors.push(appearance.color);
      }
      triangles.push(...source.indices.map(index => start + index));
    }
    return { positions, colors, uv0, triangles, worldSpace: true, texture: undefined, particleData };
  }
  private worldStaticStreamMesh(source: ParticleMesh, toWorld: ArrayLike<number>) {
    const positions: Vector[] = [], colors: CharacterWorldParticle['startColor'][] = [];
    const uv0: { x: number; y: number; z: number; w: number }[] = [], triangles: number[] = [], particleData: number[][] = [];
    const custom = this.source.CustomDataModule;
    const particleCustomData = custom.vectorComponentCount1 === 3 ? [] as number[][] : undefined;
    // World centers stay at their authored birth positions. Local render alignment
    // rotates/scales the source mesh with the current emitter without translating it again.
    const depth = (p: CharacterWorldParticle) => Math.min(-1e-6, f(-p.position.z - 999.9));
    const ordered = this.particles.map((particle, index) => ({ particle, index, depth: depth(particle) }))
      .sort((a, b) => a.depth - b.depth || b.index - a.index);
    for (const { particle } of ordered) {
      const appearance = this.renderAppearance(particle), start = positions.length;
      const age = f(particle.agePercent * f(.01));
      const data = [characterParticleCustom1Curve(custom.vector0_2, age, particle.randomSeed, 2),
        characterParticleCustom1Curve(custom.vector0_3, age, particle.randomSeed, 3), curve(custom.vector1_0!, age)];
      const blend = particleCustomData ? curve(custom.vector1_1!, age) : 0;
      const intensity = particleCustomData ? curve(custom.vector1_2!, age) : 0;
      for (const [i, [vx, vy, vz]] of source.positions.entries()) {
        const offset = this.direction({ x: vx * appearance.size.x, y: vy * appearance.size.y, z: vz * appearance.size.z }, toWorld);
        positions.push({ x: f(particle.position.x + offset.x), y: f(particle.position.y + offset.y), z: f(particle.position.z + offset.z) });
        const [u, v] = source.uv[i];
        uv0.push({ x: u, y: v, z: particle.custom1!.x, w: particle.custom1!.y });
        particleData.push(data);
        particleCustomData?.push([u, v, blend, intensity]);
        colors.push(appearance.color);
      }
      triangles.push(...source.indices.map(index => start + index));
    }
    return { positions, colors, uv0, triangles, particleData, particleCustomData, worldSpace: true, texture: undefined };
  }
  private paperMeshAtlasRect(particle: CharacterWorldParticle): readonly [number, number, number, number] {
    const start = curve(this.source.UVModule.startFrame, 0, salted(particle.randomSeed, uvStartFrameSalt).nextFloat());
    const tile = Math.floor(f((start - Math.floor(start)) * 4));
    const left = (tile % 2) / 2, top = 1 - Math.floor(tile / 2) / 2;
    return [left, top - .5, left + .5, top];
  }

  private worldEdgeMesh(source: ParticleMesh, toWorld: ArrayLike<number>, scale: readonly number[], fullStream = false, sortByLifetime = fullStream) {
    const positions: Vector[] = [], colors: CharacterWorldParticle['startColor'][] = [];
    const uv0: { x: number; y: number; z: number; w: number }[] = [], triangles: number[] = [];
    const particleData = fullStream ? [] as number[][] : undefined;
    const basis = Array.from(toWorld);
    for (let axis = 0; axis < 3; axis++)
      for (let row = 0; row < 3; row++) basis[axis * 4 + row] /= scale[axis] || 1;
    // World simulation keeps each center fixed in world space. Local render
    // alignment follows the current emitter basis, with the authored XYZ roll.
    const depth = (particle: CharacterWorldParticle) => Math.min(-1e-6, f(-particle.position.z - 999.9));
    const ordered = this.particles.map((particle, index) => ({ particle, index, depth: depth(particle) }))
      .sort((a, b) => sortByLifetime ? a.particle.remainingLifetime - b.particle.remainingLifetime : a.depth - b.depth || b.index - a.index);
    for (const { particle } of ordered) {
      const appearance = this.renderAppearance(particle);
      const { x, y, z } = particle.rotation3D!;
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([x, y, z]), [1, 1, 1]);
      const start = positions.length;
      const custom = this.source.CustomDataModule, age = f(particle.agePercent * f(.01));
      const constantStreams = this.worldOriginDistanceStream && !custom.enabled;
      const data = fullStream ? (this.worldCircleMeshAtlas || constantStreams ? [0, 0, 0]
        : [characterParticleCustom1Curve(custom.vector0_2, age, particle.randomSeed, 2),
          characterParticleCustom1Curve(custom.vector0_3, age, particle.randomSeed, 3),
          this.worldCircleLocalStreamXYZ ? characterParticleCustom2XCurve(custom.vector1_0, age, particle.randomSeed) : 0]) : undefined;
      const [left, bottom, right, top] = this.worldCircleMeshAtlas ? this.paperMeshAtlasRect(particle) : [0, 0, 1, 1];
      for (const [i, [vx, vy, vz]] of source.positions.entries()) {
        const rotated = this.direction({ x: vx * appearance.size.x * scale[0],
          y: vy * appearance.size.y * scale[1], z: vz * appearance.size.z * scale[2] }, rotation);
        const offset = this.direction(rotated, basis);
        positions.push({ x: f(particle.position.x + offset.x), y: f(particle.position.y + offset.y), z: f(particle.position.z + offset.z) });
        const [u, v] = source.uv[i];
        uv0.push({ x: this.worldCircleMeshAtlas ? f(left + u * (right - left)) : u,
          y: this.worldCircleMeshAtlas ? f(bottom + v * (top - bottom)) : v,
          z: constantStreams ? 0 : particle.custom1!.x, w: constantStreams ? 0 : particle.custom1!.y });
        colors.push(appearance.color);
        if (data) particleData!.push(data);
      }
      triangles.push(...source.indices.map(index => start + index));
    }
    return { positions, colors, uv0, triangles, worldSpace: true, particleData, texture: undefined };
  }
  private maskedRateSheetRect(particle: CharacterWorldParticle): readonly [number, number, number, number] {
    const uv = this.source.UVModule;
    const start = uv.startFrame.minMaxState === 3
      ? curve(uv.startFrame, 0, salted(particle.randomSeed, uvStartFrameSalt).nextFloat()) : uv.startFrame.scalar;
    const frame = uv.frameOverTime.minMaxState === 1
      ? curve(uv.frameOverTime, f(particle.agePercent * f(.01))) : uv.frameOverTime.scalar;
    const offset = f(start + f(frame * uv.cycles));
    const column = Math.floor(f((offset - Math.floor(offset)) * uv.tilesX));
    const left = f(column / uv.tilesX), top = f(1 - f(uv.rowIndex! / uv.tilesY));
    return [left, f(top - f(1 / uv.tilesY)), f(left + f(1 / uv.tilesX)), top];
  }

  private localStreamMesh(source: ParticleMesh, toWorld: ArrayLike<number>, sprite?: CharacterWorldParticleSprite, pivot?: Vector, flipY = 0, sortMode = 1) {
    const positions: Vector[] = [], colors: CharacterWorldParticle['startColor'][] = [];
    const uv0: { x: number; y: number; z: number; w: number }[] = [], triangles: number[] = [];
    const custom = this.source.CustomDataModule, rampMesh = !!sprite && custom.mode1 === 1;
    const fullStream = !sprite && custom.vectorComponentCount0 >= 3;
    const particleData: number[][] | undefined = rampMesh || fullStream ? [] : undefined;
    const particleCustomData: number[][] | undefined = this.localMeshAtlas ? [] : undefined;
    // Distance sorting in the orthographic viewer compares the world Z keys.
    const depth = (position: Vector) => Math.min(-1e-6, f(-f(this.worldMaskedRateMesh ? position.z : this.direction(position, toWorld).z + toWorld[14]) - 999.9));
    const ordered = this.particles.map((particle, index) => ({ particle, index, depth: depth(particle.position) }))
      .sort((a, b) => sortMode===3 ? a.particle.remainingLifetime-b.particle.remainingLifetime : a.depth - b.depth || b.index - a.index);
    for (const { particle } of ordered) {
      const appearance = this.renderAppearance(particle);
      const { x = 0, y = 0, z = f(particle.rotation * degrees) } = particle.rotation3D ?? {};
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([x, y, z]), [1, 1, 1]);
      const start = positions.length;
      const age = particle.meshCustomAge ?? f(particle.agePercent * f(.01));
      const frame = this.localMeshAtlas ? curve(this.source.UVModule.startFrame, 0, salted(particle.randomSeed, uvStartFrameSalt).nextFloat()) : 0;
      const firstRow = this.localMeshAtlas ? (3 - Math.floor((frame - Math.floor(frame)) * 4)) / 4 : 0;
      const paperTile = this.worldMaskedRateMesh ? this.maskedRateSheetRect(particle)
        : this.localCirclePaperMeshAtlas ? this.paperMeshAtlasRect(particle) : undefined;
      let mirror = 1;
      if (flipY) {
        const random = salted(particle.randomSeed, 0xee4f2bc1);
        random.nextUInt(); // The first draw is reserved for the X axis.
        if (random.nextFloat() < flipY) mirror = -1;
      }
      for (const [i, [vx, vy, vz]] of source.positions.entries()) {
        const offset = this.direction({ x: (vx - (pivot?.x ?? 0)) * appearance.size.x,
          y: (vy - (pivot?.y ?? 0)) * (appearance.size.y * mirror), z: (vz - (pivot?.z ?? 0)) * appearance.size.z }, rotation);
        const aligned = this.worldMaskedRateMesh ? this.velocityDirection(offset, toWorld) : offset;
        positions.push({ x: f(particle.position.x + aligned.x), y: f(particle.position.y + aligned.y), z: f(particle.position.z + aligned.z) });
        const [u, v] = source.uv[i];
        const [left, bottom, right, top] = sprite?.uvRect ?? paperTile
          ?? (this.localMeshAtlas ? [0, firstRow, 1, firstRow + .25] : [0, 0, 1, 1]);
        // Unity's UV2 stream copies original UV0 when the source mesh has no second channel.
        if (particleCustomData) particleCustomData.push([u, v, 0, 0]);
        uv0.push({ x: f(left + u * (right - left)), y: f(bottom + v * (top - bottom)),
          z: particle.custom1!.x, w: sprite && custom.vectorComponentCount0 === 1 ? 0 : particle.custom1!.y });
        if (particleData) {
          particleData.push([this.disabledLocalMeshCustomData ? 0 : characterParticleCustom1Curve(custom.vector0_2, age, particle.randomSeed, 2),
            !this.disabledLocalMeshCustomData && custom.vectorComponentCount0 >= 4
              ? characterParticleCustom1Curve(custom.vector0_3, age, particle.randomSeed, 3) : 0,
            this.localMeshAtlas ? characterParticleCustom2XCurve(custom.vector1_0, age, particle.randomSeed)
              : custom.mode1 === 1 ? curve(custom.vector1_0!, age) : 0]);
        }
        colors.push(appearance.color);
      }
      triangles.push(...source.indices.map(index => start + index));
    }
    return { positions, colors, uv0, triangles, worldSpace: this.worldMaskedRateMesh, particleData, particleCustomData, texture: sprite?.texture };
  }
  private appearanceAt(p: CharacterWorldParticle, age: number) {
    const s = this.source;
    const size = f(p.startSize3D.x * this.sizeFactorAt(age, p.randomSeed));
    const color = { ...p.startColor };
    if (s.ColorModule.enabled) {
      const twoGradients = s.ColorModule.gradient.minMaxState === 3;
      const factor = twoGradients ? characterParticleTwoGradientColor(s.ColorModule.gradient, age, p.randomSeed)
        : gradient(s.ColorModule.gradient.maxGradient, age);
      // Original D1FC3C..D1FCA6 multiplies Color32 using (factor + 1)/256.
      for (const key of ['r', 'g', 'b', 'a'] as const)
        color[key] = p.startColor[key] * ((twoGradients ? factor[key] : byte(factor[key])) + 1) >> 8;
    }
    return { size, color };
  }
  private sizeFactorAt(age: number, seed: number, axis: 'x' | 'y' | 'z' = 'x') {
    const s = this.source;
    const scale = axis === 'x' ? s.SizeModule.curve : s.SizeModule[axis];
    if (s.SizeModule.enabled && scale?.minMaxState !== 1 && scale?.minMaxState !== 2
      || s.ColorModule.enabled && ![1, 3].includes(s.ColorModule.gradient.minMaxState))
      throw new Error('Unverified World particle appearance branch');
    const blend = scale?.minMaxState === 2 ? salted(seed, sizeOverLifetimeSalt).nextFloat() : 0;
    return s.SizeModule.enabled ? Math.max(0, curve(scale!, age, blend)) : 1;
  }

  private direction(v: Vector, m: ArrayLike<number>): Vector {
    // Original native velocity job transforms local XYZ through the current matrix.
    return { x: f(f(v.x * m[0]) + f(f(v.y * m[4]) + f(v.z * m[8]))),
      y: f(f(v.x * m[1]) + f(f(v.y * m[5]) + f(v.z * m[9]))),
      z: f(f(v.x * m[2]) + f(f(v.y * m[6]) + f(v.z * m[10]))) };
  }

  private velocityDirection(v: Vector, m: ArrayLike<number>): Vector {
    if (!this.distanceShapeScaling && !this.worldShapeOnlyRectangle && !this.worldShapeOnlyEdge && !this.worldShapeOnlyVelocityMesh && !this.worldShapeOnlyStretch && !this.worldShapeOnlyMediumCircle) return this.direction(v, m);
    const [x, y, z] = hierarchyScale(m);
    return this.direction({ x: v.x / (x || 1), y: v.y / (y || 1), z: v.z / (z || 1) }, m);
  }
  advance(delta: number, localToWorld: ArrayLike<number>, simulationSpeed = this.source.simulationSpeed): void {
    this.validateStep(delta, localToWorld, simulationSpeed);
    if (this.local && this.distanceEmission && !this.distanceEmitter) this.setDistanceOrigin(localToWorld);
    this.advanceSimulation(f(f(delta) * f(simulationSpeed)), localToWorld,
      this.shapeOnlyScaling ? hierarchyScale(localToWorld) : undefined);
  }
  /** Natural Unity PlayerLoop, D8CD30..D8CD55 / D7C07E..D7C098:
   * split the scaled simulation time by ceil(total / maximumParticleDeltaTime).
   * D8D368..D8D6B4 consumes a float32 accumulator down to 1e-6, retaining
   * smaller remainders. Prewarmed loops simulate one duration before their first rendered frame. */
  advanceFrame(delta: number, localToWorld: ArrayLike<number>, simulationSpeed: number, maximumParticleDeltaTime: number): void {
    this.validateStep(delta, localToWorld, simulationSpeed);
    if (!(maximumParticleDeltaTime > 0) || !Number.isFinite(maximumParticleDeltaTime)) throw new Error('Invalid original maximum particle step');
    const prewarmLoop = this.worldPrewarmedDissolve || this.worldOriginDistanceStream || this.prewarmedCircleDistance
      || (this.local && (this.worldViewPaperMesh || this.localLoopingCone));
    if (prewarmLoop && this.source.prewarm && !this.prewarmed && this.emitting) {
      this.prewarmed = true;
      const steps = Math.ceil(f(this.source.lengthInSec / maximumParticleDeltaTime));
      const step = f(this.source.lengthInSec / steps);
      for (let index = 0; index < steps; index++) this.advanceSimulation(step, localToWorld);
    }
    if (this.distanceEmission && !this.distanceEmitter) this.setDistanceOrigin(localToWorld);
    const total = f(f(delta) * f(simulationSpeed)), maximum = f(maximumParticleDeltaTime);
    const step = total > maximum ? f(total / Math.ceil(f(total / maximum))) : total;
    if (step < f(1e-5) || (this.stopped && !this.manualWorldBirth)) return;
    const accumulated = f(this.pendingFrameTime + total);
    if (accumulated > 5) throw new Error('Original particle long catch-up branch requires native verification');
    this.pendingFrameTime = accumulated;
    const shapeScale = this.shapeOnlyScaling ? hierarchyScale(localToWorld) : undefined;
    const distanceOrigin = this.distanceEmitter;
    const intermediate = distanceOrigin && accumulated > step ? Array.from(localToWorld) : undefined;
    while (this.pendingFrameTime >= f(1e-6)) {
      const consumed = Math.min(step, this.pendingFrameTime);
      if (distanceOrigin && intermediate) {
        const fraction = (accumulated - this.pendingFrameTime + consumed) / accumulated;
        for (let axis = 0; axis < 3; axis++)
          intermediate[12 + axis] = f(distanceOrigin[axis] + (localToWorld[12 + axis] - distanceOrigin[axis]) * fraction);
      }
      this.advanceSimulation(consumed, intermediate ?? localToWorld, shapeScale);
      this.pendingFrameTime = f(this.pendingFrameTime - consumed);
    }
  }
  private validateStep(delta: number, localToWorld: ArrayLike<number>, simulationSpeed: number): void {
    if (!Number.isFinite(delta) || delta < 0 || !Number.isFinite(simulationSpeed) || simulationSpeed < 0 || localToWorld.length !== 16)
      throw new Error('Invalid native World particle frame input');
    if (this.local) {
      if (this.localKillCircleRadius !== undefined) {
        const [sx, sy] = hierarchyScale(localToWorld);
        if (!Number.isFinite(sx) || !(sx > 0) || Math.abs(sy - sx) > 1e-6 * sx
          || Math.abs(localToWorld[2]) > 1e-6 * sx || Math.abs(localToWorld[6]) > 1e-6 * sx)
          throw new Error('Local particle circle requires a uniform XY plane');
        this.collisionScale = sx;
      }
      if (this.distanceEmission && ![localToWorld[12], localToWorld[13], localToWorld[14]].every(Number.isFinite))
        throw new Error('Invalid local particle emitter position');
      if (this.localWorldCircleOrbit || this.localWorldAtlasMesh || (this.localWorldBurstAtlas && this.source.VelocityModule.inWorldSpace)) {
        const linear = Array.from(localToWorld);
        linear[12] = linear[13] = linear[14] = 0;
        if ((this.localWorldAtlasMesh || this.localWorldBurstAtlas)
          && linear[10] === 0 && [2, 6, 8, 9].every(index => linear[index] === 0))
          linear[10] = 1;
        const columns = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(axis => inverseTransformPoint(linear, axis));
        if (columns.some(axis => !axis?.every(Number.isFinite))) throw new Error('Singular Local particle world velocity transform');
        this.localWorldVelocityFrame = { toWorld: linear, toLocal: columns.flatMap(axis => [...axis!, 0]) };
      }
      const gravity = this.source.InitialModule.gravityModifier;
      if (gravity.scalar || (gravity.minMaxState === 3 && gravity.minScalar)) {
        // Shape scaling affects emission only; gravity is rotated without scaling.
        const [a, b, c, , d, e, fz, , g, h, depth] = Array.from(localToWorld);
        // A flattened XY emitter still has an invertible plane for gravity.
        const i = depth === 0 && c === 0 && fz === 0 && g === 0 && h === 0 ? 1 : depth;
        const determinant = a * (e * i - fz * h) + b * (fz * g - d * i) + c * (d * h - e * g);
        if (!determinant || this.gravity.x || this.gravity.z) throw new Error('Unsupported local particle gravity transform');
        const y = this.gravity.y / determinant;
        const [sx, sy, sz] = this.shapeOnlyScaling ? hierarchyScale(localToWorld) : [1, 1, 1];
        this.frameGravity = { x: f((g * fz - d * i) * y * sx), y: f((a * i - g * c) * y * sy), z: f((d * c - a * fz) * y * sz) };
      }
      return;
    }
    if (this.worldMode === 'spine-event' || this.worldMode === 'path-distance' || this.worldMode === 'view-billboard'
      || this.worldMode === 'world-aligned-burst') {
      if (Array.from(localToWorld).some(value => !Number.isFinite(value))) throw new Error('Invalid world particle emitter matrix');
      // The source cone flattens depth. Unity's local orbital job leaves a
      // World particle unchanged when the emitter has no inverse transform.
      if (this.source.ShapeModule.type === 4 && this.source.VelocityModule.enabled && !this.worldOrbitY && !this.worldOrbitZ && !this.worldConeOffsetOrbit && !this.worldConePositionJitter
        && [8, 9, 10].some(index => localToWorld[index] !== 0))
        throw new Error('Cone orbital velocity requires the source zero-depth emitter');
      return;
    }
    const left = localToWorld[0] <= 0 && localToWorld[10] === -1
      && localToWorld[8] === f(2 * f(Math.cos(f(Math.PI / 2))));
    if ([1, 4, 6, 9].some(index => localToWorld[index] !== 0)
      || (!left && (localToWorld[2] !== 0 || localToWorld[8] !== 0)))
      throw new Error('World Circle rotation requires further native frame verification');
  }
  private advanceSimulation(dt: number, emitter: ArrayLike<number>, shapeScale?: readonly [number, number, number]): void {
    if (this.source.TrailModule?.worldSpace) this.worldTrailEmitter = emitter;
    const localToWorld = this.local ? identity : emitter;
    const delay = Math.min(this.remainingStartDelay, dt);
    this.remainingStartDelay = f(this.remainingStartDelay - delay);
    dt = f(dt - delay);
    if (!dt || (this.stopped && !this.manualWorldBirth)) return;
    const remaining = this.repeatBursts ? f(this.source.lengthInSec - this.playbackTime) : dt;
    const nextStep = Math.max(0, f(dt - remaining));
    dt = Math.min(dt, remaining);
    const trailEnd = this.trailTime + dt;
    const noise = this.source.NoiseModule;
    if (noise.enabled && (noise.quality === 1 || this.noiseOffset) && this.particles.length)
      this.noiseScroll = f(this.noiseScroll + f(swordParticleMinMaxCurve(noise.scrollSpeed, this.playbackTime) * dt));
    let forcePacket: readonly Vector[] | undefined;
    for (let index = 0; index < this.particles.length; index++) {
      if (index % 4 === 0) forcePacket = this.nextForcePacket();
      const p = this.particles[index];
      this.stepParticle(p, dt, localToWorld, this.particles[index - index % 4].randomSeed, false, forcePacket?.[index % 4]);
      this.particleTrail?.sample(p, trailEnd, this.renderAppearance(p), this.worldTrailEmitter, this.worldTrailUnitScale);
    }
    // Native GetParticles captures retain packed storage: the final live entry
    // fills each expired slot, rather than preserving the order of survivors.
    // UnityPlayer 0x180D7F207..0x180D7F24F checks lanes 3,2,1,0,
    // then checks the same packet again after swaps before moving ahead.
    for (let first = 0; first < this.particles.length;) {
      let removed = false;
      for (let lane = 3; lane >= 0; lane--) {
        const index = first + lane;
        if (index >= this.particles.length || this.particles[index].agePercent <= 100) continue;
        const last = this.particles.pop()!;
        if (index < this.particles.length) this.particles[index] = last;
        removed = true;
      }
      if (!removed) first += 4;
    }
    const end = f(this.playbackTime + dt);
    this.meshSampleTime = end;
    const { lengthInSec, looping } = this.source;
    if (this.coneArcSpeed) this.coneArcTurns += f(this.coneArcSpeed * dt);
    if (this.randomTimeRate && !this.distanceEmitter)
      this.distanceEmitter = [localToWorld[12], localToWorld[13], localToWorld[14]];
    if (this.distanceEmitter) {
      if (this.emitting && this.source.EmissionModule.enabled) {
        const fraction = looping || end <= lengthInSec ? 1 : (lengthInSec - this.playbackTime) / dt;
        this.emitDistance(dt * fraction, emitter, fraction);
      }
      this.distanceEmitter = [emitter[12], emitter[13], emitter[14]];
    }
    if (this.source.EmissionModule.enabled && this.emitting && this.coneArcSpeed && !this.localCircleArcStream && !this.worldCircleArcSweep) {
      const [burst] = this.source.EmissionModule.m_Bursts;
      const endTime = Math.min(end, lengthInSec);
      // D1FF80 advances the emission RNG even at zero continuous rate.
      // D1FE00 evaluates at most one repeat per simulation step and D1FCB0
      // samples probability only on a scheduled burst.
      this.emissionRandom.nextUInt();
      const repeat = (time: number) => Math.trunc(f(time / burst.repeatInterval));
      if ((!this.playbackTime || repeat(endTime) > repeat(this.playbackTime))
        && (burst.probability === 1 || (burst.probability > 0 && this.emissionRandom.nextFloat() < burst.probability)))
        this.emit(1, dt, localToWorld);
    } else if (this.source.EmissionModule.enabled && this.emitting) {
      const emissionDelta = f((looping ? end : Math.min(end, lengthInSec)) - this.playbackTime);
      const rateCurve = this.source.EmissionModule.rateOverTime;
      // D201E0 runs first; D1FF80 then samples one shared emission draw for
      // the authored TwoConstants time rate, once per simulation step.
      const rateBlend = this.randomTimeRate ? this.emissionRandom.nextFloat() : 0;
      const rate = rateCurve.minMaxState === 0 ? rateCurve.scalar
        : Math.max(0, curve(rateCurve, (this.playbackTime + emissionDelta / 2) / lengthInSec, rateBlend));
      if (rate > 0) {
        const accumulated = f(this.emissionRemainder + f(rate * emissionDelta));
        const count = Math.floor(accumulated);
        this.emissionRemainder = f(accumulated - count);
        this.emit(count, index => f((count - index - 1 + this.emissionRemainder) / rate), localToWorld, shapeScale);
      }
      if (this.local || this.curveDistanceRate || (this.worldMode === 'spine-event' && this.source.EmissionModule.m_Bursts.some(b => isUnboundedRangeBurst(this.source, b) || isUnboundedWorldCurveBurst(this.source, b)))) this.emissionRandom.nextUInt();
      this.source.EmissionModule.m_Bursts.forEach((burst, index) => {
        const unboundedCurve = this.worldMode === 'spine-event' && isUnboundedWorldCurveBurst(this.source, burst);
        const curveCount = unboundedCurve || (this.worldMode === 'spine-event' && hasRepeatingBurstCountCurve(this.source, burst, this.localMeshAtlas));
        const emitBurst = (timing: number) => {
          // D1FE70..D1FF16 retains the fraction of the step after the authored burst time.
          const fraction = f(1 - Math.max(0, Math.min(1, f(f(timing - this.playbackTime) / f(end - this.playbackTime)))));
          const { scalar, minScalar, minMaxState } = burst.countCurve;
          const range = scalar - minScalar;
          const count = curveCount ? Math.max(0, Math.trunc(curve(burst.countCurve, f(end / lengthInSec), this.emissionRandom.nextFloat())))
            : minMaxState === 3 ? minScalar + Math.sign(range) * (this.emissionRandom.nextUInt() % (Math.abs(range) + 1)) : scalar;
          this.emit(count, f(dt * fraction), localToWorld, shapeScale);
        };
        if (isUnboundedRangeBurst(this.source, burst) || unboundedCurve
          || (this.shapeMask && hasWorldAlphaMaskedRectangleBurst(this.source))) {
          const endTime = Math.min(end, lengthInSec);
          const elapsed = (time: number) => f(f(time - burst.time) / burst.repeatInterval);
          // Unity samples one count when this step crosses a repeat boundary.
          if ((burst.time >= this.playbackTime && burst.time < endTime)
            || (this.playbackTime > burst.time && Math.trunc(elapsed(endTime)) > Math.trunc(elapsed(this.playbackTime))
              && (this.source.moveWithTransform === 0 || f(burst.time + f(Math.trunc(elapsed(endTime)) * burst.repeatInterval)) < lengthInSec)))
            emitBurst(burst.time);
          return;
        }
        for (;;) {
          const cycle = this.nextCycles[index];
          if (burst.cycleCount && cycle >= burst.cycleCount) break;
          const at = f(burst.time + f(cycle * burst.repeatInterval));
          if (at >= lengthInSec || (curveCount && cycle > 0 ? at > end : at >= end)) break;
          emitBurst(curveCount ? burst.time : at);
          this.nextCycles[index]++;
        }
      });
    }
    this.particleTrail?.expire(trailEnd);
    this.trailTime = trailEnd;
    this.playbackTime = looping ? f(end % lengthInSec) : Math.min(lengthInSec, end);
    if (this.repeatBursts && end >= lengthInSec) this.nextCycles.fill(0);
    if (nextStep > 0) this.advanceSimulation(nextStep, emitter, shapeScale);
  }
  private emitDistance(dt: number, emitter: ArrayLike<number>, fraction: number): void {
    const previous = this.distanceEmitter!;
    const displacement = axes.map((_axis, index) => f(f(emitter[12 + index] - previous[index]) * fraction));
    const [x, y, z] = displacement;
    const distance = f(Math.sqrt(f(f(f(x * x) + f(y * y)) + f(z * z))));
    // UnityPlayer D201E0..D202F9 samples the distance curve at the current
    // emitter time, using one shared emission PRNG draw even without movement.
    const input = this.source.EmissionModule.rateOverDistance;
    if (this.local) this.emissionRandom.nextUInt();
    const rateBlend = this.curveDistanceRate || this.randomTimeRate ? this.emissionRandom.nextFloat() : 0;
    const rate = this.curveDistanceRate ? Math.max(0, curve(input,
      f(Math.min(this.source.lengthInSec, f(this.playbackTime + dt)) / this.source.lengthInSec), rateBlend))
      : input.scalar;
    const accrued = f(distance * rate);
    if (!accrued) return;
    // Unity's EmitOverDistance retains the fractional count for the next step.
    const accumulated = f(this.distanceRemainder + accrued);
    const count = Math.floor(accumulated);
    this.distanceRemainder = f(accumulated - count);
    const ageFraction = (index: number) => f((count - index - 1 + this.distanceRemainder) / accrued);
    if (this.local) {
      // The client measures world movement but zeros the displacement used for Local birth positions (D8A5B2..D8A5C7).
      this.emit(count, index => f(dt * ageFraction(index)), identity);
      return;
    }
    const translation = (axis: number, index: number) => f(previous[axis] + f(displacement[axis] * f(1 - ageFraction(index))));
    this.emit(count, index => f(dt * ageFraction(index)), emitter, undefined, translation);
  }
  private sampleShape(u: number, v: number, scale: readonly [number, number, number], radiusSample: number, rotateCone = true,
    birthTime = this.playbackTime, replaceRotation = false): [Vector, Vector] {
    const shape = replaceRotation ? { ...this.source.ShapeModule, m_Rotation: { x: 0, y: 0, z: 0 } } : this.source.ShapeModule;
    if (!shape.enabled) return [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
    if (this.meshEdgeEmitter) return this.meshEdgeEmitter.sample(birthTime);
    const { x: width, y: height, z: depth } = shape.m_Scale;
    // Unity Rectangle fills a centered XY region and emits along +Z.
    if (shape.type === 18) {
      const x = f(f(u - .5) * width), y = f(f(v - .5) * height);
      const rotatesWithShape = this.distanceShapeScaling || (this.local && this.separateStartSize
        && hasLocalLoopingRectangleAxisSize(this.source));
      const angle = rotatesWithShape ? shape.m_Rotation.z * Math.PI / 180 : 0;
      const c = Math.cos(angle), s = Math.sin(angle);
      return [{ x: f(x * c - y * s), y: f(x * s + y * c), z: 0 }, { x: 0, y: 0, z: 1 }];
    }
    if (shape.type === 5) {
      const offset = { x: f((u - .5) * width), y: f((v - .5) * height), z: f((radiusSample - .5) * depth) };
      const forward = { x: 0, y: 0, z: 1 };
      if (this.local && !this.localBoxSpriteMesh) return [offset, forward];
      const { x, y, z } = shape.m_Rotation;
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([x, y, z]), [1, 1, 1]);
      return [this.direction(offset, rotation), this.direction(forward, rotation)];
    }
    // SingleSidedEdge emits from local X with an upward initial direction.
    if (shape.type === 12) {
      const offset = { x: f(f(2 * u - 1) * shape.radius.value * width), y: 0, z: 0 };
      const forward = { x: 0, y: 1, z: 0 };
      if (hasWorldFlatEdgeScalarAtlas(this.source)) {
        const { x, y, z } = shape.m_Rotation;
        const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([x, y, z]), [1, 1, 1]);
        return [this.direction(offset, rotation), this.direction(forward, rotation)];
      }
      if ((!this.edgePositionJitter && !this.localEdgeAxisStretch && !hasLocalPlanarEdgeBurst(this.source) && !this.loopingPlanarEdge
        && !(this.edgeRadiusSpeed > 0 && shape.radius.mode === 2)) || !shape.m_Rotation.z) return [offset, forward];
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([0, 0, shape.m_Rotation.z]), [1, 1, 1]);
      return [this.direction(offset, rotation), this.direction(forward, rotation)];
    }
    const inner = f(1 - shape.radiusThickness);
    if (shape.type === 17) {
      const ring = characterParticleCircleDirection(u, shape.arc.value);
      const tube = characterParticleCircleDirection(v, 360);
      // Unity samples the tube radius linearly, with a nonzero inner limit.
      const minimum = Math.max(f(.001), inner);
      const tubeRadius = f(shape.donutRadius! * f(minimum + f(f(1 - minimum) * radiusSample)));
      const radius = f(shape.radius.value + f(tube.x * tubeRadius));
      const direction = characterParticleNormalize({ x: f(ring.x * tube.x), y: f(ring.y * tube.x), z: tube.y });
      return [{ x: f(ring.x * radius), y: f(ring.y * radius), z: f(tube.y * tubeRadius) }, direction];
    }
    if (shape.type === 0 || shape.type === 2) {
      const z = shape.type === 2 ? f(v) : f(2 * v - 1);
      const ring = Math.sqrt(Math.max(0, 1 - z * z));
      const circle = characterParticleCircleDirection(u + shape.m_Rotation.z / 360, 360);
      const direction = { x: f(circle.x * ring), y: f(circle.y * ring), z };
      // Uniform volume between the inner and outer radii of the sphere.
      const innerVolume = inner ** 3;
      const radius = f(shape.radius.value * Math.cbrt(innerVolume + (1 - innerVolume) * radiusSample));
      const offset = { x: f(direction.x * radius), y: f(direction.y * radius), z: f(z * radius) };
      // The local zero-speed mesh source retains the authored ellipsoid scale.
      // Its emission normal is unused; position sampling stays the same sphere.
      if (this.localSphereStreamMesh || shape.type === 2
        || (this.explicitWorldBursts && hasWorldShapeOnlySphereDistance(this.source)))
        for (const axis of axes) offset[axis] = f(offset[axis] * shape.m_Scale[axis]);
      return [offset, direction];
    }
    const innerSquared = f(inner * inner);
    // Native Cone radial samples blend
    // outer squared radius towards max(.001, 1 - thickness), in reverse.
    const volumeInner = this.worldConeVolumeOrbit || this.coneRandomDirection || this.localLoopingCone ? Math.max(.001, inner) : .001;
    const diskRadius = f(Math.sqrt(shape.type === 8 || this.coneRandomDirection ? f(f(1 - v) + f(v * f(volumeInner)))
      : f(innerSquared + f(f(1 - innerSquared) * v))));
    const radius = f(diskRadius * shape.radius.value);
    const spread = shape.arc.spread;
    const sector = spread ? f(Math.floor(f(u / spread)) * spread) : u;
    const circle = characterParticleCircleDirection(sector, shape.arc.value);
    const normal = characterParticleNormalize({ ...circle, z: 0 });
    const offset = { x: f(f(circle.x * width) * radius), y: f(f(circle.y * height) * radius), z: 0 };
    // Circle supplies the untransformed disk and unit normal to the shape modifiers.
    if (this.circleShapeMix) return [{ x: f(circle.x * radius), y: f(circle.y * radius), z: 0 }, normal];
    if (shape.type === 4 || shape.type === 8) {
      // A point on the cone's base points through the matching cross-section
      // of slope tan(angle) * normalized radius, towards +Z before rotation.
      const slope = diskRadius * Math.tan(shape.angle! * Math.PI / 180);
      const direction = characterParticleNormalize({ x: f(circle.x * slope), y: f(circle.y * slope), z: 1 });
      // Original ConeVolume mode 0 (18114883A..1811489CA) consumes a third
      // shape draw and advances the disk point along its normalized direction.
      if (shape.type === 8) {
        const distance = f(radiusSample * shape.length! * (this.localLoopingCone ? depth : 1));
        for (const axis of axes) offset[axis] = f(offset[axis] + f(direction[axis] * distance));
      }
      if (!rotateCone) return [offset, direction];
      const { x, y, z } = shape.m_Rotation;
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([x, y, z]), [1, 1, 1]);
      return [this.direction(offset, rotation), this.direction(direction, rotation)];
    }
    const direction = characterParticleNormalize({
      x: f(normal.x * width * scale[0]), y: f(normal.y * height * scale[1]), z: f(normal.z * depth * scale[2]),
    });
    if (shape.m_Rotation.x || shape.m_Rotation.y) {
      const { x, y, z } = shape.m_Rotation;
      const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([x, y, z]), [1, 1, 1]);
      return [this.direction(offset, rotation), this.randomCircleBurstSpread ? normal : this.direction(direction, rotation)];
    }
    if (!shape.m_Rotation.z) return [offset, this.randomCircleBurstSpread ? normal : direction];
    const angle = shape.m_Rotation.z * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
    const rotate = ({ x, y, z }: Vector): Vector => ({ x: f(x * c - y * s), y: f(x * s + y * c), z });
    return [rotate(offset), rotate(direction)];
  }
  private emit(count: number, ageAt: number | ((index: number) => number), m: ArrayLike<number>,
    shapeScale?: readonly [number, number, number], translation?: (axis: number, index: number) => number,
    shapeRotation?: ArrayLike<number>): void {
    const init = this.source.InitialModule, shape = this.source.ShapeModule;
    const origin = shape.enabled ? shape.m_Position : { x: 0, y: 0, z: 0 };
    const [sx, sy, sz] = shapeScale ?? [1, 1, 1];
    const emitted: CharacterWorldParticle[] = [];
    // An edge spans both endpoints. A closed circle omits the duplicate endpoint.
    const burstSpread = this.localViewEdgeMesh || this.worldEdgeBurstSpread ? Math.max(1, count - 1)
      : (shape.type === 10 || this.localConeVolumeJitter || this.localLoopingCone) && shape.arc.mode === 3 ? Math.max(1, count - (shape.arc.value === 360 ? 0 : 1)) : 0;
    // 1146F40 and 113D300 reflect every second arc sweep. For the
    // one-particle burst without continuous emission, lane zero uses the
    // current accumulated turn. The cone samples only the radius at random.
    const turn = f(this.coneArcTurns % 2);
    const reflectedTurn = turn < 1 ? turn : f(f(2 - turn) - f(1e-6));
    const coneArc = f(reflectedTurn - Math.floor(reflectedTurn));
    const sizeDraws = this.separateStartSize ? 2 : 0;
    const randomDirectionTransform = this.randomCircleDirection ? characterEffectTrs([0, 0, 0],
      characterEffectEulerQuaternion([0, 0, shape.m_Rotation.z]), [1, 1, 1]) : undefined;
    const circleBurstRotation = this.randomCircleBurstSpread && (shape.m_Rotation.x || shape.m_Rotation.y)
      ? characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([shape.m_Rotation.x, shape.m_Rotation.y, 0]), [1, 1, 1])
      : undefined;
    // Original FXM Emit assigns Shape.rotation from the emitter transform.
    // It replaces the serialized Rectangle angle, rather than composing it.
    const externallyRotatedCircleAtlas = this.source.moveWithTransform === 1 && this.source.scalingMode === 0
      && !this.source.looping && !this.source.playOnAwake && shape.enabled && shape.type === 10
      && shape.m_Rotation.x === 0 && shape.m_Rotation.y === 180 && shape.m_Rotation.z === 0
      && shape.m_Scale.x === 15 && shape.m_Scale.y === 15 && shape.m_Scale.z === 1
      && shape.radius.mode === 0 && shape.arc.mode === 0 && shape.arc.value === 180 && shape.arc.spread === 0
      && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
      && !init.size3D && !init.rotation3D && !this.source.RotationModule.enabled && !this.source.RotationBySpeedModule?.enabled
      && !this.source.NoiseModule.enabled && !this.source.ForceModule.enabled
      && this.source.VelocityModule.enabled && !this.source.VelocityModule.inWorldSpace
      && this.source.UVModule.enabled && this.source.UVModule.mode === 0 && this.source.UVModule.tilesX === 3 && this.source.UVModule.tilesY === 3
      && zeroCurve(this.source.UVModule.frameOverTime) === true && this.source.UVModule.startFrame.minMaxState === 3
      && zeroCurve(this.source.EmissionModule.rateOverTime) === true && zeroCurve(this.source.EmissionModule.rateOverDistance) === true;
    const replaceShapeRotation = !!shapeRotation && this.explicitWorldBursts
      && (hasWorldForceRandomRectangle(this.source) || hasExternalWorldCircleShape(this.source) || externallyRotatedCircleAtlas
        || hasExternalWorldMaskedRectangle(this.source) || hasWorldAwakePathBurst(this.source)
        || hasExternallyEmittedWorldBoxAtlas(this.source));
    const shapeEuler = replaceShapeRotation ? [0, 0, 0] : [shape.m_Rotation.x, shape.m_Rotation.y, shape.m_Rotation.z];
    const modifierTransform = this.randomShapeModifiers ? characterEffectTrs([0, 0, 0],
      characterEffectEulerQuaternion(shapeEuler),
      [shape.m_Scale.x, shape.m_Scale.y, shape.m_Scale.z]) : undefined;
    const unitDirection = (angle: number, height: number): Vector => {
      const sphere = characterParticleCircleDirection(angle, 360);
      const z = f(f(2 * height) - 1), ring = f(Math.sqrt(Math.max(0, f(1 - f(z * z)))));
      return { x: f(sphere.x * ring), y: f(sphere.y * ring), z };
    };
    for (let first = 0; first < count; first += 4) {
      const draws = this.initial.map(r => Array.from({ length: (init.rotation3D ? 7 : 5) + sizeDraws }, () => r.nextUInt()));
      const points = this.shape.map((r,lane) => {
        const point = this.edgeRadiusSpeed ? (() => {
          // Sample the edge at each birth. Loop restarts at the beginning;
          // PingPong reflects every other radius cycle.
          const age = typeof ageAt === 'number' ? ageAt : ageAt(first + lane);
          const turn = f(this.edgeRadiusSpeed * Math.max(0, this.meshSampleTime - age));
          const cycle = Math.floor(turn), phase = f(turn - cycle);
          return [shape.radius.mode === 2 && cycle % 2 === 1 ? f(1 - phase) : phase, 0, 0];
        })() : this.worldEdgeBurstSpread ? [0, 0, 0]
          : (this.randomShapeModifiers && shape.type === 12) || this.edgePositionJitter ? [r.nextFloat(), 0, 0]
          : (this.localCircleArcStream || this.worldCircleArcSweep) ? (()=>{
            // Native Circle Loop 18114B0AB->18113D080 and PingPong
            // 18114B5E4->18113D300 interpolate the arc at each birth time.
            // Only the radius consumes a shape draw; angle is deterministic.
            const age=typeof ageAt==='number'?ageAt:ageAt(first+lane);
            const turn=this.coneArcTurns-f(this.coneArcSpeed*Math.max(0,age));
            const phase=f(turn%(shape.arc.mode===2?2:1));
            const folded=shape.arc.mode===2&&phase>=1 ? f(f(2-phase)-f(1e-6)) : phase;
            return [f(folded-Math.floor(folded)),r.nextFloat(),0];
          })()
          : this.coneArcSpeed ? [coneArc, r.nextFloat(), 0]
          : (this.worldViewMeshXYZ || this.randomCircleBurstSpread || this.worldDebrisStretchBurst || this.worldDebrisForceBurst || this.circleShapeMix) && burstSpread ? [0, r.nextFloat(), 0]
          : [r.nextFloat(), r.nextFloat(), (shape.type === 2 && shape.radiusThickness > 0) || [0, 5, 8, 17].includes(shape.type) ? r.nextFloat() : 0];
        // 18113AF40 consumes angle and height from the same four shape lanes.
        if (this.randomCircleDirection || this.coneRandomDirection || (this.randomShapeModifiers && shape.randomDirectionAmount)) point.push(r.nextFloat(), r.nextFloat());
        if (this.randomShapeModifiers && shape.randomPositionAmount) point.push(r.nextFloat(), r.nextFloat());
        if (this.circlePositionJitter || this.edgePositionJitter || this.localConeVolumeJitter || this.worldConePositionJitter) point.push(r.nextFloat(), r.nextFloat());
        return point;
      });
      for (let lane = 0; lane < Math.min(4, count - first); lane++) {
        const randomSeed = draws[lane][0], draw = (index: number) => f((draws[lane][index] & 0x7fffff) * f(1 / 0x7fffff));
        const [angle, v, radius] = points[lane];
        const u = burstSpread ? f((first + lane) / burstSpread) : angle;
        const mask = this.shapeMask;
        const alpha = mask ? mask.alpha[Math.min(mask.height - 1, Math.floor(v * mask.height)) * mask.width
          + Math.min(mask.width - 1, Math.floor(u * mask.width))] / 255 : 1;
        // The source clips by its selected channel. Only the authored alpha flag affects particle opacity.
        if (mask && alpha < shape.m_TextureClipThreshold!) continue;
        const birthTime = this.meshEdgeEmitter ? this.meshSampleTime - (typeof ageAt === 'number' ? ageAt : ageAt(first + lane)) : this.playbackTime;
        let [sourceOffset, sourceNormal] = this.sampleShape(u, v, [sx, sy, sz], radius, !this.coneRandomDirection, birthTime, replaceShapeRotation || (!!shapeRotation && this.externalLocalRate));
        if (this.coneRandomDirection) {
          // Cone mode0 (1811463AF..181146508) blends two independent disk
          // points for direction before projection onto the cone; its birth
          // position stays on the first disk. Generic sphere randomisation is
          // explicitly passed zero by this source job at 181146566..18114658A.
          const baseCircle = characterParticleCircleDirection(u, shape.arc.value);
          const baseRadius = f(Math.sqrt(f(f(1 - v) + f(v * f(Math.max(.001, f(1 - shape.radiusThickness)))))));
          const randomCircle = characterParticleCircleDirection(points[lane][3], 360);
          const randomV = points[lane][4];
          const randomRadius = f(Math.sqrt(f(f(1 - randomV) + f(randomV * f(.001)))));
          const base = { x: f(baseCircle.x * baseRadius), y: f(baseCircle.y * baseRadius) };
          const random = { x: f(randomCircle.x * randomRadius), y: f(randomCircle.y * randomRadius) };
          const amount = shape.randomDirectionAmount;
          const slope = Math.tan(shape.angle! * Math.PI / 180);
          const mixed = characterParticleNormalize({
            x: f(f(base.x + f(f(random.x - base.x) * amount)) * slope),
            y: f(f(base.y + f(f(random.y - base.y) * amount)) * slope), z: 1,
          });
          const rotation = characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([
            shape.m_Rotation.x, shape.m_Rotation.y, shape.m_Rotation.z]), [1, 1, 1]);
          sourceOffset = this.direction(sourceOffset, rotation);
          sourceNormal = characterParticleNormalize(this.direction(mixed, rotation));
        }
        if (this.circlePositionJitter || this.edgePositionJitter || this.localConeVolumeJitter || this.worldConePositionJitter) {
          // The random-position sphere is sampled after the shape coordinates.
          // Cone volumes also sample an axial offset before this pair.
          const positionSample = this.randomCircleDirection ? 5 : 3;
          let jitter = unitDirection(points[lane][positionSample], points[lane][positionSample + 1]);
          const rotateJitter = this.circlePositionJitter || this.localConeVolumeJitter || this.worldConePositionJitter
            || (this.edgePositionJitter && shape.m_Rotation.z !== 0);
          if (rotateJitter) {
            // Shape position randomisation is evaluated before its authored
            // rotation and nonuniform scale, independently of the disk pair.
            const { x, y, z } = shape.m_Rotation;
            jitter = this.direction(jitter, characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([x, y, z]),
              [shape.m_Scale.x, shape.m_Scale.y, shape.m_Scale.z]));
          }
          for (const axis of axes) sourceOffset[axis] = f(sourceOffset[axis]
            + f(f(jitter[axis] * shape.randomPositionAmount) * (rotateJitter ? 1 : shape.m_Scale[axis])));
        }
        if (modifierTransform) {
          // Edge consumes one shape draw; Rectangle XY and Box XYZ. 18113B538..571
          // blends the unit direction before the Shape matrix. Position jitter
          // uses a separate unit-sphere pair at 18113B6BF..702.
          const initialNormal = this.circleShapeMix || this.worldRotatedSphereDistanceAtlas ? sourceNormal
            : shape.type === 12 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
          const random = shape.randomDirectionAmount ? unitDirection(points[lane][3], points[lane][4]) : initialNormal;
          const mixed = { x: 0, y: 0, z: 0 };
          for (const axis of axes) mixed[axis] = f(initialNormal[axis]
            + f(f(random[axis] - initialNormal[axis]) * shape.randomDirectionAmount));
          const positionSample = shape.randomDirectionAmount ? 5 : 3;
          const jitter = shape.randomPositionAmount ? unitDirection(points[lane][positionSample], points[lane][positionSample + 1]) : { x: 0, y: 0, z: 0 };
          const point = this.circleShapeMix || this.worldRotatedSphereDistanceAtlas ? sourceOffset
            : shape.type === 12 ? { x: f(f(2 * u - 1) * shape.radius.value), y: 0, z: 0 }
            : shape.type === 18 ? { x: f(u - .5), y: f(v - .5), z: 0 }
            : { x: f(u - .5), y: f(v - .5), z: f(radius - .5) };
          // Native 18113B57C..69C blends toward the normalized authored
          // shape position after direction randomization, before position jitter.
          if (shape.sphericalDirectionAmount) {
            const radial = characterParticleNormalize(point);
            for (const axis of axes) mixed[axis] = f(mixed[axis]
              + f(f(radial[axis] - mixed[axis]) * shape.sphericalDirectionAmount));
          }
          sourceNormal = characterParticleNormalize(this.direction(mixed, modifierTransform));
          for (const axis of axes) point[axis] = f(point[axis] + f(jitter[axis] * shape.randomPositionAmount));
          sourceOffset = this.direction(point, modifierTransform);
        }
        const offset = shapeRotation ? this.direction(sourceOffset, shapeRotation) : sourceOffset;
        let emissionNormal = sourceNormal;
        if (randomDirectionTransform) {
          const random = this.direction(unitDirection(points[lane][3], points[lane][4]), randomDirectionTransform);
          if (shape.randomDirectionAmount === 1) emissionNormal = random;
          else emissionNormal = characterParticleNormalize({
            x: f(sourceNormal.x + f(f(random.x - sourceNormal.x) * shape.randomDirectionAmount)),
            y: f(sourceNormal.y + f(f(random.y - sourceNormal.y) * shape.randomDirectionAmount)),
            z: f(sourceNormal.z + f(f(random.z - sourceNormal.z) * shape.randomDirectionAmount)),
          });
        }
        // The nonuniform Shape scale acts on the direction after the blend.
        if (this.randomCircleBurstSpread) emissionNormal = characterParticleNormalize({
          x: f(emissionNormal.x * shape.m_Scale.x * sx), y: f(emissionNormal.y * shape.m_Scale.y * sy),
          z: f(emissionNormal.z * shape.m_Scale.z * sz),
        });
        if (circleBurstRotation) emissionNormal = this.direction(emissionNormal, circleBurstRotation);
        const normal = shape.sphericalDirectionAmount === 1 && !this.radialCircleSpriteBurst ? characterParticleNormalize(offset)
          : shapeRotation ? this.direction(emissionNormal, shapeRotation) : emissionNormal;
        const transformedNormal = this.velocityDirection(normal, m);
        // Initial speed curves share the normalized emitter phase used by emission curves.
        const speedTime = this.localRangeSizeStretch ? f(this.playbackTime / this.source.lengthInSec) : this.playbackTime;
        const speed = curve(init.startSpeed, speedTime, salted(randomSeed, 0x96aa4de3).nextFloat());
        const inverseLifetime = characterParticleReciprocal(curve(init.startLifetime, this.playbackTime, draw(1)));
        const lifetime = f(1 / inverseLifetime);
        const size = curve(init.startSize, this.playbackTime, draw(2));
        const { minMaxState: colorMode, minColor, maxColor, maxGradient } = init.startColor;
        const colorSample = draw((init.rotation3D ? 6 : 4) + sizeDraws);
        const mixColor = (channel: keyof typeof minColor) => f(minColor[channel] + f((maxColor[channel] - minColor[channel]) * colorSample));
        const color = colorMode === 0 ? maxColor
          : colorMode === 1 ? gradient(maxGradient, this.playbackTime / this.source.lengthInSec)
          : colorMode === 2 ? { r: mixColor('r'), g: mixColor('g'), b: mixColor('b'), a: mixColor('a') }
          : colorMode === 4 ? gradient(maxGradient, colorSample) : null;
        if (!color) throw new Error('Unaudited World Circle initial color mode');
        // This original mask stores the same byte in RGBA, so its alpha plane also supplies the source tint.
        const shapeTint = mask?.rgbMatchesAlpha ? alpha : 1;
        const position = this.direction({ x: f(f(origin.x + offset.x) * sx),
          y: f(f(origin.y + offset.y) * sy), z: f(f(origin.z + offset.z) * sz) }, m);
        for (let axis = 0; axis < 3; axis++)
          position[axes[axis]] = f(position[axes[axis]] + (translation ? translation(axis, first + lane) : m[12 + axis]));
        const flipRotation = init.randomizeRotationDirection > 0
          && salted(randomSeed, 0xff2bb1a4).nextFloat() <= init.randomizeRotationDirection;
        const initialRotationTime=this.localCircleArcStream?f(this.playbackTime/this.source.lengthInSec):this.playbackTime;
        const rotation = curve(init.startRotation, initialRotationTime, draw(3 + sizeDraws));
        const sizeY = this.separateStartSize ? curve(init.startSizeY!, this.playbackTime, draw(3)) : f(init.startSizeY?.scalar ?? size);
        const sizeZ = this.separateStartSize ? curve(init.startSizeZ!, this.playbackTime, draw(4)) : f(init.startSizeZ?.scalar ?? size);
        const p: CharacterWorldParticle = { randomSeed, position,
          velocity: { x: f(transformedNormal.x * speed), y: f(transformedNormal.y * speed), z: f(transformedNormal.z * speed) },
          animatedVelocity: { x: 0, y: 0, z: 0 }, startLifetime: lifetime, remainingLifetime: lifetime, inverseLifetime, agePercent: 0,
          startSize3D: { x: size, y: init.size3D ? sizeY : size, z: init.size3D ? sizeZ : size },
          startColor: { r: byte(color.r * shapeTint), g: byte(color.g * shapeTint), b: byte(color.b * shapeTint),
            a: byte(color.a * (shape.m_TextureAlphaAffectsParticles ? alpha : 1)) },
          rotation: flipRotation ? -rotation : rotation,
          gravity: curve(init.gravityModifier, this.playbackTime, salted(randomSeed, 0xe2b7c3c3).nextFloat()) };
        if (this.source.SubModule?.enabled) p.birthPosition = [position.x, position.y, position.z];
        if (init.rotation3D) {
          p.rotation3D = { x: f(curve(init.startRotationX!, initialRotationTime, draw(4 + sizeDraws)) * degrees),
            y: f(curve(init.startRotationY!, initialRotationTime, draw(5 + sizeDraws)) * degrees), z: f((this.localMeshAtlas ? p.rotation : rotation) * degrees) };
        }
        emitted.push(p);
      }
    }
    // Original Emit starts with aligned packets, then places the final values
    // into the unaligned leading slots (native 1/2/3/30 + 15 Emit captures).
    let forcePacket: readonly Vector[] | undefined;
    for (let index = 0; index < emitted.length; index++) {
      if (index % 4 === 0) forcePacket = this.nextForcePacket();
      const p = emitted[index], age = typeof ageAt === 'number' ? ageAt : ageAt(index);
      this.particleTrail?.birth(p, this.trailTime, this.worldTrailEmitter);
      this.stepParticle(p, age, m, emitted[index - index % 4].randomSeed, true, forcePacket?.[index % 4]);
      this.particleTrail?.sample(p, this.trailTime + age, this.renderAppearance(p), this.worldTrailEmitter, this.worldTrailUnitScale);
    }
    const leading = Math.min(emitted.length, (4 - this.particles.length % 4) % 4);
    if (leading) emitted.unshift(...emitted.splice(emitted.length - leading, leading));
    this.particles.push(...emitted.slice(0, init.maxNumParticles - this.particles.length));
  }
  private ageParticle(p: CharacterWorldParticle, dt: number): void {
    // Native storage is percentage age + reciprocal lifespan. GetParticles
    // reconstructs lifetime at 0x180D94C98..0x180D94CBE.
    p.agePercent = f(p.agePercent + f(f(dt * 100) * p.inverseLifetime));
    p.remainingLifetime = f(f(1 - f(p.agePercent * f(.01))) * p.startLifetime);
  }
  private nextForcePacket(): readonly Vector[] | undefined {
    if (!this.forceRandom) return;
    // Original m_Force.m_Random is independent of Initial/Shape. Every
    // packed group, including an incomplete tail and zero-age births, consumes
    // XYZ from all four lanes before the next group is updated.
    return this.forceRandom.map(random => ({ x: random.nextFloat(), y: random.nextFloat(), z: random.nextFloat() }));
  }
  private stepParticle(p: CharacterWorldParticle, dt: number, matrix: ArrayLike<number>, batchSeed: number, emitting = false, frameForceRandom?: Vector): void {
    const previous = this.localKillCircleRadius === undefined && !this.worldCollision && !this.staticPhysics ? null : { ...p.position };
    const size = previous ? this.renderAppearance(p).size.x : 0;
    // Custom streams sample the midpoint for existing particles and time zero at birth.
    if (this.localMeshAtlas || this.localWorldAtlasMesh) p.meshCustomAge = emitting ? 0
      : f(f(p.agePercent * f(.01)) + f(f(dt * .5) * p.inverseLifetime));
    this.move(p, dt, matrix, batchSeed, emitting, frameForceRandom);
    this.ageParticle(p, dt);
    if (previous && p.agePercent<100 && this.staticPhysics?.collide(p,previous,size,dt)) { p.agePercent=100;p.remainingLifetime=0;return; }
    if(this.staticPhysics)return;
    if (!previous || p.agePercent >= 100) return;

    if (this.worldCollision) {
      if (!this.worldCollision.collide(p, previous, size)) return;
    } else {
      const radius = this.localKillCircleRadius! + size * this.source.CollisionModule!.radiusScale * .5 / this.collisionScale;
      if (!characterParticleCircleKillContact(p.position, previous, 0, 0, radius, this.collisionScale)) return;
      if (this.localInwardCircleContact) {
        // This emitter has inward radial velocity only. Zero bounce cancels the contact's normal velocity without reducing lifetime.
        for (const axis of axes) p.velocity[axis] = f(-p.animatedVelocity[axis]);
        return;
      }
    }
    for (const axis of axes) p.velocity[axis] = p.animatedVelocity[axis] = 0;
    p.agePercent = 100;
    p.remainingLifetime = 0;
  }
  private move(p: CharacterWorldParticle, dt: number, m: ArrayLike<number>, batchSeed: number, emitting = false, frameForceRandom?: Vector): void {
    const s = this.source, age = f(p.agePercent * f(.01));
    const gravity = s.InitialModule.gravityModifier;
    // Unity samples both gravity curve modes on the emitter clock (D4FA1B..D4FA2A).
    // Two curves use the same per-particle blend throughout the particle's lifetime.
    if (gravity.minMaxState === 1 || gravity.minMaxState === 2) {
      const blend = gravity.minMaxState === 2 ? salted(p.randomSeed, 0xe2b7c3c3).nextFloat() : 0;
      p.gravity = curve(gravity, f(this.playbackTime / s.lengthInSec), blend);
    }
    p.custom1 = { x: this.disabledLocalMeshCustomData ? 0 : characterParticleCustom1Curve(s.CustomDataModule.vector0_0, age, p.randomSeed, 0),
      y: this.disabledLocalMeshCustomData ? 0 : characterParticleCustom1Curve(s.CustomDataModule.vector0_1, age, p.randomSeed, 1) };
    const random = salted(p.randomSeed, 0xe0fbd834), localVelocity = { x: 0, y: 0, z: 0 };
    for (const axis of axes) localVelocity[axis] = s.VelocityModule.enabled ? curve(s.VelocityModule[axis], age, random.nextFloat()) : 0;
    const worldEmitterOrbit = this.worldPlanarRectangleOrbit || this.worldConeVolumeOrbit || this.worldRectangleBirthOrbit || this.worldFlatCircleTrail || this.worldEdgeRangeTrail
      || this.worldHemisphereOrbitRate || this.worldCircleLocalOrbit || this.worldEdgeOffsetOrbit || this.worldConeOffsetOrbit;
    if ((this.local || worldEmitterOrbit) && s.VelocityModule.enabled && dt > 0) {
      const { orbitalX, orbitalY, orbitalZ, radial: radialCurve } = s.VelocityModule;
      const axis = this.localOrbitAxis;
      const orbitalRandom = salted(p.randomSeed, 0xd1293bac);
      const orbitalCurves = [orbitalX, orbitalY, orbitalZ];
      const orbitPoint = this.localWorldVelocityFrame
        ? this.direction(p.position, this.localWorldVelocityFrame.toWorld) : { ...p.position };
      if (worldEmitterOrbit) {
        const dx = p.position.x - m[12], dy = p.position.y - m[13], dz = p.position.z - m[14];
        for (const [index, axis] of axes.entries()) {
          const column = index * 4;
          const scale2 = m[column] ** 2 + m[column + 1] ** 2 + m[column + 2] ** 2;
          orbitPoint[axis] = scale2 ? f((dx * m[column] + dy * m[column + 1] + dz * m[column + 2]) / scale2) : 0;
        }
      }
      // UnityPlayer 181183E64..181184083 rotates and normalizes the
      // position relative to the authored local pivot before radial motion.
      if (this.worldEdgeOffsetOrbit) orbitPoint.y = f(orbitPoint.y - s.VelocityModule.orbitalOffsetY!.scalar);
      if (this.worldConeOffsetOrbit) {
        // UnityPlayer 18118C1EA..18118C309 salts the XYZ pivot independently of the orbital angles.
        const offset = salted(p.randomSeed, 0x348bbbc3);
        offset.nextUInt(); // Y uses the second lane even when X is zero.
        orbitPoint.y = f(orbitPoint.y - curve(s.VelocityModule.orbitalOffsetY!, age, offset.nextFloat()));
      }
      const rotated = { ...orbitPoint };
      const rotate = (axis: number, angle: number) => {
        const cosine = f(Math.cos(angle)), sine = f(Math.sin(angle));
        const first = axes[(axis + 1) % 3], second = axes[(axis + 2) % 3];
        const a = rotated[first], b = rotated[second];
        rotated[first] = f(f(a * cosine) - f(b * sine));
        rotated[second] = f(f(a * sine) + f(b * cosine));
      };
      if (this.localOrbitXYZ || worldEmitterOrbit) {
        // The original orbital velocity matrix applies Z, then X, then Y.
        const angles = orbitalCurves.map(input => f(curve(input!, age, orbitalRandom.nextFloat()) * dt));
        rotate(2, angles[2]);
        rotate(0, angles[0]);
        rotate(1, angles[1]);
      } else {
        for (let index = 0; index < axis; index++) orbitalRandom.nextUInt();
        rotate(axis, f(curve(orbitalCurves[axis]!, age, orbitalRandom.nextFloat()) * dt));
      }
      // The orbital step rotates about the emitter center. Radial velocity
      // points outward from the position after that rotation.
      const normal = characterParticleNormalize(rotated);
      const radial = curve(radialCurve!, age, salted(p.randomSeed, 0xcab3921d).nextFloat());
      for (const axis of axes)
        localVelocity[axis] = f(localVelocity[axis] + f(f(f(rotated[axis] - orbitPoint[axis]) / dt) + f(normal[axis] * radial)));
    } else if (this.worldOrbitX && dt > 0) {
      // The existing local orbital-X job, evaluated in the current emitter's
      // YZ basis before converting its displacement back to world velocity.
      const yScaleSquared = m[4] ** 2 + m[5] ** 2 + m[6] ** 2;
      const zScaleSquared = m[8] ** 2 + m[9] ** 2 + m[10] ** 2;
      if (yScaleSquared && zScaleSquared) {
        const dx = p.position.x - m[12], dy = p.position.y - m[13], dz = p.position.z - m[14];
        const y = (dx * m[4] + dy * m[5] + dz * m[6]) / yScaleSquared;
        const z = (dx * m[8] + dy * m[9] + dz * m[10]) / zScaleSquared;
        const angle = f(curve(s.VelocityModule.orbitalX!, age, salted(p.randomSeed, 0xd1293bac).nextFloat()) * dt);
        const c = Math.cos(angle), sine = Math.sin(angle);
        localVelocity.y = f(localVelocity.y + (y * c - z * sine - y) / dt);
        localVelocity.z = f(localVelocity.z + (z * c + y * sine - z) / dt);
      }
    } else if (this.worldOrbitY && dt > 0) {
      // Rotate about the current emitter's local Y axis, then add that displacement as velocity.
      const xScaleSquared = m[0] ** 2 + m[1] ** 2 + m[2] ** 2;
      const zScaleSquared = m[8] ** 2 + m[9] ** 2 + m[10] ** 2;
      if (xScaleSquared && zScaleSquared) {
        const dx = p.position.x - m[12], dy = p.position.y - m[13], dz = p.position.z - m[14];
        const x = (dx * m[0] + dy * m[1] + dz * m[2]) / xScaleSquared;
        const z = (dx * m[8] + dy * m[9] + dz * m[10]) / zScaleSquared;
        const orbitalRandom = salted(p.randomSeed, 0xd1293bac);
        orbitalRandom.nextUInt(); // X consumes the first draw even when zero.
        const angle = f(curve(s.VelocityModule.orbitalY!, age, orbitalRandom.nextFloat()) * dt);
        const c = Math.cos(angle), sine = Math.sin(angle);
        localVelocity.x = f(localVelocity.x + (x * c + z * sine - x) / dt);
        localVelocity.z = f(localVelocity.z + (z * c - x * sine - z) / dt);
      }
    } else if (this.worldOrbitZ && dt > 0) {
      // World-space orbits use the world XY plane. Local-space orbits use the emitter's XY basis.
      const worldAxes = s.VelocityModule.inWorldSpace;
      const offset = [p.position.x - m[12], p.position.y - m[13], p.position.z - m[14]];
      const xScaleSquared = m[0] ** 2 + m[1] ** 2 + m[2] ** 2;
      const yScaleSquared = m[4] ** 2 + m[5] ** 2 + m[6] ** 2;
      if (worldAxes || (xScaleSquared && yScaleSquared)) {
        const [dx, dy, dz] = offset;
        const x = worldAxes ? dx : (dx * m[0] + dy * m[1] + dz * m[2]) / xScaleSquared;
        const y = worldAxes ? dy : (dx * m[4] + dy * m[5] + dz * m[6]) / yScaleSquared;
        const random = salted(p.randomSeed, 0xd1293bac);
        random.nextUInt();
        random.nextUInt();
        const angle = f(curve(s.VelocityModule.orbitalZ!, age, random.nextFloat()) * dt);
        const c = Math.cos(angle), sine = Math.sin(angle);
        const rotatedX = x * c - y * sine, rotatedY = x * sine + y * c;
        localVelocity.x = f(localVelocity.x + (rotatedX - x) / dt);
        localVelocity.y = f(localVelocity.y + (rotatedY - y) / dt);
        if (!zeroCurve(s.VelocityModule.radial)) {
          // The tilted Circle contributes depth when deriving its radial direction.
          const zScaleSquared = m[8] ** 2 + m[9] ** 2 + m[10] ** 2;
          const z = (this.randomCircleBurstSpread || this.worldTumblingNoiseMesh) && zScaleSquared
            ? (dx * m[8] + dy * m[9] + dz * m[10]) / zScaleSquared : 0;
          const normal = characterParticleNormalize({ x: rotatedX, y: rotatedY, z });
          const radial = curve(s.VelocityModule.radial!, age, salted(p.randomSeed, 0xcab3921d).nextFloat());
          localVelocity.x = f(localVelocity.x + f(normal.x * radial));
          localVelocity.y = f(localVelocity.y + f(normal.y * radial));
          if (z) localVelocity.z = f(localVelocity.z + f(normal.z * radial));
        }
      }
    }
    if ((this.worldEdgeMeshRotation || this.worldEdgeBirthParent || this.worldEdgeRadialVelocity || this.worldDissolvingIceBurst || this.worldHalfCircleRadialSmoke
      || (this.worldTumblingNoiseMesh && s.VelocityModule.inWorldSpace)) && s.VelocityModule.enabled) {
      const offset = { x:p.position.x-m[12],y:p.position.y-m[13],z:p.position.z-m[14] };
      // The existing World local-orbit job resolves the current emitter basis.
      // A source Z=0 plane has no local depth; Local radial uses that same XY position.
      const point = { ...offset };
      if (this.worldEdgeLocalStream || this.worldEdgeBirthParent || this.worldFacingRotation || this.worldEdgeRadialVelocity || this.worldDissolvingIceBurst || this.worldHalfCircleRadialSmoke) for (const [index, axis] of axes.entries()) {
        const column=index*4, squared=m[column]**2+m[column+1]**2+m[column+2]**2;
        point[axis]=squared ? (offset.x*m[column]+offset.y*m[column+1]+offset.z*m[column+2])/squared : 0;
      }
      const outward = characterParticleNormalize(point);
      const radial = curve(s.VelocityModule.radial!, age, salted(p.randomSeed, 0xcab3921d).nextFloat());
      for (const axis of axes) localVelocity[axis] = f(localVelocity[axis] + f(outward[axis] * radial));
    }
    if (this.worldDebrisStretchBurst || this.worldDebrisForceBurst) {
      // A World radial velocity points from the active emitter to the particle.
      const outward = characterParticleNormalize({ x:p.position.x-m[12], y:p.position.y-m[13], z:p.position.z-m[14] });
      const radial = this.source.VelocityModule.radial!.scalar;
      for (const axis of axes) localVelocity[axis] = f(localVelocity[axis] + f(outward[axis] * radial));
    }
    p.animatedVelocity = this.localWorldVelocityFrame ? this.direction(localVelocity, this.localWorldVelocityFrame.toLocal)
      : s.VelocityModule.inWorldSpace ? localVelocity : this.velocityDirection(localVelocity, m);
    let noiseRotation = 0;
    if (this.noiseOffset && (this.highOctaveNoise || s.NoiseModule.separateAxes)) {
      const noise = s.NoiseModule;
      const frequency = Math.max(f(0.000001), noise.frequency);
      const secondFrequency = f(frequency * (noise.octaveScale ?? 1));
      const weight = noise.octaveMultiplier ?? 0, totalWeight = f(1 + weight);
      // Unity's High octave wrapper 0x181130150 normalizes each derivative before the curl.
      const derivative = (x: number, y: number, z: number) => {
        const first = swordClientNoiseDerivative(x, y, z, frequency);
        if (!this.highOctaveNoise) return first;
        const second = swordClientNoiseDerivative(x, y, z, secondFrequency);
        return [f(f(first[0] + f(second[0] * weight)) / totalWeight), f(f(first[1] + f(second[1] * weight)) / totalWeight)];
      };
      const x = f(p.position.x + this.noiseOffset.x), y = f(p.position.y + this.noiseOffset.y);
      const z = f(p.position.z + this.noiseOffset.z), xx = f(x + 100);
      const a = derivative(z, y, f(x + this.noiseScroll));
      const b = derivative(xx, z, f(y + this.noiseScroll));
      const c = derivative(y, xx, f(z + this.noiseScroll));
      const curl = [f(c[0] - b[1]), f(a[0] - c[1]), f(b[0] - a[1])];
      const amount = swordParticleMinMaxCurve(noise.positionAmount, age, salted(p.randomSeed, 0xb77ce39a).nextFloat());
      const random = salted(p.randomSeed, 0x3edcba94);
      const damping = noise.damping ? f(1 / frequency) : 1;
      const sampleStrength = (strength: ParticleCurve) => f(swordParticleMinMaxCurve(strength, age, random.nextFloat()) * damping);
      const sharedStrength = sampleStrength(noise.strength);
      const strengths = noise.separateAxes ? [sharedStrength, sampleStrength(noise.strengthY!), sampleStrength(noise.strengthZ!)]
        : [sharedStrength, sharedStrength, sharedStrength];
      for (const [index, axis] of axes.entries()) {
        const strength = strengths[index];
        p.animatedVelocity[axis] = f(p.animatedVelocity[axis] + f(f(curl[index] * strength) * amount));
      }
    } else if (this.noiseOffset) {
      const noise = swordParticleNoiseVelocity(s.NoiseModule, p.position, age, p.randomSeed, this.noiseOffset, this.noiseScroll);
      for (const axis of axes) p.animatedVelocity[axis] = f(p.animatedVelocity[axis] + noise[axis]);
      if (this.highNoiseAppearance) {
        // Native 181139F90: scalar rotation consumes noise Z in radians.
        noiseRotation = f(noise.z * f(f(dt * f(.008726646192371845)) * s.NoiseModule.rotationAmount.scalar));
        // 18112C080 uses scalar noise X after the lifetime size module.
        p.noiseSizeFactor = Math.max(0, f(1 + f(f(.5 * s.NoiseModule.sizeAmount.scalar) * noise.x)));
      }
    } else if (s.NoiseModule.enabled) {
      const noise = s.NoiseModule;
      // Use the existing Medium-quality curl and the source's separate-axis
      // strength draws. Each axis consumes the next value from the same seed.
      const curl = storyOmenPopupMediumNoiseVector({
        systemSeed: this.seed, position: p.position, scroll: this.noiseScroll,
        frequency: Math.max(f(0.000001), noise.frequency), octaves: noise.octaves,
        octaveScale: noise.octaveScale ?? 1, octaveMultiplier: noise.octaveMultiplier ?? 1, damping: noise.damping,
      });
      const amount = swordParticleMinMaxCurve(noise.positionAmount, age, salted(p.randomSeed, 0xb77ce39a).nextFloat());
      const random = salted(p.randomSeed, 0x3edcba94);
      const strengths = [noise.strength, noise.strengthY!, noise.strengthZ!];
      const sharedStrength = noise.separateAxes ? undefined : swordParticleMinMaxCurve(noise.strength, age, random.nextFloat());
      if (this.mediumSharedCircleSize) {
        // Scalar Noise size uses the shared X sample after Size over Lifetime.
        const xNoise = f(curl.x * sharedStrength!);
        const sizeAmount = swordParticleMinMaxCurve(noise.sizeAmount, age);
        p.noiseSizeFactor = Math.max(0, f(1 + f(f(.5 * sizeAmount) * xNoise)));
      }
      for (const [index, axis] of axes.entries()) {
        const strength = sharedStrength ?? swordParticleMinMaxCurve(strengths[index], age, random.nextFloat());
        p.animatedVelocity[axis] = f(p.animatedVelocity[axis] + f(f(curl[axis] * strength) * amount));
      }
    }
    const force = s.ForceModule;
    let forceAcceleration: Vector | undefined;
    if (this.forceEnabled) {
      // Non-randomized Force retains the per-particle salted XYZ sample.
      // RandomizePerFrame takes this packet's independent Force-lane samples.
      if (force.randomizePerFrame && !frameForceRandom) throw new Error('Missing native Force packet');
      const forceRandom = frameForceRandom ? undefined : salted(p.randomSeed, 0x12460f3b);
      const acceleration = { x: 0, y: 0, z: 0 };
      for (const axis of axes) acceleration[axis] = curve(force[axis]!, age, frameForceRandom?.[axis] ?? forceRandom!.nextFloat());
      forceAcceleration = force.inWorldSpace ? acceleration : this.worldShapeOnlyRectangle
        ? this.velocityDirection(acceleration, m) : this.direction(acceleration, m);
    }
    this.cylinderForce?.step(p.position,p.velocity,p.randomSeed,dt,m);
    this.staticPhysics?.applyForce(p,dt);
    this.sphereDrag?.step(p.position,p.velocity,p.animatedVelocity,this.renderAppearance(p).size.x,p.randomSeed,dt);
    const total = { x: 0, y: 0, z: 0 };
    for (const axis of axes) {
      // Native gravity two-constant branch D4FA73..D4FA7E applies dt
      // to world gravity before multiplying the per-particle modifier D4FDE9.
      p.velocity[axis] = f(p.velocity[axis] + f(f(this.frameGravity[axis] * dt) * p.gravity));
      if (forceAcceleration) p.velocity[axis] = f(p.velocity[axis] + f(forceAcceleration[axis] * dt));
      total[axis] = f(p.velocity[axis] + p.animatedVelocity[axis]);
    }
    const limit = s.ClampVelocityModule;
    if (limit.enabled) {
      if (limit.separateAxis) {
        if (this.worldPlanarRectangleOrbit && (m[8] || m[9] || m[10] || m[1] || m[4] || m[6]
          || Math.abs(m[2]) > Math.abs(m[0]) * 1e-6))
          throw new Error('World Rectangle axis limits require the original flattened emitter');
        const damping = f(1 - f(Math.pow(f(1 - limit.dampen), f(Math.abs(dt) * 30))));
        for (const axis of axes) {
          const speed = Math.abs(total[axis]);
          // This World Rectangle has an axis-aligned, flattened emitter. Its Local
          // clamp uses the same axis magnitudes, including after the source yaw flip.
          const maximum = this.worldPlanarRectangleOrbit ? curve(limit[axis]!, age) : limit[axis]!.scalar;
          if (speed <= maximum) continue;
          const clamped = f(speed + f(f(maximum - speed) * damping));
          p.velocity[axis] = f(Math.sign(total[axis]) * clamped - p.animatedVelocity[axis]);
          total[axis] = f(p.velocity[axis] + p.animatedVelocity[axis]);
        }
      } else {
        const speed = f(Math.sqrt(f(f(total.x * total.x) + f(f(total.y * total.y) + f(total.z * total.z)))));
        const maximum = curve(limit.magnitude, age, swordParticleLimitRandom(p.randomSeed));
        let clamped = speed;
        if (speed > maximum && speed > 0) {
          const damping = f(1 - f(Math.pow(f(1 - limit.dampen), f(Math.abs(dt) * 30))));
          clamped = f(speed + f(f(maximum - speed) * damping));
        }
        // The source magnitude limiter normalizes velocity even below its limit.
        const normal = characterParticleNormalize(total);
        for (const axis of axes) {
          total[axis] = f(normal[axis] * clamped);
          p.velocity[axis] = f(total[axis] - p.animatedVelocity[axis]);
          total[axis] = f(p.velocity[axis] + p.animatedVelocity[axis]);
        }
      }
      if (limit.drag.scalar) {
        const actual = f(Math.hypot(total.x, total.y, total.z));
        const dragMode = limit.drag.minMaxState;
        const dragRandom = dragMode === 2 || dragMode === 3 ? salted(p.randomSeed, 0xa6790296).nextFloat() : 0;
        let area = 1;
        if (limit.multiplyDragByParticleSize) {
          // UnityPlayer D402A7 selects current size when the lifetime-size buffer exists.
          const size = s.InitialModule.size3D && !this.circleAxisSizeDrag
            ? p.startSize3D.x : f(p.startSize3D.x * this.sizeFactorAt(age, p.randomSeed));
          const radius = f(size * .5);
          area = f(f(radius * f(Math.PI)) * radius);
        }
        const speedFactor = limit.multiplyDragByParticleVelocity ? f(actual * actual) : 1;
        const rate = f(f(curve(limit.drag, age, dragRandom) * area) * speedFactor);
        const remaining = Math.max(0, f(actual - f(rate * dt)));
        for (const axis of axes) {
          total[axis] = actual > 0 ? f(f(total[axis] / actual) * remaining) : 0;
          p.velocity[axis] = f(total[axis] - p.animatedVelocity[axis]);
        }
      }
    }
    // UnityPlayer 0x18118467D broadcasts lane zero with pshufd ... ,0.
    const modifier = s.VelocityModule.enabled ? characterParticleSpeedModifier(s.VelocityModule.speedModifier, age, batchSeed) : 1;
    // Emission job 0x180D8A843 multiplies dt by modifier before totalVelocity;
    // subsequent frames 0x180D7EABB multiply totalVelocity by modifier first.
    for (const axis of axes) p.position[axis] = f(p.position[axis] + (emitting
      ? f(total[axis] * f(dt * modifier)) : f(f(total[axis] * modifier) * dt)));
    const rotation = p.rotation3D ??= { x: 0, y: 0, z: f(p.rotation * degrees) };
    if (this.highNoiseAppearance) {
      p.rotation = f(p.rotation + noiseRotation);
      rotation.z = f(p.rotation * degrees);
    }
    if (s.RotationModule.enabled) {
      const random = salted(p.randomSeed, 0x6aed452e).nextFloat();
      const { x, y, curve: z } = s.RotationModule;
      if (s.RotationModule.separateAxes) {
        rotation.x = f(rotation.x + f(f(curve(x!, age, random) * degrees) * dt));
        rotation.y = f(rotation.y + f(f(curve(y!, age, random) * degrees) * dt));
      }
      rotation.z = f(rotation.z + f(f(curve(z, age, random) * degrees) * dt));
    }
    const speedRotation = s.RotationBySpeedModule;
    if (speedRotation?.enabled) {
      // Constant and TwoConstants do not depend on the sampled speed range.
      const random = speedRotation.curve.minMaxState === 3 ? salted(p.randomSeed, 0xdec4aea1).nextFloat() : 0;
      if (speedRotation.separateAxes) {
        rotation.x = f(rotation.x + f(f(curve(speedRotation.x!, 0, random) * degrees) * dt));
        rotation.y = f(rotation.y + f(f(curve(speedRotation.y!, 0, random) * degrees) * dt));
      }
      let angularSpeed = speedRotation.curve.minMaxState === 3
        ? curve(speedRotation.curve, 0, random) : speedRotation.curve.scalar;
      if (this.localCircleSpeedAtlas && speedRotation.curve.minMaxState === 1) {
        const speed = Math.hypot(total.x, total.y, total.z) * Math.abs(modifier);
        const range = speedRotation.range!;
        const speedFraction = Math.max(0, Math.min(1, (speed - range.x) / (range.y - range.x)));
        angularSpeed = curve(speedRotation.curve, speedFraction, 0);
      }
      const reverse = this.worldConeVolumeOrbit && s.InitialModule.randomizeRotationDirection > 0
        && salted(p.randomSeed, 0xff2bb1a4).nextFloat() <= s.InitialModule.randomizeRotationDirection;
      rotation.z = f(rotation.z + f(f((reverse ? -angularSpeed : angularSpeed) * degrees) * dt));
    }
  }
}
