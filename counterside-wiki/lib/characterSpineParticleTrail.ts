import { nativeCharacterFxmGradientColor, type CharacterFxmFields, type CharacterFxmVec3, type CharacterFxmVec4 } from './characterSpineEffectFxm';
import { characterParticleMinMaxCurve, characterParticleTwoGradientColor } from './characterSpineParticleMath';
import { SwordTrainingParticleRandom } from './swordTrainingClientParticles';
import type { EffectGeometry } from './characterSpineEffectMesh';
import type { CharacterWorldParticle } from './characterSpineWorldParticles';
import { buildCharacterSpineTrailRibbon } from './characterSpineTrail';

type ParticleCurve = Parameters<typeof characterParticleMinMaxCurve>[0];
type Color = { r: number; g: number; b: number; a: number };
type TrailColor = { minMaxState: number; minColor?: Color; maxColor: Color; maxGradient: CharacterFxmFields & Parameters<typeof characterParticleTwoGradientColor>[0]["maxGradient"]; minGradient?: Parameters<typeof characterParticleTwoGradientColor>[0]["minGradient"] };
export type CharacterParticleTrailSource = {
  enabled: boolean; mode: number; ribbonCount?: number; ratio: number; lifetime: ParticleCurve; minVertexDistance: number;
  textureMode: number; textureScale: { x: number; y: number }; worldSpace: boolean; dieWithParticles: boolean;
  sizeAffectsWidth: boolean; sizeAffectsLifetime: boolean; inheritParticleColor: boolean;
  generateLightingData: boolean; splitSubEmitterRibbons: boolean; attachRibbonsToTransform: boolean;
  widthOverTrail: ParticleCurve; colorOverLifetime: TrailColor; colorOverTrail: TrailColor;
};
type Appearance = { size: { x: number }; color: { r: number; g: number; b: number; a: number } };
type Point = { time: number; position: CharacterFxmVec3 };
type Trail = { points: Point[]; head: Point; lifetime: number; width: number; widthScale?: number; color: CharacterFxmVec4 };
const components = ['r', 'g', 'b', 'a'] as const;
const distance = (a: CharacterFxmVec3, b: CharacterFxmVec3) => Math.hypot(...a.map((value, i) => value - b[i]));
const white = (value: TrailColor) => value.minMaxState === 0 && components.every(axis => value.maxColor[axis] === 1);

export function isSizeScaledTwoColorTrail(source?: CharacterParticleTrailSource): boolean {
  return source?.enabled === true && !source.worldSpace && source.dieWithParticles && source.sizeAffectsWidth
    && !source.sizeAffectsLifetime && !source.inheritParticleColor && source.minVertexDistance === 0
    && source.lifetime.minMaxState === 1 && source.widthOverTrail.minMaxState === 3
    && source.widthOverTrail.minScalar > 0 && source.widthOverTrail.minScalar <= source.widthOverTrail.scalar
    && source.colorOverLifetime.minMaxState === 2
    && components.every(axis => [source.colorOverLifetime.minColor?.[axis],source.colorOverLifetime.maxColor[axis]]
      .every(value => typeof value === 'number' && value >= 0 && value <= 1));
}

export function isPersistentLocalGradientTrail(source?: CharacterParticleTrailSource): boolean {
  if (!source?.enabled || source.mode !== 0 || source.worldSpace || source.dieWithParticles || !source.sizeAffectsWidth
    || source.inheritParticleColor || source.sizeAffectsLifetime || source.minVertexDistance !== 0
    || source.lifetime.minMaxState !== 3 || source.lifetime.minScalar !== source.lifetime.scalar || !(source.lifetime.scalar > 0)
    || source.widthOverTrail.minMaxState !== 2 || source.colorOverLifetime.minMaxState !== 1 || source.colorOverTrail.minMaxState !== 1) return false;
  const { maxCurve, minCurve, scalar } = source.widthOverTrail;
  return Number.isFinite(scalar) && scalar > 0 && [maxCurve, minCurve].every(curve => {
    const keys = curve?.m_Curve;
    return keys?.length && keys.every(key => key.value === keys[0].value && key.value > 0
      && Number.isFinite(key.value) && key.inSlope === 0 && key.outSlope === 0 && key.weightedMode === 0);
  });
}

export function isSingleParticleRibbon(source?: CharacterParticleTrailSource): boolean {
  return source?.enabled === true && source.mode === 1 && source.ribbonCount === 1 && source.ratio === 1
    && source.textureMode === 0 && source.textureScale.x === 1 && source.textureScale.y === 1
    && !source.worldSpace && source.dieWithParticles && !source.sizeAffectsWidth && !source.sizeAffectsLifetime
    && source.inheritParticleColor && source.generateLightingData && !source.splitSubEmitterRibbons && !source.attachRibbonsToTransform
    && source.lifetime.minMaxState === 0 && source.lifetime.scalar === 1
    && source.widthOverTrail.minMaxState === 1 && source.widthOverTrail.scalar === 1
    && source.colorOverLifetime.minMaxState === 1 && source.colorOverTrail.minMaxState === 1;
}

/** One World ribbon uses the live particles themselves as vertices. */
export function buildCharacterParticleRibbon(source: CharacterParticleTrailSource, particles: readonly CharacterWorldParticle[],
  appearance: (particle: CharacterWorldParticle) => Appearance, texture: string, scale: number,
  worldToCamera: readonly number[]): EffectGeometry | undefined {
  const ordered = particles.map((particle, index) => ({ particle, index }))
    .sort((a, b) => b.particle.agePercent - a.particle.agePercent || b.index - a.index);
  // The common trail mesh builds from the last supplied point toward the first.
  const points = ordered.map(({ particle }) => {
    const { x, y, z } = particle.position;
    return { time: 0, position: [x, y, z] as CharacterFxmVec3 };
  }).reverse();
  const geometry = buildCharacterSpineTrailRibbon({ points, texture, source: {
    lifetime: source.lifetime.scalar, minVertexDistance: source.minVertexDistance,
    widthCurve: source.widthOverTrail.maxCurve, colorGradient: source.colorOverTrail.maxGradient,
    textureScale: [source.textureScale.x, source.textureScale.y],
  } }, scale, worldToCamera);
  if (!geometry) return undefined;
  for (const [index, { particle }] of ordered.entries()) {
    const color = appearance(particle).color;
    const tint = nativeCharacterFxmGradientColor(source.colorOverLifetime.maxGradient, particle.agePercent / 100);
    const tinted = geometry.colors![index * 2].map((value, axis) =>
      value * tint[axis] * color[components[axis]] / 255);
    geometry.colors![index * 2] = tinted;
    geometry.colors![index * 2 + 1] = tinted;
  }
  return geometry;
}

/** Source Particle-mode trails. The owning kernel supplies its authored particle positions. */
export class CharacterSpineParticleTrail {
  private readonly trails = new Map<CharacterWorldParticle, Trail>();
  private readonly sizeScaledColorTrail: boolean;
  private readonly persistentGradient: boolean;
  constructor(private readonly source: CharacterParticleTrailSource, private readonly localCurves = false, private readonly worldCurves = false, private readonly worldRangeSource = false) {
    this.sizeScaledColorTrail = isSizeScaledTwoColorTrail(source);
    this.persistentGradient = isPersistentLocalGradientTrail(source);
    const sizeScaledConstantTrail = source.dieWithParticles && source.sizeAffectsWidth && source.inheritParticleColor
      && !source.worldSpace && source.lifetime.minMaxState === 0 && source.widthOverTrail.minMaxState === 0
      && white(source.colorOverLifetime);
    const supportedAppearance = worldCurves
      ? source.worldSpace && !source.dieWithParticles && !source.sizeAffectsWidth && source.sizeAffectsLifetime && source.inheritParticleColor
        && source.lifetime.minMaxState === 0 && source.widthOverTrail.minMaxState === 0
        && source.colorOverLifetime.minMaxState === 3 && !!source.colorOverLifetime.minGradient
      : localCurves
      ? source.dieWithParticles && !source.sizeAffectsWidth
        && source.lifetime.minMaxState === 3 && source.lifetime.minScalar > 0 && source.lifetime.minScalar <= source.lifetime.scalar
        && source.widthOverTrail.minMaxState === 1 && source.colorOverLifetime.minMaxState === 1
      : !source.dieWithParticles && source.sizeAffectsWidth && source.inheritParticleColor
        && (source.lifetime.minMaxState === 0 || (source.lifetime.minMaxState === 3
          && source.lifetime.minScalar > 0 && Number.isFinite(source.lifetime.minScalar)))
        && source.widthOverTrail.minMaxState === 0 && white(source.colorOverLifetime);
    if (!source.enabled || source.mode !== 0 || source.ratio !== 1 || source.textureMode !== 0 || (!worldCurves && source.worldSpace)
      || (!worldCurves && source.sizeAffectsLifetime) || source.generateLightingData || source.splitSubEmitterRibbons || source.attachRibbonsToTransform
      || (!supportedAppearance && !this.sizeScaledColorTrail && !sizeScaledConstantTrail && !this.persistentGradient)
      || (!this.persistentGradient && !white(source.colorOverTrail))
      || ![source.lifetime.scalar, source.widthOverTrail.scalar, source.textureScale.x, source.textureScale.y]
        .every(value => value > 0 && Number.isFinite(value))
      || !(source.minVertexDistance >= 0) || !Number.isFinite(source.minVertexDistance)
      || (!localCurves && !this.sizeScaledColorTrail && !sizeScaledConstantTrail && !this.persistentGradient && source.minVertexDistance === 0))
      throw new Error('Unsupported original particle trail module');
  }
  private trailColor(particleColor: Appearance['color'], normalizedAge: number, seed = 0): CharacterFxmVec4 {
    if (this.sizeScaledColorTrail) {
      const { minColor, maxColor } = this.source.colorOverLifetime;
      const blend = new SwordTrainingParticleRandom((seed + 0x591bc05c) >>> 0).nextFloat();
      const toByte = (value: number) => Math.round(Math.fround(value * 255));
      return components.map(axis => {
        const minimum = toByte(minColor![axis]), maximum = toByte(maxColor[axis]);
        return Math.round(Math.fround(minimum + Math.fround((maximum - minimum) * blend))) / 255;
      }) as CharacterFxmVec4;
    }
    if (this.worldCurves) {
      // Original Trail render 1811D2C9C..1811D2CE8 explicitly reuses this salted gradient query.
      const color = characterParticleTwoGradientColor(this.source.colorOverLifetime as Parameters<typeof characterParticleTwoGradientColor>[0], normalizedAge, seed, true);
      return components.map(axis => (Math.trunc(particleColor[axis]) * (color[axis] + 1) >> 8) / 255) as CharacterFxmVec4;
    }
    const gradient = this.localCurves || this.persistentGradient
      ? nativeCharacterFxmGradientColor(this.source.colorOverLifetime.maxGradient, normalizedAge) : [1, 1, 1, 1];
    return this.source.inheritParticleColor
      ? components.map((axis, index) => gradient[index] * (particleColor[axis] / 255)) as CharacterFxmVec4
      : gradient as CharacterFxmVec4;
  }
  private point(particle: CharacterWorldParticle, world?: ArrayLike<number>): CharacterFxmVec3 {
    const { x, y, z } = particle.position;
    if (!this.worldCurves) return [x, y, z];
    if (!world) throw new Error('Missing original World trail emitter transform');
    return [0, 1, 2].map(axis => Math.fround(world[axis] * x + world[4 + axis] * y + world[8 + axis] * z + world[12 + axis])) as CharacterFxmVec3;
  }
  birth(particle: CharacterWorldParticle, time: number, world?: ArrayLike<number>) {
    const position = this.point(particle, world);
    const point = { time, position };
    const { lifetime } = this.source;
    const multiplier = lifetime.minMaxState === 3
      ? characterParticleMinMaxCurve(lifetime, 0, new SwordTrainingParticleRandom((particle.randomSeed + (this.worldRangeSource ? 0x34bbab1b : 0)) >>> 0).nextFloat()) : lifetime.scalar;
    // The original trail draw prepares the width blend at 1811D2B18.
    const widthScale = this.sizeScaledColorTrail || this.persistentGradient ? characterParticleMinMaxCurve(this.source.widthOverTrail, 0,
      new SwordTrainingParticleRandom((particle.randomSeed - 0x123cba5) >>> 0).nextFloat()) : undefined;
    const lifeScale = this.sizeScaledColorTrail ? characterParticleMinMaxCurve(lifetime, 0) : multiplier;
    this.trails.set(particle, { points: [point], head: point, lifetime: particle.startLifetime * lifeScale * (this.worldCurves ? particle.startSize3D.x : 1),
      width: this.worldCurves ? 1 : this.localCurves ? this.source.widthOverTrail.scalar : particle.startSize3D.x * (widthScale ?? 1),
      widthScale,
      color: this.trailColor(particle.startColor, 0, particle.randomSeed) });
  }
  sample(particle: CharacterWorldParticle, time: number, appearance: Appearance, world?: ArrayLike<number>, unitScale?: number) {
    const trail = this.trails.get(particle);
    if (!trail) return;
    if (this.source.dieWithParticles && particle.agePercent > 100) {
      this.trails.delete(particle);
      return;
    }
    const head = { time, position: this.point(particle, world) };
    const distanceFromTail = distance(trail.points.at(-1)!.position, head.position);
    if (this.worldRangeSource && !(unitScale !== undefined && unitScale > 0))
      throw new Error('World range trail requires original viewer unit conversion');
    const minVertexDistance = this.source.minVertexDistance * (this.worldRangeSource ? unitScale!
      : this.worldCurves ? unitScale ?? Math.hypot(world![0], world![1], world![2]) : 1);
    if (distanceFromTail > 0 && (this.worldCurves || this.worldRangeSource ? distanceFromTail > minVertexDistance : distanceFromTail >= minVertexDistance)) trail.points.push(head);
    trail.head = head;
    if (this.worldCurves) trail.lifetime = particle.startLifetime * this.source.lifetime.scalar * appearance.size.x;
    else if (!this.localCurves) trail.width = appearance.size.x * (trail.widthScale ?? 1);
    if (this.sizeScaledColorTrail) trail.lifetime = particle.startLifetime * characterParticleMinMaxCurve(this.source.lifetime, particle.agePercent / 100);
    else if (!this.persistentGradient || particle.agePercent <= 100)
      trail.color = this.trailColor(appearance.color, particle.agePercent / 100, particle.randomSeed);
  }
  expire(time: number) {
    for (const [particle, trail] of this.trails) {
      while (trail.points.length && time - trail.points[0].time >= trail.lifetime) trail.points.shift();
      if (!trail.points.length) this.trails.delete(particle);
    }
  }
  clear() { this.trails.clear(); }
  get alive() { return this.trails.size > 0; }
  geometry(texture: string, scale: number): EffectGeometry | undefined {
    const combined: EffectGeometry = { name: 'ParticleSystemTrail', texture, positions: [], uv: [], colors: [], indices: [] };
    const source = { lifetime: 1, minVertexDistance: this.source.minVertexDistance,
      widthCurve: this.localCurves ? this.source.widthOverTrail.maxCurve : { m_Curve: [{ time: 0, value: this.sizeScaledColorTrail || this.persistentGradient ? 1 : this.source.widthOverTrail.scalar, inSlope: 0, outSlope: 0, weightedMode: 0 }], m_PreInfinity: 2, m_PostInfinity: 2 },
      colorGradient: this.persistentGradient ? this.source.colorOverTrail.maxGradient
        : { key0: { r: 1, g: 1, b: 1, a: 1 }, key1: { r: 1, g: 1, b: 1, a: 1 }, ctime0: 0, ctime1: 65535, atime0: 0, atime1: 65535, m_Mode: 0, m_NumColorKeys: 2, m_NumAlphaKeys: 2 },
      textureScale: [this.source.textureScale.x, this.source.textureScale.y] as const };
    for (const trail of this.trails.values()) {
      const points = trail.head === trail.points.at(-1) ? trail.points : [...trail.points, trail.head];
      const mesh = buildCharacterSpineTrailRibbon({ points, source, texture }, trail.width * scale);
      if (!mesh) continue;
      const first = combined.positions.length;
      combined.positions.push(...mesh.positions); combined.uv.push(...mesh.uv);
      combined.colors!.push(...(this.persistentGradient ? mesh.colors!.map(color => color.map((value, index) => value * trail.color[index]))
        : mesh.positions.map(() => Array.from(trail.color))));
      combined.indices.push(...mesh.indices.map(index => index + first));
    }
    return combined.indices.length ? combined : undefined;
  }
}
