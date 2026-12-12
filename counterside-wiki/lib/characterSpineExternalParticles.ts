import type { CharacterFxmFrame, CharacterFxmVec4 } from './characterSpineEffectFxm';
import type { CharacterEffectFrame } from './characterSpineEffectMesh';
import { characterEffectTrs, characterEffectWorldMatrix } from './characterSpineEffectPose';
import type { CharacterSpineEffectRandom } from './characterSpineEffectRandom';
import { characterEffectEulerQuaternion } from './characterSpineEffectRotation';
import type { CharacterSpineEffectSceneCatalog } from './characterSpineEffectScene';
import type { NativeEffectBone, NativeEffectRootTransform } from './characterSpineEffectSpawn';
import { characterParticleCurve, emitCharacterParticlesOverDistance, type CharacterParticleDistanceState } from './characterSpineParticleMath';
import type { CharacterParticleControllerSource } from './characterSpineParticleController';
import { appendCharacterSpineParticleDraws } from './characterSpineWorldParticleFrame';
import { CharacterSpineParticleSimulation } from './characterSpineWorldParticlePlayback';
import type { CharacterSpineEventEffectCatalog } from './characterSpineEventEffects';

type Point = readonly [number, number, number];
type BoneGetter = (name: string) => NativeEffectBone | null;
type Placement = { position: Point; spriteScale: number; rootTransform?: NativeEffectRootTransform };
type ParticlePath = {
  readonly origin: Point;
  readonly points: readonly Point[];
  readonly curve: Parameters<typeof characterParticleCurve>[0];
  readonly travelDuration: number;
  readonly duration: number;
};
type PathCue = ParticlePath & {
  readonly playerId?: string;
  readonly rateOverDistance: number;
  readonly targets: readonly string[];
};
type DistanceCue = ParticlePath & {
  readonly controller: CharacterParticleControllerSource | null;
  readonly playOnAwake?: true;
};
type BurstCue = {
  readonly origin: Point;
  readonly duration: number;
  readonly targets: readonly string[];
  readonly reseed?: false;
  readonly seedAfterStop?: number;
  readonly worldEmission?: { readonly sourcePointer: string; readonly localRotation: Readonly<CharacterFxmVec4> };
  readonly path?: ParticlePath & {
    readonly walkerPointer: string;
    readonly startTime: number;
    readonly rateOverDistance: number;
    readonly detachAtStart: boolean;
  };
  readonly bursts: readonly {
    readonly startTime: number;
    readonly interval: number;
    readonly cycles: number;
    readonly minimum: number;
    readonly maximum: number;
    readonly probability: number;
  }[];
};
type LocalBurstCue = BurstCue & { readonly shapeRotation: Readonly<CharacterFxmVec4> };
type ParticleEnvironment = NonNullable<CharacterSpineEffectSceneCatalog['nativeParticleEnvironment']>;
type PathPlayback = CharacterParticleDistanceState & { readonly source: PathCue; time: number };
type BurstPlayback = CharacterParticleDistanceState & {
  readonly source: BurstCue | LocalBurstCue;
  readonly detachedParent?: ArrayLike<number>;
  time: number;
  readonly cycles: number[];
};
const f = Math.fround;
const identity: Point = [1, 1, 1];

export type CharacterSpineExternalParticleSource = {
  readonly rootPath: string;
  readonly cues: Readonly<Record<string, PathCue>>;
  readonly controlledCues?: Readonly<Record<string, {readonly sourcePointer:string;readonly targets:readonly string[];
    readonly controller:CharacterParticleControllerSource & {readonly Targets:readonly unknown[]};readonly omittedTargetIndices?:readonly number[]}>>;
  readonly activeCues?: Readonly<Record<string,readonly {readonly sourcePointer:string;readonly path:string;readonly active:boolean}[]>>;
  readonly interruptCues?: Readonly<Record<string, string>>;
  readonly bodyPositionBone?: { readonly sourcePointer: string; readonly bone: string };
  readonly burstCues?: Readonly<Record<string, BurstCue | readonly BurstCue[]>>;
  readonly localBurstCues?: Readonly<Record<string, readonly LocalBurstCue[]>>;
  readonly parentScale?: Point;
  readonly distanceEmitter?: {
    readonly parentScale: Point;
    readonly targets: readonly string[];
    readonly cues: Readonly<Record<string, DistanceCue>>;
  };
};

function transformPoint(x: number, y: number, z: number, parent: ArrayLike<number>): Point {
  return [
    f(parent[0] * x + parent[4] * y + parent[8] * z + parent[12]),
    f(parent[1] * x + parent[5] * y + parent[9] * z + parent[13]),
    f(parent[2] * x + parent[6] * y + parent[10] * z + parent[14]),
  ];
}

function pathPoint(cue: ParticlePath, time: number, parent: ArrayLike<number>): Point {
  const progress = Math.max(0, Math.min(1, characterParticleCurve(cue.curve, time / cue.travelDuration)));
  const segments = (cue.points.length - 1) / 3;
  const segment = Math.min(Math.floor(progress * segments), segments - 1);
  const t = progress * segments - segment;
  const u = 1 - t;
  const [a, b, c, d] = cue.points.slice(segment * 3, segment * 3 + 4);
  const coordinate = (axis: 0 | 1 | 2) => cue.origin[axis] + u ** 3 * a[axis]
    + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t ** 3 * d[axis];
  return transformPoint(coordinate(0), coordinate(1), coordinate(2), parent);
}

function placementMatrix(placement: Placement, scale: Point) {
  const root = placement.rootTransform;
  if (root) {
    return characterEffectTrs(root.localPosition, characterEffectEulerQuaternion(root.localEulerAngles),
      scale.map((value, axis) => value * root.localScale[axis]));
  }
  return characterEffectTrs(placement.position, [0, 0, 0, 1], scale.map(value => value * placement.spriteScale));
}

/** The authored Spine cues emit into the skin's shared particle systems. */
export class CharacterSpineExternalParticles {
  private readonly simulation: CharacterSpineParticleSimulation;
  private pose: CharacterFxmFrame;
  private readonly nodes: CharacterSpineEventEffectCatalog['nodes'];
  private readonly paths = new Map<string, PathPlayback>();
  private readonly bursts = new Map<string, BurstPlayback[]>();
  private distancePath?: { readonly cue: DistanceCue; readonly name: string; point: Point; time: number };

  constructor(private readonly catalog: CharacterSpineEventEffectCatalog, private readonly source: CharacterSpineExternalParticleSource,
    private readonly environment: ParticleEnvironment, private readonly random: CharacterSpineEffectRandom) {
    this.nodes = catalog.nodes.filter(node => node.path === source.rootPath || node.path.startsWith(source.rootPath + '/'));
    this.pose = {
      nodes: Object.fromEntries(this.nodes.map(node => [node.path, { ...node, activeInHierarchy: node.activeSelf }])),
      players: {}, evaluators: {}, animators: {},
    };
    this.simulation = new CharacterSpineParticleSimulation(catalog, source.rootPath, {
      ...(source.distanceEmitter ? { distanceEmission: true } : { externalEmission: true }),
      ...(source.controlledCues || Object.values(source.burstCues ?? {}).some(cue =>
        ('bursts' in cue ? [cue] : cue).some(row => row.worldEmission)) ? { staticWorldEmission: true as const } : {}),
      gravity: environment.gravity, maximumParticleDeltaTime: environment.maximumParticleDeltaTime,
      sourceRootEulerY: 0, animatorSyncAdjustTimeScale: 1, random,
    });
  }

  start(name: string, placement: Placement) {
    const active=this.source.activeCues?.[name];
    if(active?.length){
      const nodes={...this.pose.nodes};for(const row of active){if(!row.sourcePointer||!nodes[row.path])throw new Error('Missing original static particle activation');nodes[row.path]={...nodes[row.path],activeSelf:row.active};}
      const enabled=(path:string):boolean=>nodes[path].activeSelf&&(!nodes[path].parentPath||enabled(nodes[path].parentPath!));
      for(const path of Object.keys(nodes))nodes[path]={...nodes[path],activeInHierarchy:enabled(path)};
      this.pose={...this.pose,nodes};
    }
    if (this.source.controlledCues?.[name]) this.applyControl(name, this.parents(placement));
    const emitter = this.source.distanceEmitter;
    const distance = emitter?.cues[name];
    if (emitter && distance) {
      this.validatePath(name, distance);
      const point = pathPoint(distance, 0, placementMatrix(placement, this.pathScale(name)));
      this.distancePath = { cue: distance, name, point, time: 0 };
      if (distance.controller || distance.playOnAwake)
        this.simulation.startDistanceTargets(emitter.targets, distance.controller, this.pose, this.parents(placement));
      return;
    }
    const worldBurst = this.source.burstCues?.[name];
    const worldBursts = !worldBurst ? [] : 'bursts' in worldBurst ? [worldBurst] : worldBurst;
    const bursts = this.source.localBurstCues?.[name] ?? worldBursts;
    if (bursts.length) this.bursts.set(name, bursts.map(source => {
      if (source.worldEmission && (!source.worldEmission.sourcePointer || 'shapeRotation' in source
        || !source.worldEmission.localRotation.every(Number.isFinite)))
        throw new Error('Invalid original World particle emitter');
      if (source.seedAfterStop !== undefined) this.simulation.reseedExternalTargetsAfterStop(source.targets, source.seedAfterStop);
      else if (source.reseed !== false) this.reseed(source.targets);
      const path = source.path;
      if (path) {
        this.validatePath(name, path, true);
        if (!source.worldEmission || !path.walkerPointer || !Number.isFinite(path.startTime)
          || path.startTime < 0 || path.startTime >= source.duration
          || !Number.isFinite(path.rateOverDistance) || !(path.rateOverDistance > 0))
          throw new Error(`Invalid original moving burst ${name}`);
      }
      const detachedParent = path?.detachAtStart ? placementMatrix(placement, this.pathScale(name)) : undefined;
      return { source, detachedParent, time: 0, cycles: source.bursts.map(() => 0), mileage: 0 };
    }));
    if (!Object.hasOwn(this.source.cues, name)) return;
    const cue = this.source.cues[name];
    this.validatePath(name, cue);
    if (!(cue.rateOverDistance > 0) || !Number.isFinite(cue.rateOverDistance))
      throw new Error(`Invalid original path emitter ${name}`);
    this.reseed(cue.targets);
    this.paths.set(name, { source: cue, time: 0, mileage: this.paths.get(name)?.mileage ?? 0 });
  }
  private validatePath(name: string, cue: ParticlePath, truncatedTravel = false) {
    if (cue.points.length < 4 || (cue.points.length - 1) % 3 !== 0 || !(cue.travelDuration > 0)
      || !(cue.duration > 0) || (!truncatedTravel && cue.duration < cue.travelDuration) || !Number.isFinite(cue.duration))
      throw new Error(`Invalid original particle path ${name}`);
  }

  private pathScale(name: string) {
    return this.catalog.parentScaleByEffect?.[name] ?? this.catalog.parentScale;
  }

  interrupt(animation: string) {
    const cue = this.source.interruptCues?.[animation];
    if (!cue) return;
    const action = this.source.controlledCues?.[cue]?.controller.ActionType;
    if (action !== 1 && action !== 3) throw new Error('Invalid original static particle stop cue');
    this.applyControl(cue, {});
  }

  private applyControl(name: string, parents: Readonly<Record<string, ArrayLike<number>>>) {
    const control = this.source.controlledCues?.[name];
    if (!control?.sourcePointer || control.controller.Targets.length !== control.targets.length + (control.omittedTargetIndices?.length ?? 0))
      throw new Error('Invalid original static particle controller');
    this.simulation.startDistanceTargets(control.targets, control.controller, this.pose, parents, control.omittedTargetIndices);
  }

  private parents(placement: Placement, boneGetter?: BoneGetter) {
    const scale = this.source.parentScale ?? (this.source.localBurstCues ? this.catalog.parentScale : identity);
    const matrix = placementMatrix(placement, this.source.distanceEmitter?.parentScale ?? scale);
    if (this.distancePath) matrix.set(this.distancePath.point, 12);
    const source = this.source.bodyPositionBone;
    if (source && boneGetter) {
      const bone = boneGetter(source.bone);
      if (!bone) throw new Error(`Missing original static particle bone ${source.bone}`);
      // The native follower supplies X/Y only. The PositionConstraint leaves rotation and scale intact.
      const root = this.pose.nodes[this.source.rootPath];
      const local = transformPoint(...root.localPosition, matrix);
      matrix[12] += bone.position[0] - local[0];
      matrix[13] += bone.position[1] - local[1];
    }
    return { [this.source.rootPath]: matrix };
  }

  stopTargets(name: string, ids: readonly string[]) {
    const active = this.paths.get(name);
    if (active?.source.playerId && ids.includes(active.source.playerId)) active.time = active.source.duration;
  }

  private reseed(targets: readonly string[]) {
    this.simulation.reseedExternalTargetsAfterStop(targets, Math.trunc(f(this.random.value() * 2147483648)) >>> 0);
  }

  advance(delta: number, placement: Placement, boneGetter?: BoneGetter) {
    if (!delta) return;
    const distance = this.distancePath;
    if (distance && distance.time < distance.cue.travelDuration) {
      distance.time = Math.min(distance.cue.travelDuration, f(distance.time + delta));
      distance.point = pathPoint(distance.cue, distance.time, placementMatrix(placement, this.pathScale(distance.name)));
    }
    const parents = this.parents(placement, boneGetter);
    const emitterMatrix = characterEffectWorldMatrix(this.pose, parents);
    for (const [name, states] of this.bursts) {
      for (const state of states) {
        const cue = state.source;
        if (state.time >= cue.duration) continue;
        state.time = Math.min(cue.duration, f(state.time + delta));
        const path = cue.path;
        const time = path ? f(state.time - path.startTime) : state.time;
        if (time < 0) continue;
        const parent = state.detachedParent ?? placementMatrix(placement, this.pathScale(name));
        const at = 'shapeRotation' in cue ? cue.origin : path ? pathPoint(path, time, parent)
          : transformPoint(...cue.origin, parent);
        if (path) emitCharacterParticlesOverDistance(state, at, path.rateOverDistance, point => {
          for (const target of cue.targets)
            this.simulation.emitWorldAt(target, point, emitterMatrix(target), 1, cue.worldEmission!.localRotation);
        });
        cue.bursts.forEach((burst, index) => {
          const cycle = state.cycles[index];
          // BurstInfo.Count starts at zero and executes through Cycles inclusive.
          if (cycle > burst.cycles || time < f(burst.startTime + f(burst.interval * cycle))) return;
          state.cycles[index]++;
          if (this.random.value() > burst.probability) return;
          const count = this.random.rangeInt(burst.minimum, burst.maximum);
          for (const target of cue.targets) {
            if ('shapeRotation' in cue) this.simulation.emitLocalAt(target, at, cue.shapeRotation, count);
            else this.simulation.emitWorldAt(target, at, emitterMatrix(target), count, cue.worldEmission?.localRotation);
          }
        });
      }
      if (states.every(state => state.time >= state.source.duration)) this.bursts.delete(name);
    }
    for (const [name, state] of this.paths) {
      const cue = state.source;
      if (state.time >= cue.duration) continue;
      state.time = Math.min(cue.duration, f(state.time + delta));
      const scale = this.pathScale(name);
      const point = pathPoint(cue, state.time, placementMatrix(placement, scale));
      emitCharacterParticlesOverDistance(state, point, cue.rateOverDistance, at => {
        for (const target of cue.targets) this.simulation.emitWorldAt(target, at, emitterMatrix(target));
      });
    }
    if (this.simulation.particlesAlive) this.simulation.advanceFrame(this.pose, delta, 1, 1, parents);
  }

  appendDraws(frame: CharacterEffectFrame, placement: Placement, viewProjection?: ArrayLike<number>, boneGetter?: BoneGetter) {
    if (!this.simulation.particlesAlive) return;
    const camera = this.environment.viewerWorldToCamera;
    const parents = this.parents(placement, boneGetter);
    const viewWidth = viewProjection ? 2 / Math.abs(viewProjection[0]) : undefined;
    appendCharacterSpineParticleDraws(this.catalog, this.simulation, this.nodes, frame, this.pose, parents, camera, viewWidth);
    frame.sortWorldToCamera = camera;
  }
}
