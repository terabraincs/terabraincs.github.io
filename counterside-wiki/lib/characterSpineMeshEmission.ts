import { characterEffectTrs } from './characterSpineEffectPose';
import { characterEffectEulerQuaternion } from './characterSpineEffectRotation';

export type CharacterParticleShapeMesh = {
  readonly sourceId: string;
  readonly sourceRawSha256: string;
  readonly positions: readonly (readonly number[])[];
  readonly indices: readonly number[];
  readonly normals?: readonly (readonly number[])[];
  readonly colors?: readonly (readonly number[])[];
};
type Vector = { x: number; y: number; z: number };
const axes = ['x', 'y', 'z'] as const, f = Math.fround;

/** Original Mesh/Edge distribution, with three equal edge intervals per triangle. */
export class CharacterSpineMeshEdgeEmitter {
  private readonly areas: number[] = [];
  private readonly total: number;
  private readonly rotation: number[];
  constructor(private readonly mesh: CharacterParticleShapeMesh, private readonly scale: Vector,
    angles: Vector, private readonly speed: number, private readonly pingPong: boolean) {
    if (!mesh.sourceId || !/^[a-f0-9]{64}$/.test(mesh.sourceRawSha256) || mesh.normals?.length || mesh.colors?.length
      || mesh.positions.length < 3 || mesh.indices.length % 3 || !mesh.indices.length
      || mesh.positions.some(p => p.length !== 3 || !p.every(Number.isFinite) || (!pingPong && p[2] !== 0))
      || mesh.indices.some(i => !Number.isSafeInteger(i) || i < 0 || i >= mesh.positions.length)
      || !(speed > 0) || !Number.isFinite(speed) || axes.some(axis => !(scale[axis] > 0) || !Number.isFinite(scale[axis]) || !Number.isFinite(angles[axis])))
      throw new Error('Unsupported original Mesh Edge source');
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const [a, b, c] = mesh.indices.slice(i, i + 3).map(index => mesh.positions[index]);
      const [abX, abY, abZ] = b.map((value, axis) => value - a[axis]);
      const [acX, acY, acZ] = c.map((value, axis) => value - a[axis]);
      const area = Math.hypot(abY * acZ - abZ * acY, abZ * acX - abX * acZ, abX * acY - abY * acX) * .5;
      if (!(area > 0)) throw new Error('Unsupported degenerate source Mesh triangle');
      this.areas.push(area);
    }
    this.total = this.areas.reduce((sum, area) => sum + area, 0);
    this.rotation = Array.from(characterEffectTrs([0, 0, 0], characterEffectEulerQuaternion([angles.x, angles.y, angles.z]), [1, 1, 1]));
  }
  sample(time: number): [Vector, Vector] {
    if (!Number.isFinite(time)) throw new Error('Invalid source Mesh Edge time');
    const cycles = Math.max(0, time) * this.speed;
    const phase = this.pingPong ? 1 - Math.abs(1 - cycles % 2)
      : cycles > 0 && cycles % 1 === 0 ? 1 : cycles % 1;
    let weighted = phase * this.total, triangle = 0;
    while (triangle < this.areas.length - 1 && weighted >= this.areas[triangle]) weighted -= this.areas[triangle++];
    const segment = Math.max(0, Math.min(3, weighted / this.areas[triangle] * 3));
    const edge = Math.min(2, Math.floor(segment)), blend = segment - edge;
    const a = this.mesh.positions[this.mesh.indices[triangle * 3 + edge]];
    const b = this.mesh.positions[this.mesh.indices[triangle * 3 + (edge + 1) % 3]];
    const point = axes.map((axis, i) => f((a[i] + (b[i] - a[i]) * blend) * this.scale[axis]));
    const m = this.rotation;
    return [{ x: f(m[0] * point[0] + m[4] * point[1] + m[8] * point[2]),
      y: f(m[1] * point[0] + m[5] * point[1] + m[9] * point[2]),
      z: f(m[2] * point[0] + m[6] * point[1] + m[10] * point[2]) },
    { x: m[8], y: m[9], z: m[10] }];
  }
}
