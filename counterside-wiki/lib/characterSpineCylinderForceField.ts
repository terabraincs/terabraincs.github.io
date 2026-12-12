import { SwordTrainingParticleRandom } from './swordTrainingClientParticles';
import { characterParticleMinMaxCurve as curve, characterParticleNormalize } from './characterSpineParticleMath';
import { characterEffectTrs } from './characterSpineEffectPose';
import { inverseTransformPoint, multiplyCharacterEffectMatrices } from './characterSpineEffectMesh';

type Curve = Parameters<typeof curve>[0];
type Vector = { x: number; y: number; z: number };
export type CharacterCylinderForceBinding = {
  sourceId: string;
  localPosition: readonly number[]; localRotation: readonly number[]; localScale: readonly number[];
  parameters: {
    m_Shape: number; m_StartRange: number; m_EndRange: number; m_Length: number; m_GravityFocus: number;
    m_RotationRandomness: { x: number; y: number };
    m_DirectionCurveX: Curve; m_DirectionCurveY: Curve; m_DirectionCurveZ: Curve;
    m_GravityCurve: Curve; m_RotationSpeedCurve: Curve; m_RotationAttractionCurve: Curve; m_DragCurve: Curve;
    m_VectorField: { m_PathID: string };
  };
};
const f = Math.fround, axes = ['x', 'y', 'z'] as const;
const zero = (value: Curve) => value.minMaxState === 0 && value.scalar === 0;

/** Original explicit-list Cylinder without gravity, drag, or a vector texture.
 * UnityPlayer 0x181122FB3 / 0x18112343C / 0x181123490 keeps distinct salted
 * direction, rotation-speed and attraction ranges. 0x18112367A applies 30*dt
 * after direction acceleration; the attraction step is not clamped. */
export class CharacterSpineCylinderForceField {
  private readonly local: Float32Array;
  constructor(readonly binding: CharacterCylinderForceBinding, readonly multiplier: number) {
    const p = binding.parameters;
    if (p.m_Shape !== 2 || p.m_StartRange !== 0 || !(p.m_EndRange > 0) || !(p.m_Length > 0)
      || !Number.isFinite(p.m_EndRange) || !Number.isFinite(p.m_Length) || p.m_GravityFocus
      || p.m_RotationRandomness.x || p.m_RotationRandomness.y || !zero(p.m_GravityCurve) || !zero(p.m_DragCurve)
      || p.m_VectorField.m_PathID !== '0' || !Number.isFinite(multiplier) || multiplier < 0
      || binding.localScale.some(value => !(value > 0) || !Number.isFinite(value))
      || [p.m_DirectionCurveX, p.m_DirectionCurveY, p.m_DirectionCurveZ, p.m_RotationSpeedCurve, p.m_RotationAttractionCurve]
        .some(value => ![0, 3].includes(value.minMaxState) || !Number.isFinite(value.scalar) || !Number.isFinite(value.minScalar)))
      throw new Error('Unsupported original particle Cylinder force field');
    this.local = characterEffectTrs(binding.localPosition, binding.localRotation, binding.localScale);
  }
  step(position: Vector, velocity: Vector, seed: number, dt: number, emitter: ArrayLike<number>): void {
    if (dt <= 0) return;
    const matrix = multiplyCharacterEffectMatrices(emitter, this.local), p = this.binding.parameters;
    const local = inverseTransformPoint(matrix, [position.x, position.y, position.z]);
    if (!local || Math.abs(local[1]) > p.m_Length * .5 || local[0] ** 2 + local[2] ** 2 > p.m_EndRange ** 2) return;
    // Native direction acceleration uses the full Transform basis, including scale.
    // The rotation axis and tangent are unit directions.
    const basis = [0, 4, 8].map(column => characterParticleNormalize({ x: matrix[column], y: matrix[column + 1], z: matrix[column + 2] }));
    const random = new SwordTrainingParticleRandom((seed + 0x49ca3fc1) >>> 0);
    const direction = [p.m_DirectionCurveX, p.m_DirectionCurveY, p.m_DirectionCurveZ].map(value => curve(value, 0, random.nextFloat()));
    for (const axis of axes) {
      const acceleration = f(f(f(matrix[axes.indexOf(axis)] * direction[0]) + f(matrix[4 + axes.indexOf(axis)] * direction[1])) + f(matrix[8 + axes.indexOf(axis)] * direction[2]));
      velocity[axis] = f(velocity[axis] + f(f(acceleration * dt) * this.multiplier));
    }
    if (zero(p.m_RotationSpeedCurve) || zero(p.m_RotationAttractionCurve)) return;
    const speed = f(curve(p.m_RotationSpeedCurve, 0, new SwordTrainingParticleRandom((seed + 0xbfb09356) >>> 0).nextFloat()) * this.multiplier);
    const attraction = f(curve(p.m_RotationAttractionCurve, 0, new SwordTrainingParticleRandom((seed + 0xa12a3aba) >>> 0).nextFloat()) * this.multiplier);
    const offset = { x: position.x - matrix[12], y: position.y - matrix[13], z: position.z - matrix[14] };
    const axis = basis[1];
    const cross = { x: f(axis.y * offset.z - axis.z * offset.y),
      y: f(axis.z * offset.x - axis.x * offset.z), z: f(axis.x * offset.y - axis.y * offset.x) };
    const tangent = cross.x*cross.x+cross.y*cross.y+cross.z*cross.z>1e-12 ? characterParticleNormalize(cross) : {x:0,y:0,z:0};
    for (const channel of axes) velocity[channel] = f(velocity[channel] + f(f(f(f(tangent[channel] * speed) - velocity[channel]) * attraction) * f(30 * dt)));
  }
}
