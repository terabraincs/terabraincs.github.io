import { SwordTrainingParticleRandom } from './swordTrainingClientParticles';
import { characterParticleMinMaxCurve as curve, characterParticleNormalize } from './characterSpineParticleMath';
import { inverseTransformPoint } from './characterSpineEffectMesh';
import type { CharacterCylinderForceBinding } from './characterSpineCylinderForceField';

type Vector = { x: number; y: number; z: number };
export type CharacterSphereDragSource = {
  sourceId: string; forcePath: string;
  parameters: CharacterCylinderForceBinding['parameters'] & {
    m_MultiplyDragByParticleSize: boolean; m_MultiplyDragByParticleVelocity: boolean;
    m_VectorFieldSpeedCurve: Parameters<typeof curve>[0]; m_VectorFieldAttractionCurve: Parameters<typeof curve>[0];
  };
  multiplier: number;
};
const f = Math.fround, axes = ['x', 'y', 'z'] as const;
/** Original Sphere explicit-list drag. UnityPlayer 181122F30..F74 excludes
 * positions outside [StartRange,EndRange]. 181123F49 salts each particle with
 * 0x653aecf2; 18112408D..13B subtracts drag*pi*(currentSize/2)^2*speed^2*dt
 * from total speed and then restores base velocity by subtracting animated velocity.
 * Sphere gravity is applied first, with the original 30*dt force step. */
export class CharacterSpineSphereDragField {
  private matrix?: Float32Array;
  private active = false;
  constructor(readonly source: CharacterSphereDragSource) {
    const p = source.parameters, zero = (v: Parameters<typeof curve>[0]) => v.minMaxState === 0 && v.scalar === 0;
    const boxDrag = p.m_Shape === 3 && p.m_StartRange === 0 && zero(p.m_GravityCurve)
      && p.m_VectorFieldSpeedCurve.minMaxState === 3 && p.m_VectorFieldSpeedCurve.scalar === 0
      && p.m_VectorFieldSpeedCurve.minScalar === 0;
    if ((!boxDrag && p.m_Shape !== 0) || !Number.isFinite(p.m_StartRange) || p.m_StartRange < 0 || !(p.m_EndRange > p.m_StartRange)
      || !Number.isFinite(p.m_EndRange) || p.m_GravityFocus || p.m_RotationRandomness.x || p.m_RotationRandomness.y
      || p.m_VectorField.m_PathID !== '0' || !p.m_MultiplyDragByParticleVelocity
      || (!boxDrag && p.m_VectorFieldSpeedCurve.minMaxState !== 0) || !Number.isFinite(p.m_VectorFieldSpeedCurve.scalar)
      || p.m_GravityCurve.minMaxState !== 0 || !Number.isFinite(p.m_GravityCurve.scalar)
      || ![p.m_DirectionCurveX,p.m_DirectionCurveY,p.m_DirectionCurveZ,p.m_RotationSpeedCurve,
        p.m_RotationAttractionCurve,p.m_VectorFieldAttractionCurve].every(zero)
      || ![0,3].includes(p.m_DragCurve.minMaxState) || [p.m_DragCurve.scalar,p.m_DragCurve.minScalar]
        .some(v => !Number.isFinite(v) || v < 0) || !Number.isFinite(source.multiplier) || source.multiplier < 0)
      throw new Error('Unsupported original particle size/speed drag field');
  }
  setFrame(matrix: Float32Array, active: boolean): void { this.matrix = matrix; this.active = active; }
  step(position: Vector, velocity: Vector, animated: Vector, size: number, seed: number, dt: number): void {
    if (!this.active || !this.matrix || dt <= 0) return;
    const local = inverseTransformPoint(this.matrix, [position.x,position.y,position.z]);
    if (!local) throw new Error('Singular original particle drag transform');
    const p = this.source.parameters;
    const distance = f(p.m_Shape === 3 ? Math.max(...local.map(Math.abs)) : Math.hypot(...local));
    if (distance < p.m_StartRange || distance > p.m_EndRange) return;
    if (p.m_GravityCurve.scalar !== 0) {
      const towardCenter = characterParticleNormalize({ x: f(this.matrix[12] - position.x),
        y: f(this.matrix[13] - position.y), z: f(this.matrix[14] - position.z) });
      const amount = f(f(p.m_GravityCurve.scalar * this.source.multiplier) * f(30 * dt));
      for (const axis of axes) velocity[axis] = f(velocity[axis] + f(towardCenter[axis] * amount));
    }
    const total = {x:f(velocity.x+animated.x),y:f(velocity.y+animated.y),z:f(velocity.z+animated.z)};
    const squared = f(f(f(total.x*total.x)+f(total.y*total.y))+f(total.z*total.z)), speed = f(Math.sqrt(squared));
    if (speed < 1e-15) return;
    const sample = curve(p.m_DragCurve,0,new SwordTrainingParticleRandom((seed+0x653aecf2)>>>0).nextFloat());
    const radius = f(size*.5);
    const area = p.m_MultiplyDragByParticleSize ? f(f(f(Math.PI)*radius)*radius) : 1;
    const drag = f(f(f(f(sample*area)*squared)*dt)*this.source.multiplier);
    const remaining = Math.max(0,f(speed-drag));
    for (const axis of axes) velocity[axis] = f(f(f(total[axis]/speed)*remaining)-animated[axis]);
  }
}
