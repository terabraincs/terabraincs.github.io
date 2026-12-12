import { nativeCharacterFxmCurve, nativeCharacterFxmGradientColor, type CharacterFxmFrame,
  type CharacterFxmRenderer, type CharacterFxmVec3 } from './characterSpineEffectFxm';
import type { EffectGeometry } from './characterSpineEffectMesh';
import type { CharacterEffectSpriteScene } from './characterSpineEffectPose';

type TrailSource = NonNullable<CharacterFxmRenderer['trail']>;
type TrailScene = Pick<CharacterEffectSpriteScene, 'nodes' | 'materials'>;
type TrailPoint = { readonly time: number; readonly position: CharacterFxmVec3 };
type Trail = { readonly path: string; readonly id: string; readonly source: TrailSource;
  readonly texture: string; readonly points: TrailPoint[] };

function distance(a: CharacterFxmVec3, b: CharacterFxmVec3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function cameraRibbonOffset(previous: CharacterFxmVec3, center: CharacterFxmVec3, next: CharacterFxmVec3,
  view: readonly number[], radius: number): readonly [number, number, number] {
  const clip = (point: CharacterFxmVec3, axis: number) => point[0] * view[axis] + point[1] * view[axis + 4]
    + point[2] * view[axis + 8];
  const cameraX = clip(center, 0) + view[12], cameraY = clip(center, 1) + view[13];
  const cameraDepth = -(clip(center, 2) + view[14]);
  const side = (from: CharacterFxmVec3, to: CharacterFxmVec3) => {
    const dx = clip(to, 0) - clip(from, 0), dy = clip(to, 1) - clip(from, 1);
    const depth = clip(from, 2) - clip(to, 2);
    const x = cameraY * depth - cameraDepth * dy, y = cameraDepth * dx - cameraX * depth;
    const length = Math.hypot(x, y);
    return length ? [x / length, y / length] : [0, 0];
  };
  const incoming = side(previous, center), outgoing = side(center, next);
  const x = incoming[0] + outgoing[0], y = incoming[1] + outgoing[1], norm = Math.hypot(x, y);
  if (!norm) return [0, 0, 0];
  const hasTwoSegments = incoming.some(Boolean) && outgoing.some(Boolean);
  const miter = radius * (hasTwoSegments ? Math.min(3, 2 / norm) : 1) / norm;
  return [0, 4, 8].map(axis => miter * (view[axis] * x + view[axis + 1] * y)) as [number, number, number];
}

export function buildCharacterSpineTrailRibbon({ points, source, texture }: Pick<Trail, 'points' | 'source' | 'texture'>,
  width: number, worldToCamera?: readonly number[]): EffectGeometry | undefined {
  if (points.length < 2 || width <= 0) return undefined;
  // The head uses the first color and width keys. UVs stretch over the
  // curve from the current emitter position to the oldest retained point.
  const centers = points.map(point => point.position).reverse();
  const distances = [0];
  for (let i = 1; i < centers.length; i++) distances.push(distances[i - 1] + distance(centers[i - 1], centers[i]));
  const length = distances[distances.length - 1];
  if (!length) return undefined;
  const positions: number[][] = [], uv: number[][] = [], colors: number[][] = [], indices: number[] = [];
  const [scaleU, scaleV] = source.textureScale;
  for (const [i, center] of centers.entries()) {
    const prev = centers[Math.max(i - 1, 0)], next = centers[Math.min(i + 1, centers.length - 1)];
    const dx = next[0] - prev[0], dy = next[1] - prev[1];
    const tangentLength = Math.hypot(dx, dy);
    const t = distances[i] / length;
    const halfWidth = width * nativeCharacterFxmCurve(source, 'widthCurve', t) * .5;
    const [x, y, z] = worldToCamera ? cameraRibbonOffset(prev, center, next, worldToCamera, halfWidth)
      : tangentLength ? [dy * halfWidth / tangentLength, -dx * halfWidth / tangentLength, 0] : [0, 0, 0];
    positions.push([center[0] + x, center[1] + y, center[2] + z], [center[0] - x, center[1] - y, center[2] - z]);
    uv.push([t * scaleU, scaleV], [t * scaleU, 0]);
    const color = nativeCharacterFxmGradientColor(source.colorGradient, t);
    colors.push(color, color);
    if (i > 0) {
      const vertex = (i - 1) * 2;
      if (worldToCamera) indices.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
      else indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
    }
  }
  return { name: 'TrailRenderer', texture, positions, uv, indices, colors };
}

/** Emit on the current Spine pose and retire vertices in effect time. */
export class CharacterSpineTrail {
  private readonly trails: Trail[] = [];
  private readonly draws = new Map<string, EffectGeometry>();
  private time = 0;
  private lastTime = -1;
  private emissionStopped = false;

  static fromScene(scene: TrailScene) {
    return scene.nodes.some(node => node.renderers?.some(renderer => renderer.trail))
      ? new CharacterSpineTrail(scene) : undefined;
  }

  private constructor(scene: TrailScene) {
    for (const node of scene.nodes) for (const renderer of node.renderers ?? []) {
      const source = renderer.trail;
      if (!source) continue;
      const material = typeof renderer.materialId === 'string' ? scene.materials[renderer.materialId] : undefined;
      const texture = material?.textureBindings?._MainTex?.texture;
      if (!texture || !(source.lifetime > 0) || !(source.minVertexDistance > 0))
        throw new Error(`Invalid original trail asset: ${renderer.id}`);
      this.trails.push({ path: node.path, id: renderer.id, source, texture, points: [] });
    }
  }

  stopEmitting() {
    this.emissionStopped = true;
  }

  advance(delta: number) {
    this.time += delta;
  }

  frame(pose: CharacterFxmFrame, matrix: (path: string) => Float32Array, hidden: ReadonlySet<string>) {
    const time = this.time;
    if (time === this.lastTime) return this.draws;
    this.lastTime = time;
    this.draws.clear();
    for (const trail of this.trails) {
      const { points, path, id, source } = trail;
      const node = pose.nodes[path];
      if (!node.activeInHierarchy || hidden.has(path)) { points.length = 0; continue; }
      const renderer = node.renderers!.find(renderer => renderer.id === id)!;
      while (points.length && time - points[0].time >= source.lifetime) points.shift();
      if (renderer.trailEmitting && !this.emissionStopped) {
        const world = matrix(path);
        const position: CharacterFxmVec3 = [world[12], world[13], world[14]];
        const previous = points.at(-1);
        if (!previous || distance(position, previous.position) >= source.minVertexDistance)
          points.push({ time, position });
      }
      if (!renderer.enabled) continue;
      const geometry = buildCharacterSpineTrailRibbon(trail, renderer.trailWidth ?? 0);
      if (geometry) this.draws.set(id, geometry);
    }
    return this.draws;
  }
}
