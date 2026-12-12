import type { CharacterWorldParticle, CharacterWorldParticleSource } from './characterSpineWorldParticles';
type Point = readonly [number, number, number];
type BirthTrack = { point: Point; remainder: number };
const f = Math.fround;
const axes = ['x', 'y', 'z'] as const;

/** The audited World Birth targets have no inherited size/colour/velocity.
 * Keep their serialized EmissionModule; emission is driven by each parent
 * particle instead of the child's Transform. Other Birth settings stay closed. */
/** Awake, shapeless distance targets used by the original viewport Rectangle Birth pair. */
export function hasAwakeShapelessWorldBirth(source: CharacterWorldParticleSource): boolean {
  const { InitialModule: initial, EmissionModule: emission, UVModule: uv } = source;
  const zero = (value: { minMaxState: number; scalar: number }) => value.minMaxState === 0 && value.scalar === 0;
  return source.moveWithTransform === 1 && source.scalingMode === 0 && source.playOnAwake === true
    && !source.looping && !source.prewarm && !source.ShapeModule.enabled && !source.SubModule?.enabled
    && !initial.size3D && !initial.rotation3D && zero(initial.startSpeed) && zero(initial.gravityModifier)
    && !source.VelocityModule.enabled && !source.NoiseModule.enabled && !source.ForceModule.enabled
    && !source.RotationModule.enabled && !source.RotationBySpeedModule?.enabled && !source.CollisionModule?.enabled
    && !source.ExternalForcesModule?.enabled && emission.enabled && zero(emission.rateOverTime)
    && emission.rateOverDistance.minMaxState === 0 && Number.isFinite(emission.rateOverDistance.scalar)
    && emission.rateOverDistance.scalar > 0 && emission.m_Bursts.length === 0
    && source.CustomDataModule.mode0 === 1 && source.CustomDataModule.vectorComponentCount0 === 2 && source.CustomDataModule.mode1 === 0
    && uv.enabled && uv.mode === 0 && uv.timeMode === 0 && uv.animationType === 0 && uv.tilesX === 1 && uv.tilesY === 2
    && uv.frameOverTime.minMaxState === 0 && uv.frameOverTime.scalar === Math.fround(.9999)
    && uv.startFrame.minMaxState === 0 && [0, .5].includes(uv.startFrame.scalar) && uv.cycles === 1;
}

export function worldBirthEmission(source: CharacterWorldParticleSource): 'burst' | 'distance' | undefined {
  if (hasAwakeShapelessWorldBirth(source)) return 'distance';
  const emission = source.EmissionModule;
  const initial = source.InitialModule;
  const shape = source.ShapeModule;
  const zero = (value: { minMaxState: number; scalar: number }) => value.minMaxState === 0 && value.scalar === 0;
  if (source.moveWithTransform !== 1 || source.scalingMode !== 0 || source.playOnAwake || source.prewarm || source.SubModule?.enabled
    || initial.size3D || initial.rotation3D || !zero(initial.startSpeed)
    || source.ForceModule.enabled || source.RotationModule.enabled || source.RotationBySpeedModule?.enabled
    || source.CollisionModule?.enabled || !emission.enabled || !zero(emission.rateOverTime)
    || emission.rateOverDistance.minMaxState !== 0 || source.CustomDataModule.mode1 !== 0) return;

  const bursts = emission.m_Bursts;
  const velocity = source.VelocityModule;
  const scalarRange = (value?: { minMaxState: number; scalar: number; minScalar: number }) =>
    value !== undefined && [0, 3].includes(value.minMaxState) && Number.isFinite(value.scalar) && Number.isFinite(value.minScalar);
  if (!source.looping && source.lengthInSec > 0 && !bursts.length
    && shape.enabled && shape.type === 0 && shape.radius.mode === 0 && shape.radius.value > 0
    && Number.isFinite(shape.radius.value) && shape.radiusThickness === 1 && shape.arc.mode === 0 && shape.arc.value === 360
    && !shape.randomDirectionAmount && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && velocity.enabled && velocity.inWorldSpace === true && scalarRange(initial.gravityModifier)
    && [velocity.x, velocity.y, velocity.z, velocity.speedModifier].every(scalarRange)
    && [velocity.orbitalX, velocity.orbitalY, velocity.orbitalZ, velocity.orbitalOffsetX, velocity.orbitalOffsetY,
      velocity.orbitalOffsetZ, velocity.radial].every(value => value !== undefined && zero(value))
    && !source.NoiseModule.enabled && !source.ExternalForcesModule?.enabled
    && emission.rateOverDistance.scalar > 0 && Number.isFinite(emission.rateOverDistance.scalar)) return 'distance';
  if (!zero(initial.gravityModifier) || velocity.enabled) return;
  if (!source.looping && !shape.enabled && emission.rateOverDistance.scalar === 0 && bursts.length === 1) {
    const burst = bursts[0];
    if (burst.time === 0 && burst.cycleCount === 1 && burst.probability === 1 && burst.countCurve.minMaxState === 0 && burst.countCurve.scalar === 1
      && !source.NoiseModule.enabled && !source.ExternalForcesModule?.enabled) return 'burst';
  }
  if (source.looping && source.lengthInSec > 0 && shape.enabled && shape.type === 10 && shape.arc.mode === 0 && shape.arc.value === 360
    && shape.radius.mode === 0 && shape.radius.value > 0 && shape.radiusThickness === 1 && !shape.randomDirectionAmount
    && !shape.randomPositionAmount && !shape.sphericalDirectionAmount && !shape.alignToDirection
    && axes.every(axis => shape.m_Position[axis] === 0 && shape.m_Rotation[axis] === 0 && shape.m_Scale[axis] === 1)
    && !bursts.length && emission.rateOverDistance.scalar > 0 && Number.isFinite(emission.rateOverDistance.scalar)) return 'distance';
}

/** Explicit null influence lists select no force fields in the original. */
export function hasEmptyBirthForceList(source: CharacterWorldParticleSource): boolean {
  const field = source.ExternalForcesModule;
  return worldBirthEmission(source) === 'distance' && field?.enabled === true && field.influenceFilter === 1
    && field.influenceList.length > 0 && field.influenceList.every(pointer => pointer.m_PathID === '0');
}

/** Unity's World Birth shape faces the parent's total velocity, with the
 * original emitter's forward axis as up. Native +/-X,+Y,+/-Z/diagonal controls
 * distinguish this from the ordinary camera/up-Y LookRotation. */
export function worldBirthEmitterMatrix(emitter: ArrayLike<number>, velocity: Point): number[] {
  const length = Math.hypot(...velocity);
  const result = Array.from(emitter);
  if (length < 1e-6) return result;

  const forward = velocity.map(value => value / length);
  const scales = [0, 4, 8].map(offset => Math.hypot(emitter[offset], emitter[offset + 1], emitter[offset + 2]));
  const normal = scales[2] ? [emitter[8], emitter[9], emitter[10]] : [
    emitter[1] * emitter[6] - emitter[2] * emitter[5],
    emitter[2] * emitter[4] - emitter[0] * emitter[6],
    emitter[0] * emitter[5] - emitter[1] * emitter[4],
  ];
  // A planar child has a zero Z scale. Its XY basis still gives its forward direction.
  const normalLength = Math.hypot(...normal);
  if (!(normalLength > 0) || !Number.isFinite(normalLength)) throw new Error('Invalid World birth emitter basis');
  const up = normal.map(value => value / normalLength);
  let right = [
    up[1] * forward[2] - up[2] * forward[1],
    up[2] * forward[0] - up[0] * forward[2],
    up[0] * forward[1] - up[1] * forward[0],
  ];
  let magnitude = Math.hypot(...right);
  if (magnitude < 1e-6) {
    // The collinear native fallback rotates +Z to forward without extra roll.
    const z = forward[2];
    if (z > 1 - 1e-6) right = [1, 0, 0];
    else if (z < -1 + 1e-6) right = [-1, 0, 0];
    else {
      const inverse = 1 / (1 + z);
      right = [1 - forward[0] * forward[0] * inverse, -forward[0] * forward[1] * inverse, -forward[0]];
    }
    magnitude = Math.hypot(...right);
  }
  right = right.map(value => value / magnitude);
  const vertical = [
    forward[1] * right[2] - forward[2] * right[1],
    forward[2] * right[0] - forward[0] * right[2],
    forward[0] * right[1] - forward[1] * right[0],
  ];
  for (const [column, basis] of [right, vertical, forward].entries()) {
    for (let row = 0; row < 3; row++) {
      result[column * 4 + row] = f(basis[row] * scales[column]);
    }
  }
  return result;
}

/** One independent distance remainder per parent, and one shared target PS
 * random stream. Each crossing invokes Emit(1), preserving original lane zero. */
export class CharacterSpineWorldBirthEmitter {
  private readonly tracks = new WeakMap<CharacterWorldParticle, BirthTrack>();
  constructor(readonly kind: 'burst' | 'distance', private readonly rate: number) {}

  advance(particles: readonly CharacterWorldParticle[], dt: number, emitter: ArrayLike<number>,
    emit: (point: Point, matrix: ArrayLike<number>, age: number) => void): void {
    for (const particle of particles) {
      if (particle.agePercent >= 100) continue;
      const point = [particle.position.x, particle.position.y, particle.position.z] as const;
      let previous = this.tracks.get(particle);
      if (!previous) {
        if (!particle.birthPosition) throw new Error('Missing original parent Birth position');
        previous = { point: particle.birthPosition, remainder: 0 };
        if (this.kind === 'burst') {
          const age = Math.min(dt, Math.max(0, f(f(particle.agePercent * .01) * particle.startLifetime)));
          emit(particle.birthPosition, emitter, age);
        }
      }
      if (this.kind === 'distance') {
        const previousPoint = previous.point;
        const displacement = point.map((value, index) => f(value - previousPoint[index]));
        const [x, y, z] = displacement;
        const distance = f(Math.sqrt(f(f(f(x * x) + f(y * y)) + f(z * z))));
        const accrued = f(distance * this.rate);
        const accumulated = f(previous.remainder + accrued);
        const count = Math.floor(accumulated);
        const remainder = f(accumulated - count);
        const matrix = worldBirthEmitterMatrix(emitter, [
          f(particle.velocity.x + particle.animatedVelocity.x),
          f(particle.velocity.y + particle.animatedVelocity.y),
          f(particle.velocity.z + particle.animatedVelocity.z),
        ]);
        const aliveStep = Math.min(dt, Math.max(0, f(f(particle.agePercent * .01) * particle.startLifetime)));
        for (let index = 0; index < count; index++) {
          const ageFraction = f((count - index - 1 + remainder) / accrued);
          const progress = f(1 - ageFraction);
          const emissionPoint: Point = [
            f(previousPoint[0] + f(displacement[0] * progress)),
            f(previousPoint[1] + f(displacement[1] * progress)),
            f(previousPoint[2] + f(displacement[2] * progress)),
          ];
          emit(emissionPoint, matrix, f(aliveStep * ageFraction));
        }
        previous = { point, remainder };
      } else previous = { point, remainder: 0 };
      this.tracks.set(particle, previous);
    }
  }
}
