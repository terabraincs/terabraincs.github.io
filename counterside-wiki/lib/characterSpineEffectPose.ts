import type { CharacterFxmFrame, CharacterFxmNode, CharacterFxmRenderer, CharacterFxmSource } from "./characterSpineEffectFxm";
import { multiplyCharacterEffectMatrices, type CharacterEffectFrame, type CharacterEffectMeshAssets,
  type CharacterEffectSpriteMask, type EffectGeometry } from "./characterSpineEffectMesh";
import { characterSlicedSpriteGeometry, characterSlicedSpriteLocalBounds, characterTiledSpriteGeometry, type CharacterSlicedSpriteSource } from './characterSpineSlicedSprite';
import { characterEffectEulerQuaternion } from './characterSpineEffectRotation';
import { characterEffectTextGeometry, characterEffectTextWorldMatrix } from './characterSpineEffectText';
import type { CharacterSpineTrail } from './characterSpineTrail';

export type CharacterEffectRigBone = { readonly x: number; readonly y: number; readonly rotationZ: number };
export type CharacterEffectRigBoneGetter = (rig: string, bone: string) => CharacterEffectRigBone | null | undefined;
export type CharacterEffectCasterAnchor = {
  readonly position: readonly [number, number, number];
  readonly scriptOffset: readonly [number, number, number];
};

export type CharacterEffectSpriteScene = CharacterFxmSource & CharacterEffectMeshAssets & {
  readonly otherComponents?: readonly { nodePath: string; type: string; fields: Readonly<Record<string, unknown>> }[];
  readonly nativeSpriteBounds?: Readonly<Record<string, { readonly center: readonly number[]; readonly size: readonly number[]; readonly sourcePointer: string }>>;
  readonly spriteCenters?: Readonly<Record<string, { readonly center: readonly number[]; readonly sourcePointer: string }>>;
  readonly slicedSpriteSources?: Readonly<Record<string, CharacterSlicedSpriteSource>>;
};

/** Unity Transform TRS, column-major, including the original third dimension. */
export function characterEffectTrs(position: readonly number[], rotation: readonly number[], scale: readonly number[]) {
  const [x, y, z, w] = rotation;
  const x2 = x * 2, y2 = y * 2, z2 = z * 2;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return new Float32Array([
    (1 - yy - zz) * scale[0], (xy + wz) * scale[0], (xz - wy) * scale[0], 0,
    (xy - wz) * scale[1], (1 - xx - zz) * scale[1], (yz + wx) * scale[1], 0,
    (xz + wy) * scale[2], (yz - wx) * scale[2], (1 - xx - yy) * scale[2], 0,
    position[0], position[1], position[2], 1,
  ]);
}

/** Shared source hierarchy composition for Sprite and World ParticleSystem jobs. */
export function characterEffectWorldMatrix(
  frame: { readonly nodes: Readonly<Record<string, CharacterFxmNode>> },
  rootParents: Readonly<Record<string, ArrayLike<number>>> = {},
  caster?: CharacterEffectCasterAnchor,
) {
  const matrices = new Map<string, Float32Array>();
  const visiting = new Set<string>();
  function matrix(path: string): Float32Array {
    const existing = matrices.get(path);
    if (existing) return existing;
    if (visiting.has(path)) throw new Error(`Cyclic source effect hierarchy: ${path}`);
    const node = frame.nodes[path];
    if (!node) throw new Error(`Missing source effect transform: ${path}`);
    visiting.add(path);
    let world: Float32Array;
    if (node.transformConstraint) {
      const { targetPath, scaleRatio, preserveLocalScale } = node.transformConstraint;
      // Paired position and rotation constraints keep the destination's scale.
      // The source and destination hierarchies have a fixed relative scale.
      world = new Float32Array(matrix(targetPath));
      for (let axis = 0; axis < 3; axis++) {
        const scale = scaleRatio[axis] * (preserveLocalScale ? node.localScale[axis] : 1);
        for (let row = 0; row < 3; row++) world[axis * 4 + row] *= scale;
      }
    } else {
      const scale = node.scaleSourcePath ? frame.nodes[node.scaleSourcePath].localScale : node.localScale;
      const local = characterEffectTrs(node.localPosition, node.localRotation, scale);
      const parent = node.parentPath ? matrix(node.parentPath) : rootParents[path];
      world = parent ? multiplyCharacterEffectMatrices(parent, local) : local;
      if (node.positionSourcePath) {
        const source = matrix(node.positionSourcePath);
        // Unity PositionConstraint leaves the destination's rotation and scale intact.
        world[12] = source[12]; world[13] = source[13]; world[14] = source[14];
      }
      if (node.casterAnchor && caster) {
        // The source writes the caster's world position, then adds the offset
        // in the follower's parent's local coordinates.
        const offset = node.casterAnchor.followsScriptOffset ? caster.scriptOffset : node.casterAnchor.localOffset;
        const [x, y, z] = offset;
        for (let axis = 0; axis < 3; axis++)
          world[12 + axis] = caster.position[axis] + (parent ? parent[axis] * x + parent[4 + axis] * y
            + parent[8 + axis] * z : offset[axis]);
      }
    }
    matrices.set(path, world);
    visiting.delete(path);
    return world;
  }
  return matrix;
}

const worldIdentity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function lineSegmentGeometry(line: NonNullable<CharacterFxmRenderer['lineSegment']>,
  matrix: ReturnType<typeof characterEffectWorldMatrix>, texture: string): EffectGeometry | undefined {
  const [head, tail] = line.points.map(path => matrix(path).subarray(12, 15));
  const dx = tail[0] - head[0], dy = tail[1] - head[1];
  const length = Math.hypot(dx, dy);
  if (!length || !line.width) return undefined;
  const x = dy * line.width / (2 * length), y = -dx * line.width / (2 * length);
  const [u, v] = line.textureScale;
  const colors = line.colors?.flatMap(color => [Array.from(color), Array.from(color)]);
  return { name: 'LineRenderer segment', texture,
    positions: [[head[0] + x, head[1] + y, head[2]], [head[0] - x, head[1] - y, head[2]],
      [tail[0] + x, tail[1] + y, tail[2]], [tail[0] - x, tail[1] - y, tail[2]]],
    uv: [[0, v], [0, 0], [u, v], [u, 0]], indices: [0, 1, 2, 1, 3, 2], ...(colors ? { colors } : {}) };
}

function lineArcGeometry(arc: NonNullable<CharacterFxmRenderer['lineArc']>,
  matrix: ReturnType<typeof characterEffectWorldMatrix>, world: Float32Array, texture: string): EffectGeometry {
  const { segments, width } = arc;
  const [end, control, start] = arc.points.map(path => Array.from(matrix(path).subarray(12, 15)));
  const lerp = (a: number, b: number, t: number) => Math.fround(a + Math.fround(Math.fround(b - a) * t));
  // The original component samples a quadratic from EndPoint to StartPoint.
  const centers = Array.from({ length: segments + 1 }, (_, index) => {
    const t = index / segments;
    return end.map((value, axis) => lerp(lerp(value, control[axis], t), lerp(control[axis], start[axis], t), t));
  });
  const positions: number[][] = [], uv: number[][] = [], indices: number[] = [];
  const [nx, ny, nz] = world.subarray(8, 11);
  for (let i = 0; i <= segments; i++) {
    const before = centers[Math.max(i - 1, 0)], after = centers[Math.min(i + 1, segments)];
    const [x, y, z] = after.map((value, axis) => value - before[axis]);
    const offset = [y * nz - z * ny, z * nx - x * nz, x * ny - y * nx];
    const length = Math.hypot(...offset);
    const halfWidth = length > 0 ? width / (2 * length) : 0;
    positions.push(...[halfWidth, -halfWidth].map(side => centers[i].map((value, axis) => value + side * offset[axis])));
    uv.push([i / segments, 1], [i / segments, 0]);
    if (i < segments) {
      const vertex = i * 2;
      indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
    }
  }
  return { name: 'LineRenderer arc', positions, uv, indices, texture };
}

/** Resolve the same original rig-bone hierarchy for sprites and particle emitters. */
export function characterEffectRigBoneFrame(nodes: CharacterEffectSpriteScene['nodes'], frame: CharacterFxmFrame,
  rigBone?: CharacterEffectRigBoneGetter): { frame: CharacterFxmFrame; hidden: ReadonlySet<string> } {
  const hidden = new Set<string>();
  let rigNodes: Record<string, CharacterFxmFrame["nodes"][string]> | undefined;
  for (const { path, rigBone: binding } of nodes) {
    if (!binding) continue;
    const bone = rigBone?.(binding.rig, binding.bone);
    if (!bone) {
      hidden.add(path);
      continue;
    }
    const pose = frame.nodes[path];
    rigNodes ??= { ...frame.nodes };
    // A sibling under a scaled parent converts the rig's coordinates to that parent.
    const positionScale = binding.positionScale ?? 1;
    rigNodes[path] = { ...pose, localPosition: [bone.x * positionScale, bone.y * positionScale, pose.localPosition[2]],
      localRotation: binding.followRotation ? characterEffectEulerQuaternion([0, 0, bone.rotationZ]) : pose.localRotation };
  }
  if (rigNodes) frame = { ...frame, nodes: rigNodes };
  if (hidden.size) for (const node of nodes) {
    for (let path: string | null = node.path; path; path = frame.nodes[path].parentPath) {
      if (hidden.has(path)) { hidden.add(node.path); break; }
    }
  }
  return { frame, hidden };
}

/** Build draw commands from current source component state, never baked frames. */
export function characterEffectSpriteFrame(
  source: CharacterEffectSpriteScene,
  frame: CharacterFxmFrame,
  time: number,
  rootParents: Readonly<Record<string, ArrayLike<number>>> = {},
  rigBone?: CharacterEffectRigBoneGetter,
  caster?: CharacterEffectCasterAnchor,
  trailSampler?: CharacterSpineTrail,
  onlyTrails = false,
  actorMasks: readonly { range: NonNullable<CharacterFxmNode["spriteMask"]>["range"]; shape: CharacterEffectSpriteMask }[] = [],
): CharacterEffectFrame {
  const resolved = characterEffectRigBoneFrame(source.nodes, frame, rigBone);
  frame = resolved.frame;
  const hidden = resolved.hidden;
  const matrix = characterEffectWorldMatrix(frame, rootParents, caster);
  // Sample the same resolved hierarchy as sprites, including the current effect-rig bone pose.
  const trails = trailSampler?.frame(frame, matrix, hidden);
  const draws: CharacterEffectFrame["draws"] = [];
  if (onlyTrails && !trails?.size) return { time, draws };
  const groups = new Map(source.otherComponents?.filter(component => component.type === "SortingGroup" && component.fields.m_Enabled === 1)
    .map(component => [component.nodePath, component]) ?? []);
  const masks = source.nodes.flatMap(node => {
    const pose = frame.nodes[node.path], mask = pose?.spriteMask;
    if (!mask?.enabled || !pose.activeInHierarchy) return [];
    let scope: string | null = node.path;
    while (scope && !groups.has(scope)) scope = frame.nodes[scope].parentPath;
    return [{ scope, range: mask.range, shape: { geometry: mask.geometry, alphaCutoff: mask.alphaCutoff, objectToWorld: Array.from(matrix(node.path)) } }];
  });
  for (const { range, shape } of actorMasks) masks.push({ scope: null, range, shape });
  let rendererOrder = 0;
  for (const node of source.nodes) {
    const pose = frame.nodes[node.path];
    if (!pose) throw new Error(`Missing evaluated source node: ${node.path}`);
    if (hidden.has(node.path)) continue;
    const world = matrix(node.path);
    for (const renderer of pose.renderers ?? []) {
      const order = rendererOrder++;
      if (onlyTrails && !trails?.has(renderer.id)) continue;
      if (renderer.worldText) {
        if (!pose.activeInHierarchy || !renderer.enabled || onlyTrails) continue;
        const textWorld = characterEffectTextWorldMatrix(world);
        for (const { material, geometry } of characterEffectTextGeometry(renderer.worldText, renderer.worldTextValue ?? '')) {
          if (!source.materials[material]) throw new Error('Missing original world TMP material');
          draws.push({ path: node.path, geometry: renderer.id, material, objectToWorld: textWorld, color: Array.from(renderer.color), flip: [1, 1],
            sortingLayerId: Number(renderer.sortingLayerId), sortingOrder: Number(renderer.sortingOrder), boundsCenter: textWorld.slice(12, 15),
            sourceRendererOrder: order, textGeometry: geometry, sourceText: renderer.worldTextValue });
        }
        continue;
      }
      const hasLine = Boolean(renderer.lineArc || renderer.lineSegment || renderer.trail);
      if (!pose.activeInHierarchy || !renderer.enabled || (!renderer.spriteId && !hasLine)) continue;
      const tiled = renderer.drawMode === 2;
      if (tiled ? renderer.tileMode !== 0 : renderer.drawMode !== undefined && renderer.drawMode !== 0 && renderer.drawMode !== 1)
        throw new Error(`Unsupported source SpriteRenderer draw or tile mode: ${node.path}`);
      const material = renderer.materialId;
      if (typeof material !== "string" || !source.materials[material]) throw new Error(`Missing source material: ${renderer.id}`);
      const geometryId = renderer.spriteId ?? renderer.id;
      const texture = source.materials[material].textureBindings?._MainTex?.texture;
      if (hasLine && !texture) throw new Error(`Missing source line texture: ${renderer.id}`);
      if (!hasLine && !source.geometries[geometryId]) throw new Error(`Missing source sprite: ${renderer.spriteId}`);
      const lineGeometry = renderer.trail ? trails?.get(renderer.id)
        : texture && (renderer.lineArc ? lineArcGeometry(renderer.lineArc, matrix, world, texture)
        : renderer.lineSegment ? lineSegmentGeometry(renderer.lineSegment, matrix, texture) : undefined);
      if (hasLine && !lineGeometry) continue;
      if (typeof renderer.sortingLayerId !== "number" || typeof renderer.sortingOrder !== "number") throw new Error(`Missing source sorting metadata: ${renderer.id}`);
      const originalFlip = Array.isArray(renderer.flip) ? renderer.flip : [1, 1];
      const flip = [renderer.flipX === undefined ? originalFlip[0] : renderer.flipX ? -1 : 1,
        renderer.flipY === undefined ? originalFlip[1] : renderer.flipY ? -1 : 1];
      const pivotSort = renderer.spriteSortPoint === 1;
      let spriteGeometry, slicedBounds;
      if (renderer.drawMode === 1 || tiled) {
        const sprite = source.slicedSpriteSources?.[geometryId];
        if (!sprite || !Array.isArray(renderer.size) || (renderer.spriteSortPoint !== 0 && !pivotSort))
          throw new Error(`Missing original sliced or tiled sprite geometry: ${renderer.id}`);
        const buildGeometry = tiled ? characterTiledSpriteGeometry : characterSlicedSpriteGeometry;
        spriteGeometry = { ...source.geometries[geometryId], ...buildGeometry(sprite, renderer.size) };
        if (!pivotSort) slicedBounds = characterSlicedSpriteLocalBounds(sprite, renderer.size, flip);
      }
      // A tilted sprite needs its authored center for depth sorting.
      const bounds = source.nativeSpriteBounds?.[geometryId] ?? source.spriteCenters?.[geometryId];
      if (!lineGeometry && !pivotSort && !renderer.meshBoundsCenter && !slicedBounds && !bounds && (Math.abs(world[2]) > 1e-5 || Math.abs(world[6]) > 1e-5)) throw new Error(`Sprite plane needs original bounds for depth sorting: ${node.path}`);
      if (!slicedBounds && bounds && (bounds.sourcePointer !== renderer.spriteId || bounds.center.length !== 3
        || bounds.center.some(value => !Number.isFinite(value)) || renderer.spriteSortPoint !== undefined && renderer.spriteSortPoint !== 0 && !pivotSort))
        throw new Error('Original Sprite bounds identity and center sorting are required');
      // Native Simple branch 50C76F -> 4D6810 flips the local bounds endpoints;
      // the resulting center is the immutable Sprite.bounds center with XY flip.
      const localCenter = (renderer.meshBoundsCenter as readonly number[] | undefined) ?? slicedBounds?.center
        ?? (pivotSort ? undefined : bounds?.center.map((value, axis) => Math.fround(value * (flip[axis] ?? 1))));
      const boundsCenter = lineGeometry ? [0, 1, 2].map(axis => {
        const coordinates = lineGeometry.positions.map(point => point[axis]);
        return (Math.min(...coordinates) + Math.max(...coordinates)) / 2;
      }) : localCenter ? [0, 1, 2].map(axis => Math.fround(world[axis] * localCenter[0]
        + world[4 + axis] * localCenter[1] + world[8 + axis] * localCenter[2] + world[12 + axis]))
        : [world[12], world[13], world[14]];
      const sortingGroups: NonNullable<CharacterEffectFrame["draws"][number]["sortingGroups"]> = [];
      for (let parent: string | null = node.path; parent; parent = frame.nodes[parent].parentPath) {
        const group = groups.get(parent);
        if (!group || !frame.nodes[parent].activeInHierarchy) continue;
        if (group.fields.m_SortAtRoot) throw new Error("SortAtRoot requires a separate native sorting contract");
        sortingGroups.unshift({ path: parent, sortingLayerId: Number(group.fields.m_SortingLayerID), sortingOrder: Number(group.fields.m_SortingOrder),
          depth: matrix(parent)[14], sourceOrder: source.nodes.findIndex(node => node.path === parent) });
      }
      const interaction = renderer.maskInteraction;
      const shapes = interaction ? masks.flatMap(mask => {
        const scopeIndex = mask.scope === null ? -1 : sortingGroups.findIndex(group => group.path === mask.scope);
        if (mask.scope !== null && scopeIndex === -1) return [];
        const sort = sortingGroups[scopeIndex + 1] ?? renderer;
        if (mask.range && (sort.sortingLayerId !== mask.range.layerId || Number(sort.sortingOrder) < mask.range.backOrder
          || Number(sort.sortingOrder) >= mask.range.frontOrder)) return [];
        return [mask.shape];
      }) : undefined;
      if (interaction === 1 && !shapes?.length) continue;
      draws.push({
        path: node.path, geometry: geometryId, material,
        ...(renderer.beforeRig ? { beforeRig: true } : {}),
        objectToWorld: lineGeometry ? worldIdentity : Array.from(world), color: [...renderer.color], flip: [...flip],
        sortingLayerId: renderer.sortingLayerId, sortingOrder: renderer.sortingOrder,
        boundsCenter, sourceRendererOrder: order, ...(spriteGeometry ? { spriteGeometry } : {}),
        ...(lineGeometry ? { lineGeometry } : {}),
        ...(interaction && shapes?.length ? { spriteMask: { interaction, shapes } } : {}),
        ...(renderer.materialProperties ? { materialProperties: renderer.materialProperties } : {}),
        ...(renderer.materialTextures ? { materialTextures: renderer.materialTextures } : {}),
        sortingGroups,
      });
    }
  }
  return { time, draws };
}
