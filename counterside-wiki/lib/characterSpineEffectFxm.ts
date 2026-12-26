import { characterEffectEulerQuaternion, characterEffectQuaternionEuler, characterEffectStoredQuaternion } from './characterSpineEffectRotation';
import { CharacterSpineEffectTransform, CharacterSpineEffectWorldBinding, characterEffectWorldQuaternion } from './characterSpineEffectTransform';
import { CharacterSpineEffectDelay, type CharacterFxDelaySource } from './characterSpineEffectDelay';
import { CharacterSpineHitRandom } from './characterSpineEffectRandom';
import { characterEffectPerlin } from './characterSpineEffectPerlin';
import { characterEffectTrs, characterEffectWorldMatrix } from './characterSpineEffectPose';
import { inverseTransformPoint } from './characterSpineEffectMesh';
import { characterEffectRandomText, type CharacterEffectTextSource } from './characterSpineEffectText';

export type CharacterFxmVec3 = [number, number, number];
export type CharacterFxmVec4 = [number, number, number, number];
export type CharacterFxmFields = Readonly<Record<string, unknown>>;
export type CharacterFxmEvaluatorType = 'NKC_FXM_SCALE' | 'NKC_FXM_POSITION' | 'NKC_FXM_ROTATION' | 'NKC_FXM_ROTATE' | 'NKC_FXM_TRANSLATE' | 'NKC_FXM_SPRITE' | 'NKC_FXM_SPRITE_PMA' | 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' | 'NKC_FXM_PARTICLE_SYSTEM_EMIT' | 'NKC_FXM_EVENT' | 'NKC_FXM_MATERIAL' | 'NKC_FXM_SHAKER' | 'NKC_FXM_PATH_WALKER' | 'NKC_FXM_TRAIL_RENDERER' | 'NKC_FXM_TMPRO';

export interface CharacterFxmRenderer {
  readonly id: string;
  readonly beforeRig?: true;
  readonly maskInteraction?: 1 | 2;
  readonly lineArc?: {
    readonly points: readonly [end: string, control: string, start: string];
    readonly segments: number;
    readonly width: number;
  };
  /** World-space, view-aligned LineRenderer with two Transform endpoints. */
  readonly lineSegment?: {
    readonly points: readonly [head: string, tail: string];
    readonly width: number;
    readonly textureScale: readonly [number, number];
    readonly colors?: readonly [head: CharacterFxmVec4, tail: CharacterFxmVec4];
  };
  /** World-space, view-aligned TrailRenderer with stretch UVs. */
  readonly trail?: {
    readonly lifetime: number;
    readonly minVertexDistance: number;
    readonly widthCurve: CharacterFxmFields;
    readonly colorGradient: CharacterFxmFields;
    readonly textureScale: readonly [number, number];
  };
  readonly worldText?: CharacterEffectTextSource;
  worldTextValue?: string;
  trailWidth?: number;
  trailEmitting?: boolean;
  spriteId: string | null;
  color: CharacterFxmVec4;
  enabled: boolean;
  materialProperties?: Record<string, number | CharacterFxmVec4>;
  materialTextures?: Readonly<Record<string, string>>;
  flipX?: boolean;
  flipY?: boolean;
  readonly [sourceKey: string]: unknown;
}
export interface CharacterFxmNode {
  readonly path: string;
  readonly sourceId?: string;
  readonly rigBone?: { readonly rig: string; readonly bone: string; readonly followRotation: boolean;
    readonly positionScale?: number };
  /** NKC_FX_UNIT_FOLLOWER targeting the caster's SkeletonAnimation transform. */
  readonly casterAnchor?: {
    readonly localOffset: Readonly<CharacterFxmVec3>;
    readonly followsScriptOffset: boolean;
  };
  /** The source has the same scale basis and an identity scale offset. */
  readonly scaleSourcePath?: string;
  /** Fully weighted, all-axis PositionConstraint with zero translation offset. */
  readonly positionSourcePath?: string;
  readonly transformConstraint?: {
    readonly targetPath: string;
    readonly scaleRatio: readonly [number, number, number];
    /** ParentConstraint leaves the destination's authored/current local scale untouched. */
    readonly preserveLocalScale?: true;
  };
  readonly spriteMask?: {
    readonly sourceId?: string;
    readonly geometry: string;
    enabled: boolean;
    readonly alphaCutoff: number;
    readonly range?: { readonly layerId: number; readonly backOrder: number; readonly frontOrder: number };
  };
  parentPath: string | null;
  activeSelf: boolean;
  localPosition: CharacterFxmVec3;
  localRotation: CharacterFxmVec4;
  localScale: CharacterFxmVec3;
  renderers?: CharacterFxmRenderer[];
}
export interface CharacterFxmEvaluator {
  readonly id: string;
  readonly nodePath: string;
  readonly targetPath: string | null;
  readonly targetPaths?: readonly (string | null)[];
  readonly omittedParticleTargetIndices?: readonly number[];
  readonly targetId?: string;
  readonly targetIds?: readonly (string | null)[];
  readonly type: CharacterFxmEvaluatorType;
  readonly fields: CharacterFxmFields;
  /** Exact source Sprites array, including its original ordering. */
  readonly spriteIds?: readonly string[];
  readonly pathSource?: { readonly nodePath: string; readonly points: readonly CharacterFxmVec3[];
    readonly detachedWorldTarget?: true };
  readonly textureOverrides?: Readonly<Record<string, string>>;
}
export interface CharacterFxmPlayer {
  readonly dormant?: true;
  readonly id: string;
  readonly nodePath: string;
  readonly fields: CharacterFxmFields;
  /** GetComponentsInChildren(true): original child order, then GameObject component order. */
  readonly memberIds: readonly string[];
}
export interface CharacterFxmSource {
  readonly nodes: readonly CharacterFxmNode[];
  readonly players: readonly CharacterFxmPlayer[];
  readonly evaluators: readonly CharacterFxmEvaluator[];
  readonly animators: readonly CharacterFxmAnimator[];
  readonly effectDelays?: readonly CharacterFxmDelay[];
  readonly restartEvents?: readonly CharacterFxmActivationEvent[];
  readonly randomRestartEvents?: readonly CharacterFxmRandomRestart[];
  readonly randomActivationExecutors?: Readonly<Record<string, {
    readonly executorId: string;
    readonly choices: readonly CharacterFxmRandomActivation[];
  }>>;
}
interface CharacterFxmRandomActivation {
  readonly weight: number;
  readonly probability: number;
  readonly activations: readonly { readonly path: string; readonly active: boolean }[];
}
export type CharacterFxmActivationEvent = {
  readonly nodePath: string;
  readonly targetPath: string;
  readonly onDisable?: true;
} & (
  | { readonly operation?: 'play' | 'pause' | 'restart-if-stopped' | 'stop' | 'stop-if-playing' | 'enable' | 'disable' }
  | { readonly operation: 'set-renderer-enabled'; readonly rendererId: string; readonly enabled: boolean }
  | { readonly operation: 'set-time-scale'; readonly timeScale: number }
);
export interface CharacterFxmRandomRestart {
  readonly nodePath: string;
  readonly choices: readonly { weight: number; probability: number; targetPath: string }[];
}
export interface CharacterFxmDelay {
  readonly id: string;
  readonly nodePath: string;
  readonly source: CharacterFxDelaySource;
}
export interface CharacterFxmAnimatorCurve {
  readonly layer: number;
  readonly targetPath: string;
  readonly keys: readonly { time: number; value: number; coefficients: readonly [number, number, number] }[];
  readonly stopTime: number;
  readonly loopTime: boolean;
  readonly sections?: readonly {
    readonly start: number;
    readonly length: number;
    readonly speed: number;
    readonly loop: boolean;
    readonly blendIn: number;
    readonly keys: CharacterFxmAnimatorCurve['keys'];
  }[];
}
type CharacterFxmAnimatorLayer = { layer: number; fullPathHash: number; length: number; speed: number; loop: boolean };
type CharacterFxmActiveTrack = { layer: number; targetPath: string; keys: readonly { time: number; value: number }[]; stopTime: number; loopTime: boolean };
type CharacterFxmPositionTrack = CharacterFxmAnimatorCurve & { axis: 0 | 1 | 2 };
type CharacterFxmColorTrack = CharacterFxmAnimatorCurve & { rendererId: string; channel: 0 | 1 | 2 | 3 };
type CharacterFxmRendererTrack = CharacterFxmAnimatorCurve & { rendererId: string } & (
  | { property: 'enabled' | `_${string}`; vector?: never }
  | { property: `_${string}`; vector: { component: 0 | 1 | 2 | 3; source: Readonly<CharacterFxmVec4> } }
);
type CharacterFxmSpriteAlphaTrack = CharacterFxmAnimatorCurve & { evaluatorId: string };
type CharacterFxmAnimatorVisualTracks = {
  readonly colorTracks?: readonly CharacterFxmColorTrack[];
  readonly eulerTracks?: readonly CharacterFxmPositionTrack[];
  readonly spriteAlphaTracks?: readonly CharacterFxmSpriteAlphaTrack[];
  readonly rotationSpeedTracks?: readonly (CharacterFxmAnimatorCurve & { evaluatorId: string })[];
};
export interface CharacterFxmAnimator extends CharacterFxmAnimatorVisualTracks {
  readonly id: string;
  readonly nodePath: string;
  readonly layers: readonly CharacterFxmAnimatorLayer[];
  readonly activeTracks: readonly CharacterFxmActiveTrack[];
  readonly rendererTracks?: readonly CharacterFxmRendererTrack[];
  // A source Animator can switch BASE to BASE_END at normalized time 1 without blending.
  readonly automaticBaseEnd?: true;
  readonly baseStates?: Readonly<Record<string, CharacterFxmAnimatorVisualTracks & {
    readonly layer: CharacterFxmAnimatorLayer; readonly activeTracks: readonly CharacterFxmActiveTrack[];
    readonly positionTracks?: readonly CharacterFxmPositionTrack[];
    readonly scaleTracks?: readonly CharacterFxmPositionTrack[];
  }>>;
  readonly scaleTracks?: readonly (CharacterFxmAnimatorCurve & { axis: 0 | 1 | 2 })[];
  readonly positionTracks?: readonly CharacterFxmPositionTrack[];
  readonly syncGroups: readonly { layer: number; playerIds: readonly string[]; delayPaths?: readonly string[];
    particlePaths?: readonly string[]; multiplyAnimatorSpeed: boolean }[];
}
export type CharacterFxmRandomRequest = {
  readonly evaluator: CharacterFxmEvaluator;
  readonly restart: number;
} & ({ readonly kind: 'transform'; readonly min: CharacterFxmVec3; readonly max: CharacterFxmVec3 }
  | { readonly kind: 'material-scalar'; readonly min: number; readonly max: number }
  | { readonly kind: 'material-color' }
  | { readonly kind: 'material-offset'; readonly min: readonly [number, number]; readonly max: readonly [number, number] }
  | { readonly kind: 'shaker'; readonly count: 2 | 6 }
  | { readonly kind: 'sprite'; readonly spriteCount: number; readonly flipTargetCount?: number });
export interface CharacterFxmRandomSample {
  readonly factors?: CharacterFxmVec3;
  readonly scalar?: number;
  readonly offset?: readonly [number, number];
  readonly noise?: readonly number[];
  readonly colorSeed?: number;
  readonly currentIndex?: number;
  readonly flipX?: boolean;
  readonly flipY?: boolean;
  readonly targetFlips?: readonly { readonly flipX?: boolean; readonly flipY?: boolean }[];
}
export interface CharacterFxmContext {
  readonly fixedWorldOrigin?: boolean | 'stationary-root';
  readonly detachedVisual?: { readonly playerId: string; readonly rootPath: string };
  /** FXM players restarted by a later Spine event while this prefab is active. */
  readonly externalRestartPaths?: readonly string[];
  /** XY world scale of the original VFX parent outside an attached Spine prefab. */
  readonly attachedParentScale?: readonly [number, number];
  /** Explicit native Awake/OnEnable/Update/LateUpdate dispatch. World parent
   * must be supplied from the actual instance environment, never guessed. */
  readonly lifecycle?: { readonly worldParentPath: string | null; readonly onHierarchyChanged?: () => void;
    readonly setActive?: (path: string, active: boolean) => void };
  /** HandleEvent consumes Unity.Random.value even for probability one/empty calls. */
  readonly eventRandomValue?: () => number;
  /** Explicit original particle control ports; no substitute when simulation is unavailable. */
  readonly particleControllers?: ReadonlyMap<string, CharacterSpineParticleController>;
  readonly particleStopTargets?: ReadonlyMap<string, () => void>;
  readonly emitParticleBurst?: (evaluator: CharacterFxmEvaluator, count: number) => void;
  readonly emitParticleDistance?: (evaluator: CharacterFxmEvaluator, restart: boolean) => void;
  readonly particleBurstRange?: (minimum: number, maximum: number) => number;
  readonly syncParticleSpeed?: (path: string, speedScale: number) => void;
  /** Source Unity Random samples, or independently captured samples for native verification. */
  readonly randomSamples: (request: CharacterFxmRandomRequest) => CharacterFxmRandomSample;
  readonly maximumParticleDeltaTime: number;
  /** NKC_FX_UPDATE_SYNC_SMB: derive with getCharacterFxmAnimatorSyncAdjustTimeScale. */
  readonly animatorSyncAdjustTimeScale: 1 | 2;
}

/**
 * NKC_FX_UPDATE_SYNC_SMB ctor sets 1. OnStateEnter IL0013 jumps over the entire
 * option block when manager/options is null, preserving the existing value.
 * With options present, IL002D..0072 resets to 1 and doubles for either zero enum.
 */
export function getCharacterFxmAnimatorSyncAdjustTimeScale(
  options: { AnimationQuality: number; GameFrameLimit: number } | null,
  previous: 1 | 2 = 1,
): 1 | 2 {
  if (previous !== 1 && previous !== 2) throw new Error('Invalid previous source Animator sync adjustment');
  if (options === null) return previous;
  if (!Number.isInteger(options.AnimationQuality) || !Number.isInteger(options.GameFrameLimit)) throw new Error('Explicit source Animator option enum values are required');
  return options.AnimationQuality === 0 || options.GameFrameLimit === 0 ? 2 : 1;
}
export interface CharacterFxmEvaluatorFrame {
  playbackTime: number;
  deltaTime: number;
  isStarted: boolean;
  isCompleted: boolean;
  colorSeed: number;
  currentIndex: number;
  spriteIndex: number | null;
  factors: CharacterFxmVec3;
  targetFactors?: CharacterFxmVec3[];
  eventExecuted?: boolean;
}
export interface CharacterFxmFrame {
  readonly nodes: Readonly<Record<string, CharacterFxmNode & { activeInHierarchy: boolean }>>;
  readonly players: Readonly<Record<string, { playbackTime: number; isPlaying: boolean; onUpdate: boolean; isStopped: boolean }>>;
  readonly evaluators: Readonly<Record<string, CharacterFxmEvaluatorFrame>>;
  readonly animators: Readonly<Record<string, readonly { layer: number; normalizedTime: number }[]>>;
}

const f = Math.fround;
type CharacterFxmEventCall = { readonly textRenderer: CharacterFxmRenderer }
  | { readonly component: { enabled: boolean }; readonly enabled: boolean }
  | { readonly activation: { readonly path: string; readonly active: boolean } }
  | { readonly stopParticles: () => void }
  | { readonly timeScalePlayer: string; readonly timeScale: number }
  | { readonly activations: readonly CharacterFxmRandomActivation[] } | {
  readonly operation: 'Restart' | 'RestartAndActive' | 'Stop' | 'Pause';
  readonly onlyIfStopped: boolean;
  readonly player?: CharacterFxmPlayer;
  readonly delay?: CharacterFxmDelay;
};
function chooseWeighted<T extends { readonly weight: number }>(choices: readonly T[], sample: number): T {
  const total = choices.reduce((sum, choice) => f(sum + choice.weight), 0);
  let remaining = f(sample * total);
  for (const choice of choices) {
    if (remaining < choice.weight) return choice;
    remaining = f(remaining - choice.weight);
  }
  return choices[choices.length - 1];
}
/** Original NKC_FXM_SPRITE.SetOutputColor, distinct from premultiplied PMA.
 * IL005A..0068 retains the alpha product on Mono's evaluation stack until the
 * final field store. Native 640-row fixture verifies all four output bits.
 */
export function nativeCharacterFxmSpriteColor(input: CharacterFxmVec4, intensity: number, alpha: number | null): CharacterFxmVec4 {
  const gain = f(intensity);
  return [f(f(input[0]) * gain), f(f(input[1]) * gain), f(f(input[2]) * gain),
    alpha === null ? f(f(input[3]) * gain) : f(f(input[3]) * gain * f(alpha))];
}
/** Original NKC_FXM_SPRITE_PMA.SetOutputColor. Mono keeps each RGB product
 * on its double evaluation stack until the final float field store. Alpha and
 * blend round at the Mathf.Lerp call boundary, not at every multiplication.
 */
export function nativeCharacterFxmPmaColor(
  input: CharacterFxmVec4, boost: number, blend: number, alpha: number | null, alphaMultiplier: number,
): CharacterFxmVec4 {
  const rgba = input.map(f), gain = f(boost);
  const rgb = rgba.slice(0, 3).map(value => alpha === null
    ? f(value * rgba[3] * gain)
    : f(value * rgba[3] * f(alpha) * f(alphaMultiplier) * gain));
  const opacity = alpha === null ? rgba[3] : f(rgba[3] * f(alpha) * f(alphaMultiplier));
  return [...rgb, f(opacity * Math.max(0, Math.min(1, f(blend))))] as CharacterFxmVec4;
}
interface PlayerState {
  playbackTime: number; isPlaying: boolean; onUpdate: boolean; isStopped: boolean;
  init: boolean; lastUpdateTime: number; waitTime: number; wait: boolean;
}
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
// Original Mathf.Repeat: float argument, Floor(float division), then Clamp.
const repeat = (value: number, length: number) => clamp(f(value - f(Math.floor(f(value / length)) * length)), 0, length);

export function sampleCharacterFxmAnimatorCurve(track: CharacterFxmAnimatorCurve, normalizedTime: number): number {
  const sampleCurve = (keys: CharacterFxmAnimatorCurve['keys'], time: number) => {
    const key = keys.findLast(value => value.time <= time)!;
    const dt = f(time - key.time);
    const [a, b, c] = key.coefficients;
    return f(((a * dt + b) * dt + c) * dt + key.value);
  };
  const elapsed = f(normalizedTime * f(track.stopTime));
  const time = track.loopTime ? repeat(elapsed, track.stopTime) : Math.min(elapsed, track.stopTime);
  const sections = track.sections;
  if (!sections) return sampleCurve(track.keys, time);
  const sampleSection = (section: NonNullable<CharacterFxmAnimatorCurve['sections']>[number]) => {
    const local = f(f(time - section.start) * section.speed);
    return sampleCurve(section.keys, section.loop ? repeat(local, section.length) : Math.min(local, section.length));
  };
  const index = sections.findLastIndex(section => section.start <= time);
  const section = sections[index];
  const value = sampleSection(section);
  const weight = section.blendIn ? clamp((time - section.start) / section.blendIn, 0, 1) : 1;
  if (index === 0 || weight === 1) return value;
  const prior = sampleSection(sections[index - 1]);
  return f(prior + (value - prior) * weight);
}
function numeric(fields: CharacterFxmFields, name: string): number {
  const value = fields[name];
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Missing/invalid source FXM ${name}`);
  return f(value);
}
function flag(fields: CharacterFxmFields, name: string): boolean {
  const value = fields[name];
  if (value !== true && value !== false && value !== 0 && value !== 1) throw new Error(`Missing/invalid FXM flag ${name}`);
  return Boolean(value);
}
type SourceCurveKey = {
  time: number;
  value: number;
  inSlope: number | string;
  outSlope: number | string;
  weightedMode: number;
  inWeight?: number;
  outWeight?: number;
};
type SourceCurve = { m_Curve: SourceCurveKey[]; m_PreInfinity: number; m_PostInfinity: number };

function cubicBezier(a: number, b: number, c: number, d: number, t: number): number {
  const remainder = 1 - t;
  return a * remainder ** 3 + 3 * b * remainder ** 2 * t + 3 * c * remainder * t ** 2 + d * t ** 3;
}

export { curve as nativeCharacterFxmCurve };

function curve(fields: CharacterFxmFields, name: string, time: number): number {
  const source = fields[name] as SourceCurve;
  if (!source?.m_Curve?.length || ![0, 1, 2].includes(source.m_PreInfinity)
    || ![0, 1, 2].includes(source.m_PostInfinity)) throw new Error(`Unsupported source FXM curve ${name}`);
  // Same native cache/Horner operations as storyOmenNodeScene.glitchCurve:
  // UnityPlayer 2022.3.62f2 0x18058B310 / 0x18058A9D0. Serialized wrap 1 loops.
  const keys = source.m_Curve, first = keys[0], last = keys[keys.length - 1];
  if (keys.length === 1) return first.value;
  const wrap = time < first.time ? source.m_PreInfinity : time > last.time ? source.m_PostInfinity : 2;
  if (wrap !== 2) {
    const length = f(last.time - first.time);
    if (!(length > 0)) throw new Error('Invalid looping source FXM curve');
    const offset = f(time - first.time);
    const period = wrap === 0 ? f(length + length) : length;
    const phase = f(offset - f(Math.floor(f(offset / period)) * period));
    // Native wrap 0 folds the period around the last key (0x583E30).
    time = f(first.time + (wrap === 0 ? f(length - Math.abs(f(phase - length))) : phase));
  }
  if (time <= first.time) return first.value;
  if (time >= last.time) return last.value;
  let index = 1;
  while (keys[index].time <= time) index++;
  const a = keys[index - 1], b = keys[index];
  const outSlope = Number(a.outSlope), inSlope = Number(b.inSlope);
  if (outSlope === Infinity || inSlope === Infinity) return a.value;
  if (outSlope === -Infinity || inSlope === -Infinity) return b.value;
  if (!Number.isFinite(outSlope) || !Number.isFinite(inSlope)) throw new Error('Unsupported FXM curve tangent');
  const duration = f(b.time - a.time), valueDelta = f(b.value - a.value);
  if (!(duration > 0)) throw new Error('Invalid FXM curve interval');
  if (a.weightedMode & 2 || b.weightedMode & 1) {
    const outgoing = a.weightedMode & 2 ? a.outWeight ?? NaN : 1 / 3;
    const incoming = b.weightedMode & 1 ? b.inWeight ?? NaN : 1 / 3;
    if (!(outgoing >= 0 && outgoing <= 1 && incoming >= 0 && incoming <= 1))
      throw new Error(`Invalid weighted FXM segment ${name}`);
    // Tangent weights set normalized time handles. Solve the time curve
    // before evaluating the value curve at the same parameter.
    const target = (time - a.time) / duration;
    let low = 0, high = 1;
    for (let iteration = 0; iteration < 24; iteration++) {
      const parameter = (low + high) / 2;
      if (cubicBezier(0, outgoing, 1 - incoming, 1, parameter) < target) low = parameter;
      else high = parameter;
    }
    return f(cubicBezier(a.value, a.value + outSlope * duration * outgoing,
      b.value - inSlope * duration * incoming, b.value, (low + high) / 2));
  }
  const inverse = f(1 / duration), inverseSquared = f(inverse * inverse);
  const tangentA = f(outSlope * duration), tangentB = f(duration * inSlope);
  let cubic = f(tangentB + tangentA);
  cubic = f(cubic - valueDelta); cubic = f(cubic - valueDelta);
  cubic = f(cubic * inverseSquared); cubic = f(cubic * inverse);
  let quadratic = f(valueDelta + valueDelta);
  quadratic = f(quadratic + valueDelta); quadratic = f(quadratic - tangentA);
  quadratic = f(quadratic - tangentA); quadratic = f(quadratic - tangentB);
  quadratic = f(quadratic * inverseSquared);
  const delta = f(time - a.time);
  let value = f(cubic * delta);
  value = f(value + quadratic); value = f(value * delta);
  value = f(value + outSlope); value = f(value * delta);
  return f(value + a.value);
}
function gradientChannel(gradient: CharacterFxmFields, channel: string, time: number): number {
  if (gradient.m_Mode !== 0 && gradient.m_Mode !== 1) throw new Error('Unsupported FXM gradient interpolation mode');
  const alpha = channel === 'a';
  const count = numeric(gradient, alpha ? 'm_NumAlphaKeys' : 'm_NumColorKeys');
  if (count < 1 || count > 8) throw new Error('Invalid FXM gradient key count');
  const keyTime = (index: number) => numeric(gradient, `${alpha ? 'atime' : 'ctime'}${index}`);
  const value = (index: number) => numeric(gradient[`key${index}`] as CharacterFxmFields, channel);
  if (count === 1) return 1;
  time = clamp(f(clamp(f(time), 0, 1) * 65535), keyTime(0), keyTime(count - 1));
  if (gradient.m_Mode === 1) {
    // Native fixed mode (582960) chooses the first key at or after the sample.
    let index = 0;
    while (index + 1 < count && time > keyTime(index)) index++;
    return value(index);
  }
  // Native Gradient.Evaluate (EFA80 -> 5825A0) first multiplies the clamped
  // float time by 65535. Dividing ushort keys by 65535 instead is not float32
  // equivalent. Native keeps source key order, including unsorted interiors.
  for (let index = 1; index < count; index++) if (time <= keyTime(index)) {
    const t = Math.min(1, f(f(time - keyTime(index - 1)) / Math.max(f(keyTime(index) - keyTime(index - 1)), f(1e-6))));
    return f(value(index - 1) + f(f(value(index) - value(index - 1)) * t));
  }
  return 1;
}
export function nativeCharacterFxmGradientColor(gradient: CharacterFxmFields, time: number): CharacterFxmVec4 {
  return ['r', 'g', 'b', 'a'].map(channel => gradientChannel(gradient, channel, time)) as CharacterFxmVec4;
}

export function nativeCharacterFxmHsvColor(fields: CharacterFxmFields, time: number): CharacterFxmVec4 {
  const hue = curve(fields, 'CurveX', time);
  const saturation = curve(fields, 'CurveY', time);
  const value = curve(fields, 'CurveZ', time);
  const channel = (offset: number) => {
    const sector = (offset + 6 * hue) % 6;
    return f(value * (1 - saturation * Math.max(0, Math.min(sector, 4 - sector, 1))));
  };
  return [channel(5), channel(3), channel(1), 1];
}
function cloneNode(node: CharacterFxmNode): CharacterFxmNode {
  return { ...node, localPosition: [...node.localPosition], localRotation: [...node.localRotation],
    localScale: [...node.localScale], renderers: node.renderers?.map(renderer => ({ ...renderer, color: [...renderer.color] })),
    ...(node.spriteMask ? { spriteMask: { ...node.spriteMask } } : {}) };
}

/**
 * Native FXM subset verified against original common-hit and attack prefabs,
 * including separate-axis POSITION. Original Animator streamed BASE/m_IsActive
 * tracks and NKC_FX_UPDATE_SYNC_SMB clocks are included; no transition is requested.
 * The caller owns RandomActivater, effect lifetime, sorting and world-matrix composition.
 * Unsupported components/branches are rejected; existing Cafe guards are not changed.
 */
export class CharacterSpineEffectFxm {
  private readonly executedRandomRestarts = new Set<string>();
  private readonly source: CharacterFxmSource;
  private readonly context: CharacterFxmContext;
  private readonly evaluators = new Map<string, CharacterFxmEvaluator>();
  private readonly persistentCalls = new Map<string, readonly CharacterFxmEventCall[]>();
  private readonly states = new Map<string, CharacterFxmEvaluatorFrame>();
  private readonly particleBursts = new Map<string, { bursts: readonly CharacterFxmFields[]; counts: number[]; emissionTime: number }>();
  private readonly spriteShuffles = new Map<string, { sprites: string[]; random: CharacterSpineHitRandom }>();
  private readonly materialOffsets = new Map<CharacterFxmFields, readonly [number, number]>();
  private readonly materialScalars = new Map<CharacterFxmFields, number>();
  private readonly materialColors = new Map<CharacterFxmFields, CharacterFxmVec4>();
  private readonly materialScrollSpeeds = new Map<CharacterFxmFields, readonly [number, number]>();
  private readonly shakers = new Map<string, { offset: readonly number[]; axes: readonly number[]; scroll: number }>();
  private readonly initializedEvaluators = new Set<string>();
  private readonly nodes = new Map<string, CharacterFxmNode>();
  private readonly changedNodes = new Set<string>();
  private readonly childNodes = new Map<string | null, Set<string>>();
  private readonly playerStates = new Map<string, PlayerState>();
  private readonly playerTimeScales = new Map<string, number>();
  private readonly worldBindings = new Map<string, CharacterSpineEffectWorldBinding>();
  private readonly worldPaths = new Set<string>();
  private readonly worldGraph?: CharacterSpineEffectTransform;
  private readonly delayedWorldTransforms = new Map<string, CharacterFxmNode>();
  private detachedVisualRoot?: { position: CharacterFxmVec3; rotation: CharacterFxmVec4; scale: CharacterFxmVec3 };
  private readonly animators: CharacterFxmAnimator[];
  private readonly animatorStates = new Map<string, { layer: number; normalizedTime: number; syncCurrent: number }[]>();
  private readonly animatedSpriteAlpha = new Map<string, number>();
  private readonly animatedRotationSpeed = new Map<string, number>();
  private readonly syncedPlayers = new Set<string>();
  private readonly effectDelays = new Map<string, CharacterSpineEffectDelay>();
  private translationRootScale = 1;
  private restartCount = 0;

  constructor(source: CharacterFxmSource, context: CharacterFxmContext) {
    if (typeof context?.randomSamples !== 'function' || !(context.maximumParticleDeltaTime > 0)) throw new Error('Source FXM random samples and maximumParticleDeltaTime are required');
    this.source = source;
    this.context = context;
    for (const node of source.nodes) {
      if (this.nodes.has(node.path)) throw new Error(`Duplicate FXM node ${node.path}`);
      this.nodes.set(node.path, cloneNode(node));
      this.changedNodes.add(node.path);
      if (!this.childNodes.has(node.parentPath)) this.childNodes.set(node.parentPath, new Set());
      this.childNodes.get(node.parentPath)!.add(node.path);
    }
    for (const node of source.nodes) if (node.parentPath && !this.nodes.has(node.parentPath)) throw new Error(`Missing FXM parent ${node.parentPath}`);
    for (const evaluator of source.evaluators) {
      const fields = evaluator.fields;
      const particle = evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER', event = evaluator.type === 'NKC_FXM_EVENT';
      const emit = evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT';
      const sprite = evaluator.type === 'NKC_FXM_SPRITE' || evaluator.type === 'NKC_FXM_SPRITE_PMA';
      const material = evaluator.type === 'NKC_FXM_MATERIAL';
      const shaker = evaluator.type === 'NKC_FXM_SHAKER';
      const pathWalker = evaluator.type === 'NKC_FXM_PATH_WALKER';
      const trail = evaluator.type === 'NKC_FXM_TRAIL_RENDERER', text = evaluator.type === 'NKC_FXM_TMPRO';
      if (!['NKC_FXM_SCALE', 'NKC_FXM_POSITION', 'NKC_FXM_ROTATION', 'NKC_FXM_ROTATE', 'NKC_FXM_TRANSLATE', 'NKC_FXM_SPRITE', 'NKC_FXM_SPRITE_PMA', 'NKC_FXM_PARTICLE_SYSTEM_RENDERER', 'NKC_FXM_PARTICLE_SYSTEM_EMIT', 'NKC_FXM_EVENT', 'NKC_FXM_MATERIAL', 'NKC_FXM_SHAKER', 'NKC_FXM_PATH_WALKER', 'NKC_FXM_TRAIL_RENDERER', 'NKC_FXM_TMPRO'].includes(evaluator.type)) throw new Error(`Unsupported FXM type ${evaluator.type}`);
      const multi = !event && !material && !pathWalker && !trail && (particle || emit || flag(fields, 'UseMultiTargets'));
      const targets = multi ? evaluator.targetPaths : [evaluator.targetPath];
      if (!this.nodes.has(evaluator.nodePath) || !targets || targets.some(path => path !== null && !this.nodes.has(path))) throw new Error(`Missing FXM binding ${evaluator.id}`);
      if (![0, 1, 2].includes(numeric(fields, 'ResetMode'))
        || numeric(fields, 'Duration') < 0 || numeric(fields, 'StartTime') < 0) throw new Error(`Unsupported FXM evaluator branch ${evaluator.id}`);
      if (text) {
        const renderer = evaluator.targetPath && this.nodes.get(evaluator.targetPath)?.renderers?.find(r => r.worldText?.componentId === evaluator.targetId);
        if (!renderer || flag(fields, 'UseMultiTargets') || flag(fields, 'UseIntensity') || flag(fields, 'RandomValue') || !fields.Gradient) throw new Error('Unsupported original world TMP evaluator');
      } else if (trail) {
        const renderer = this.nodes.get(evaluator.nodePath)?.renderers?.find(renderer => renderer.id === evaluator.targetId);
        if (evaluator.targetPath !== evaluator.nodePath || !renderer?.trail || numeric(fields, 'Width') < 0 || flag(fields, 'RandomValue'))
          throw new Error(`Unsupported FXM trail binding ${evaluator.id}`);
      } else if (pathWalker) {
        const path = evaluator.pathSource && this.nodes.get(evaluator.pathSource.nodePath);
        const target = evaluator.targetPath && this.nodes.get(evaluator.targetPath);
        const points = evaluator.pathSource?.points;
        const detachedWorld = evaluator.pathSource?.detachedWorldTarget;
        const worldPlayer = detachedWorld && path && target && source.players.find(player =>
          player.memberIds.includes(evaluator.id) && player.fields.SimulationSpace === 0
          && target.path.startsWith(player.nodePath + '/') && !path.path.startsWith(player.nodePath + '/'));
        const parentSpace = path && target ? this.pathWalkerParentSpace(path, target) : undefined;
        if (!path || !target || path === target || !parentSpace
          || (detachedWorld && (!context.lifecycle || !worldPlayer || fields.ForwardSync !== 0))
          // Axis-aligned branches with equal XY scale preserve the path tangent angle.
          || (numeric(fields, 'ForwardSync') !== 0 && parentSpace.scale[0] !== parentSpace.scale[1])
          || flag(fields, 'RandomValue') || ![0, 1].includes(numeric(fields, 'ForwardSync'))
          || !points || points.length < 4 || (points.length - 1) % 3 !== 0
          || points.some(point => point.length !== 3 || !point.every(Number.isFinite)))
          throw new Error(`Unsupported FXM path binding ${evaluator.id}`);
      } else if (shaker) {
        if (multi || !evaluator.targetPath || !fields.PositionOrigin) throw new Error(`Unsupported source FXM Shaker target ${evaluator.id}`);
        for (const axis of ['x', 'y', 'z']) numeric(fields.PositionOrigin as CharacterFxmFields, axis);
        numeric(fields, 'Magnitude');
        numeric(fields, 'Frequency');
        flag(fields, 'Dimension3D');
      } else if (event) {
        if (!context.eventRandomValue || numeric(fields, 'Duration') !== 0) throw new Error('Original FXM Event random source and zero-duration Init contract required');
        numeric(fields, 'ProbFxEvent');
        this.persistentCalls.set(evaluator.id, this.eventCalls(evaluator));
      } else if (emit) {
        this.initializeParticleBursts(evaluator);
      } else if (particle) {
        const controller = context.particleControllers?.get(evaluator.id);
        if (!controller) throw new Error(`Original particle controller backend is unavailable: ${evaluator.id}`);
        controller.initialize();
      } else if (material) {
        if (evaluator.targetPath === null || !this.nodes.get(evaluator.targetPath)?.renderers?.some(renderer => renderer.id === evaluator.targetId)
          || flag(fields, 'UseInstanceMaterial')
          || !Array.isArray(fields.Properties) || fields.Properties.some((property, index, properties) => {
            if (!property.Enable) return false;
            const mode = property.Mode;
            if ((property.RandomValue && ![0, 1, 2, 5, 6, 9, 12, 17, 28].includes(mode))
              || ![0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 17, 18, 19, 20, 21, 26, 27, 28].includes(mode)
              || (mode === 28 && !evaluator.textureOverrides?.[String(property.PropertyName)])) return true;
            if (!flag(fields, 'AdditiveCurve') || (mode !== 4 && mode !== 6)) return false;
            const preceding = properties.slice(0, index).filter(previous => previous.Enable && previous.PropertyName === property.PropertyName);
            const base = preceding.at(-1)?.Mode;
            // Offset scroll keeps the scale from the vector already in the property block.
            const hasScrollBase = (base === 17 || base === 19) && preceding.at(-2)?.Mode === 2;
            const hasOffsetCurveBase = mode === 4 && base === 6 && preceding.at(-2)?.Mode === 2;
            return base !== 2 && !hasScrollBase && !hasOffsetCurveBase && !(mode === 6 && (base === 4 || base === 5));
          }))
          throw new Error(`Unsupported FXM material branch ${evaluator.id}`);
      } else if (sprite) {
        const rendererIds = multi ? evaluator.targetIds : [evaluator.targetId];
        if (!rendererIds || !targets.length || rendererIds.length !== targets.length
          || targets.some((path, index) => !path || !this.nodes.get(path)?.renderers?.some(renderer => renderer.id === rendererIds[index])))
          throw new Error('FXM sprite target has no matching source renderer');
        if (flag(fields, 'ShuffleArray') && evaluator.spriteIds?.length) {
          const seed = Array.from(evaluator.id).reduce((hash, char) => Math.imul(hash, 31) + char.charCodeAt(0) | 0, 0);
          // Native uses an independent System.Random per evaluator. Use a
          // stable seed for repeatable previews without changing Unity's RNG.
          this.spriteShuffles.set(evaluator.id, { sprites: [...evaluator.spriteIds], random: new CharacterSpineHitRandom(seed) });
        }
        const gradient = fields.MinMaxGradient as CharacterFxmFields;
        const mode = numeric(gradient, 'm_Mode');
        if (mode !== 0 && mode !== 1 && (evaluator.type !== 'NKC_FXM_SPRITE_PMA' || (mode !== 3 && mode !== 4)))
          throw new Error('Unsupported FXM sprite gradient mode');
        if (gradient.m_Mode === 0) for (const channel of ['r', 'g', 'b', 'a']) numeric(gradient.m_ColorMax as CharacterFxmFields, channel);
        if (evaluator.type === 'NKC_FXM_SPRITE') numeric(fields, 'Intensity');
      } else {
        if (evaluator.type === 'NKC_FXM_POSITION' && ![0, 1].includes(numeric(fields, 'Dimension'))
          || evaluator.type === 'NKC_FXM_SCALE' && ![0, 1, 2].includes(numeric(fields, 'Dimension'))) throw new Error('Unsupported FXM transform branch');
        if (evaluator.type === 'NKC_FXM_ROTATE' && numeric(fields, 'Space') !== 1) throw new Error('FXM Rotate needs local space');
        if (evaluator.type === 'NKC_FXM_TRANSLATE') {
          const dimension = numeric(fields, 'Dimension');
          const absolute = flag(fields, 'Absolutely'), separateAxes = flag(fields, 'SeparateAxes');
          // GetValue uses the same XY displacement in 3D with independent axes and a zero Z factor.
          const planar = dimension === 1 || (dimension === 0 && separateAxes && !flag(fields, 'RandomValue')
            && numeric(fields, 'FactorZ') === 0);
          if (!planar || numeric(fields, 'Space') !== 1 || (multi ? !targets.length || absolute : !evaluator.targetPath)
            || (!separateAxes && (multi || absolute || !context.attachedParentScale || context.lifecycle))
            || (absolute && !context.attachedParentScale && !context.lifecycle))
            throw new Error('FXM Translate needs a supported planar local target and its parent scale');
        }
        const fillsRandomTargetsOnInit = context.lifecycle && flag(fields, 'RandomValue');
        if (multi && flag(fields, 'UseMultiRandom') && (!Array.isArray(fields.RandomValues)
          || (!fillsRandomTargetsOnInit && fields.RandomValues.length < targets.length))) throw new Error('Source FXM RandomValues cannot cover its Targets');
        if (evaluator.type === 'NKC_FXM_POSITION' && !flag(fields, 'SeparateAxes') && numeric(fields, 'Dimension') !== 1)
          throw new Error('Unsupported directional FXM POSITION dimension');
        // SCALE.SetRandomValue(true) IL00DA-011A uses the same X/Y/Z Range
        // sequence as ROTATION; randomize() preserves all three source factors.
        // ROTATION.GetValue does not read Dimension. With SeparateAxes off it
        // preserves current local Euler X/Y and uses CurveX/FactorX for Z.
      }
      this.evaluators.set(evaluator.id, evaluator);
      this.states.set(evaluator.id, { playbackTime: 0, deltaTime: 0, isStarted: false, isCompleted: false,
        colorSeed: 0.5, currentIndex: 0, spriteIndex: null, ...(event ? { eventExecuted: false } : {}), factors: event || particle || emit || sprite || material || shaker || pathWalker || trail || text ? [0, 0, 0]
          : ['X', 'Y', 'Z'].map(axis => numeric(fields, `Factor${axis}`)) as CharacterFxmVec3,
        ...(!event && !particle && !emit && !sprite && !material && multi && flag(fields, 'UseMultiRandom')
          ? { targetFactors: (fields.RandomValues as CharacterFxmFields[]).map(value => ['x', 'y', 'z'].map(axis => numeric(value, axis)) as CharacterFxmVec3) } : {}) });
    }
    const eventRestarts = new Set([...this.persistentCalls.values()].flatMap(calls =>
      calls.flatMap(call => 'operation' in call && (call.operation === 'Restart' || call.operation === 'RestartAndActive') && call.player ? [call.player.id] : [])));
    for (const player of source.players) {
      const fields = player.fields;
      const duration = numeric(fields, 'Duration');
      const instantEvent = duration === 0 && !flag(fields, 'Loop') && player.memberIds.length > 0
        && player.memberIds.every(id => {
          const evaluator = this.evaluators.get(id)!;
          const instantPosition = context.externalRestartPaths?.includes(player.nodePath)
            && evaluator.type === 'NKC_FXM_POSITION' && evaluator.fields.Duration === 0 && evaluator.fields.ResetMode === 2;
          const instantPooledTransform = evaluator.fields.Duration === 0
            && ((evaluator.type === 'NKC_FXM_POSITION' || evaluator.type === 'NKC_FXM_ROTATION') && evaluator.fields.ResetMode === 2
              || evaluator.type === 'NKC_FXM_SCALE' && evaluator.fields.ResetMode === 1)
            && player.memberIds.some(member => {
              const calls = this.persistentCalls.get(member);
              if (calls?.length !== 2) return false;
              const [rate, restart] = calls;
              return 'timeScalePlayer' in rate && 'operation' in restart && restart.operation === 'Restart'
                && restart.player?.id === rate.timeScalePlayer && restart.player?.nodePath === evaluator.targetPath;
            });
          return evaluator.fields.StartTime === 0
            && (this.persistentCalls.has(id) || context.particleControllers?.has(id) || instantPosition || instantPooledTransform);
        });
      if ((flag(fields, 'AutoDisable') && (context.lifecycle || flag(fields, 'Loop'))) || (!flag(fields, 'AutoStart') && !eventRestarts.has(player.id)
        && !player.dormant
        && !context.externalRestartPaths?.includes(player.nodePath)
        && !source.effectDelays?.some(delay => delay.source.sequence.some(cue =>
          (cue.type === 3 || cue.type === 4 || cue.type === 8)
          && (cue.target === player.nodePath || cue.restartTargets?.includes(player.nodePath))))
        && !source.randomRestartEvents?.some(event => event.choices.some(choice => choice.targetPath === player.nodePath))
        && !source.restartEvents?.some(event => event.targetPath === player.nodePath
          && !event.onDisable && (event.operation === undefined || event.operation === 'play' || event.operation === 'restart-if-stopped')))
        || numeric(fields, 'TimeMode') !== 0 || ![0, 1].includes(numeric(fields, 'SimulationSpace'))
        || numeric(fields, 'SimulationSpace') === 0 && !player.dormant && !context.lifecycle && !context.fixedWorldOrigin
          && player.id !== context.detachedVisual?.playerId
        || ![0, 1].includes(numeric(fields, 'RandomMode')) || (duration <= 0 && !instantEvent)) throw new Error(`Unsupported FXM player branch ${player.id}`);
      if (!this.nodes.has(player.nodePath) || player.memberIds.some(id => !this.evaluators.has(id))) throw new Error(`Missing FXM player members ${player.id}`);
      this.playerStates.set(player.id, { playbackTime: 0, isPlaying: false, onUpdate: false, isStopped: false,
        init: !context.lifecycle, lastUpdateTime: 0, waitTime: 0, wait: false });
    }
    for (const delay of context.lifecycle ? [] : source.effectDelays ?? []) {
      const playback = new CharacterSpineEffectDelay(delay.source, {
        isActive: path => this.nodeActiveSelf(path),
        setActive: (path, active) => this.setDelayedActivation(path, active),
        disableHost: () => this.setDelayedActivation(delay.nodePath, false),
        restart: (path, onlyIfStopped) => {
          if (!this.isActive(path)) return;
          const player = source.players.find(value => value.nodePath === path);
          if (player) this.restartPlayer(player.id, onlyIfStopped);
          else this.effectDelays.get(path)!.restart();
        },
        play: path => {
          const player = source.players.find(value => value.nodePath === path);
          if (player) this.playPlayer(this.playerStates.get(player.id)!);
          else this.effectDelays.get(path)!.play();
        },
        stop: path => {
          const player = source.players.find(value => value.nodePath === path);
          if (player) this.stopPlayer(player);
          else this.effectDelays.get(path)!.stop();
        },
      });
      playback.init();
      this.effectDelays.set(delay.nodePath, playback);
    }
    if (context.lifecycle || context.detachedVisual) {
      const addChain = (path: string) => {
        const visited = new Set<string>();
        for (let next: string | null = path; next !== null;) {
          if (visited.has(next)) throw new Error('Cyclic explicit World ancestry');
          visited.add(next); const node = this.nodes.get(next);
          if (!node) throw new Error(`Missing explicit World transform ${next}`);
          this.worldPaths.add(next); next = node.parentPath;
        }
      };
      const worldPlayers = source.players.filter(player => numeric(player.fields, 'SimulationSpace') === 0
        && (context.lifecycle || context.detachedVisual?.playerId === player.id));
      for (const player of worldPlayers) addChain(player.nodePath);
      for (const delay of source.effectDelays ?? []) for (const cue of delay.source.sequence) {
        if (cue.type !== 6) continue;
        const node = this.nodes.get(cue.target);
        if (!context.lifecycle || !node?.parentPath || this.delayedWorldTransforms.has(node.path))
          throw new Error('Missing original delayed world transform');
        addChain(node.path);
        this.delayedWorldTransforms.set(node.path, { ...node });
      }
      const worldParent = context.lifecycle?.worldParentPath ?? null;
      if (worldParent !== null) addChain(worldParent);
      this.worldGraph = new CharacterSpineEffectTransform([...this.worldPaths].map(path => {
        const node = this.nodes.get(path)!;
        return { id: path, parent: node.parentPath, position: node.localPosition, rotation: node.localRotation, scale: node.localScale, active: node.activeSelf };
      }), path => { this.writeWorldNode(path); context.lifecycle?.onHierarchyChanged?.(); });
      for (const player of worldPlayers) {
        const binding = new CharacterSpineEffectWorldBinding(this.worldGraph, player.nodePath, worldParent);
        this.worldBindings.set(player.id, binding);
        if (context.detachedVisual) binding.captureTransform();
      }
    }
    if (!Array.isArray(source.animators as unknown) || ![1, 2].includes(context.animatorSyncAdjustTimeScale)) throw new Error('Original Animator bindings and explicit sync quality context are required');
    this.animators = [...source.animators];
    for (const animator of source.animators) {
      if (!this.nodes.has(animator.nodePath) || !animator.layers.length
        || animator.layers.some(layer => !(layer.length > 0) || !Number.isFinite(layer.speed) || layer.speed <= 0
          || (layer.speed !== 1 && animator.syncGroups.some(group => group.layer === layer.layer)))
        || animator.activeTracks.some(track => !this.nodes.has(track.targetPath)
          || (track.loopTime && !animator.layers.some(layer => layer.layer === track.layer && layer.loop))
          || !track.keys.length || track.keys.some(key => key.value !== 0 && key.value !== 1))) throw new Error('Unsupported source hit Animator branch');
      const curves = [...animator.colorTracks ?? [], ...animator.rendererTracks ?? [], ...animator.scaleTracks ?? [], ...animator.positionTracks ?? [],
        ...animator.eulerTracks ?? [], ...animator.spriteAlphaTracks ?? [], ...animator.rotationSpeedTracks ?? []]
        .map(track => ({ track, layers: animator.layers }));
      if (animator.automaticBaseEnd && (source.animators.length !== 1
        || !animator.baseStates?.BASE || !animator.baseStates.BASE_END
        || animator.baseStates.BASE.layer.loop || animator.baseStates.BASE_END.layer.loop
        || animator.baseStates.BASE.layer.fullPathHash === animator.baseStates.BASE_END.layer.fullPathHash))
        throw new Error('Invalid source Animator BASE exit transition');
      for (const state of Object.values(animator.baseStates ?? {})) {
        const stateCurves = [...state.positionTracks ?? [], ...state.scaleTracks ?? [], ...state.colorTracks ?? [],
          ...state.eulerTracks ?? [], ...state.spriteAlphaTracks ?? [], ...state.rotationSpeedTracks ?? []];
        if (state.layer.layer !== 0 || !animator.layers.some(layer => layer.layer === 0)
          || !(state.layer.length > 0) || !Number.isFinite(state.layer.length) || state.layer.speed !== 1
          || animator.syncGroups.some(group => group.layer === 0)
          || stateCurves.some(track => track.layer !== 0 || track.stopTime !== state.layer.length || track.loopTime !== state.layer.loop)
          || state.activeTracks.some(track => track.layer !== 0 || !this.nodes.has(track.targetPath)
            || track.stopTime !== state.layer.length || track.loopTime !== state.layer.loop || track.keys[0]?.time !== 0
            || track.keys.some((key, index) => !Number.isFinite(key.time) || key.time > track.stopTime
              || (index > 0 && key.time <= track.keys[index - 1].time) || (key.value !== 0 && key.value !== 1))))
          throw new Error('Invalid source Animator base state');
        for (const track of stateCurves) curves.push({ track, layers: [state.layer] });
      }
      for (const { track, layers } of curves) {
        const target = this.nodes.get(track.targetPath);
        const evaluator = 'evaluatorId' in track ? this.evaluators.get(track.evaluatorId) : null;
        if (!target || ('rendererId' in track && !target.renderers?.some(renderer => renderer.id === track.rendererId))
          || ('channel' in track && ![0, 1, 2, 3].includes(track.channel))
          || ('property' in track && (track.property === 'enabled'
            ? track.keys.some(key => (key.value !== 0 && key.value !== 1) || key.coefficients.some(Boolean))
            : !/^_[a-zA-Z0-9_]+$/.test(track.property)))
          || ('vector' in track && track.vector && (![0, 1, 2, 3].includes(track.vector.component)
            || track.vector.source.length !== 4 || !track.vector.source.every(Number.isFinite)))
          || ('evaluatorId' in track && (evaluator?.nodePath !== track.targetPath
            || (evaluator.type !== 'NKC_FXM_SPRITE_PMA' && evaluator.type !== 'NKC_FXM_ROTATE')))
          || ('axis' in track && (!Number.isInteger(track.axis) || track.axis < 0 || track.axis > 2))
          || !layers.some(layer => layer.layer === track.layer && (!track.loopTime || layer.loop))
          || !Number.isFinite(track.stopTime) || track.stopTime <= 0
          || track.keys[0]?.time !== 0 || track.keys.some((key, index) => !Number.isFinite(key.time)
            || key.time > track.stopTime || (index > 0 && key.time <= track.keys[index - 1].time)
            || key.coefficients.length !== 3 || ![key.value, ...key.coefficients].every(Number.isFinite)))
          throw new Error('Invalid source Animator curve');
        if (track.sections && (track.sections[0]?.start !== 0 || track.sections.some((section, index, sections) =>
          ![section.start, section.length, section.speed, section.blendIn].every(Number.isFinite)
          || section.start > track.stopTime || section.length < 0 || section.speed <= 0 || section.blendIn < 0
          || (section.loop && section.length === 0) || (index > 0 && section.start <= sections[index - 1].start)
          || section.keys[0]?.time !== 0 || section.keys.some((key, i) =>
            ![key.time, key.value, ...key.coefficients].every(Number.isFinite)
            || key.coefficients.length !== 3 || key.time > section.length || (i > 0 && key.time <= section.keys[i - 1].time)))))
          throw new Error('Invalid source Animator curve section');
      }
      for (const group of animator.syncGroups) {
        if (group.particlePaths?.some(path => !this.nodes.has(path) || !context.syncParticleSpeed))
          throw new Error('Missing source Animator particle sync target');
        for (const id of group.playerIds) {
          if (!this.playerStates.has(id) || this.syncedPlayers.has(id)) throw new Error('Missing/duplicate source Animator sync player');
          this.syncedPlayers.add(id);
        }
        for (const path of group.delayPaths ?? []) {
          const delay = this.effectDelays.get(path);
          if (!delay || delay.snapshot().useGameUpdate) throw new Error('Missing/duplicate source Animator sync delay');
          delay.setUseGameUpdate(true);
        }
      }
      this.animatorStates.set(animator.id, animator.layers.map(layer => ({ layer: layer.layer, normalizedTime: 0, syncCurrent: 0 })));
    }
  }

  /** Native state after OnEnable's Invoke(Restart,0), before the first positive Update. */
  restart(activeOverrides: Readonly<Record<string, boolean>>, activationFrameDelta: number, playedLayer?: { animatorId: string; layer: number }): CharacterFxmFrame {
    if (this.context.lifecycle) throw new Error('Explicit lifecycle must dispatch native initialization and delayed Restart separately');
    if (!Number.isFinite(activationFrameDelta) || activationFrameDelta < 0) throw new Error('Explicit original Animator activation-frame delta is required');
    if (playedLayer) this.resetAnimatorLayer(playedLayer.animatorId, playedLayer.layer);
    this.restartCount++;
    this.executedRandomRestarts.clear();
    for (const node of this.source.nodes) this.nodes.get(node.path)!.activeSelf = node.activeSelf;
    for (const [path, active] of Object.entries(activeOverrides)) {
      const node = this.nodes.get(path);
      if (!node) throw new Error(`Missing RandomActivater node ${path}`);
      node.activeSelf = active;
    }
    for (const animator of this.animators) {
      for (const layer of animator.layers) {
        const state = this.animatorStates.get(animator.id)!.find(value => value.layer === layer.layer)!;
        // Native Animator.Play(name,-1,0) keeps its selected layer at zero during
        // the immediate Update(.001); other layers advance. Original Anim2D oracle.
        state.normalizedTime = playedLayer?.animatorId === animator.id && playedLayer.layer === layer.layer
          ? 0 : f(f(f(activationFrameDelta) * f(layer.speed)) / f(layer.length));
        // OnStateEnter stores normalizedTime itself, before the delayed FXM Restart.
        state.syncCurrent = state.normalizedTime;
      }
      this.writeAnimatorTracks(animator, false);
    }
    for (const player of this.source.players) {
      const state = this.playerStates.get(player.id)!;
      const active = flag(player.fields, 'm_Enabled') && flag(player.fields, 'AutoStart') && this.isActive(player.nodePath);
      state.playbackTime = 0; state.isPlaying = state.onUpdate = active;
      if (!active) continue;
      this.restartPlayer(player.id);
    }
    for (const [path, delay] of this.effectDelays) {
      delay.onDisable();
      if (this.isActive(path)) delay.onEnable();
    }
    this.applyActivationEvents();
    return this.snapshot();
  }

  advance(delta: number, externalTimeScale = 1, animatorSpeed = 1): CharacterFxmFrame {
    this.advancePlayers(delta, externalTimeScale);
    return this.advanceAnimators(delta, animatorSpeed);
  }

  private advanceRandomRestarts(): void {
    const random = this.context.eventRandomValue;
    for (const { nodePath, choices } of this.source.randomRestartEvents ?? []) {
      if (!this.isActive(nodePath)) {
        this.executedRandomRestarts.delete(nodePath);
        continue;
      }
      if (this.executedRandomRestarts.has(nodePath)) continue;
      if (!random) throw new Error('Missing random source for FXM restart event');
      // RandomExecuter.Choose uses one weighted draw, then FX_EVENT.HandleEvent draws again.
      const chosen = chooseWeighted(choices, random());
      if (random() < chosen.probability) {
        const player = this.source.players.find(item => item.nodePath === chosen.targetPath);
        if (player) this.restartPlayer(player.id);
        else this.effectDelays.get(chosen.targetPath)!.restart();
      }
      this.executedRandomRestarts.add(nodePath);
    }
  }

  /** Manual NKCASEffect Animator updates and MonoBehaviour FXM updates are separate phases. */
  advancePlayers(delta: number, externalTimeScale = 1): CharacterFxmFrame {
    if (!Number.isFinite(delta) || delta < 0 || !Number.isFinite(externalTimeScale) || externalTimeScale < 0) throw new Error('Invalid source FXM frame delta/scale');
    const sourceDelta = f(Math.min(f(delta), this.context.maximumParticleDeltaTime));
    for (const [path, delay] of this.effectDelays) {
      if (this.isActive(path)) delay.update(sourceDelta, externalTimeScale);
      else delay.onDisable();
    }
    this.advanceRandomRestarts();
    for (const player of this.source.players) {
      if (this.syncedPlayers.has(player.id)) continue;
      if (!this.isActive(player.nodePath) || !flag(player.fields, 'm_Enabled')) continue;
      const dt = f(f(sourceDelta * this.playerTimeScale(player)) * f(externalTimeScale));
      this.updatePlayer(player, dt);
    }
    if (this.context.detachedVisual) {
      const { playerId } = this.context.detachedVisual;
      const state = this.playerStates.get(playerId)!;
      const player = this.source.players.find(player => player.id === playerId)!;
      this.syncWorldGraph();
      this.worldBindings.get(playerId)!.lateUpdate(state.isStopped, state.onUpdate);
      this.writeWorldNode(player.nodePath);
    }
    return this.snapshot();
  }

  /** Advance already-running visual tracks when an Animator phase alias retains a source ribbon. */
  advanceTrailPlayers(delta: number, externalTimeScale: number, evaluatorIds: ReadonlySet<string>, animatorSpeed?: number): CharacterFxmFrame {
    if (animatorSpeed !== undefined && this.syncedPlayers.size)
      this.advanceAnimators(delta, animatorSpeed, delta, undefined, evaluatorIds);
    const sourceDelta = f(Math.min(f(delta), this.context.maximumParticleDeltaTime));
    for (const player of this.source.players) {
      if (this.syncedPlayers.has(player.id) || this.worldBindings.has(player.id) || !this.isActive(player.nodePath)) continue;
      const memberIds = player.memberIds.filter(id => evaluatorIds.has(id));
      if (!memberIds.length) continue;
      const dt = f(f(sourceDelta * this.playerTimeScale(player)) * f(externalTimeScale));
      this.updatePlayer({ ...player, memberIds }, dt);
    }
    return this.snapshot();
  }

  setTranslationRootScale(scale: number): void {
    if (!Number.isFinite(scale)) throw new Error('Invalid FXM Translate root scale');
    this.translationRootScale = Math.abs(scale);
  }

  private translationScales(target: CharacterFxmNode, absolute: boolean, multi: boolean, separateAxes: boolean): readonly [number, number] {
    if (multi) {
      // Relative self-space translation multiplies by lossyScale before
      // Unity converts world displacement back to local position. With an
      // unrotated target and uniform XY ancestors, only target scale remains.
      for (let path = target.parentPath; path;) {
        const parent = this.nodes.get(path)!;
        const [x, y, z, w] = parent.localRotation;
        const [sx, sy] = parent.localScale;
        const planarHalfTurn = !z && Math.abs(w) <= 1e-7 && (!x || !y);
        const preservesXY = (!x && !y) || (!z && !w) || planarHalfTurn;
        if (!preservesXY || sx <= 0 || Math.abs(sx - sy) > 1e-6 * sx)
          throw new Error('FXM Translate with multiple targets needs uniform planar ancestors');
        path = parent.parentPath;
      }
      const [sx, sy] = target.localScale;
      if (sx <= 0 || sy <= 0) throw new Error('FXM Translate needs positive target scale');
      return [sx, sy];
    }
    const attached = this.context.attachedParentScale;
    // World players already include the detached hierarchy's scale.
    const outerScale = this.context.lifecycle ? 1 : this.translationRootScale;
    let [x, y] = attached ?? [outerScale, outerScale];
    let rotatedBelow = target.localRotation[2] !== 0;
    for (let path = target.parentPath; path;) {
      const parent = this.nodes.get(path)!;
      const [sx, sy] = parent.localScale;
      const [rx, ry, rz, rw] = parent.localRotation;
      // A relative half-turn about an axis in the XY plane preserves that plane.
      const planarFlip = !absolute && Math.abs(rz) <= 1e-7 && Math.abs(rw) <= 1e-7;
      if (((rx || ry) && !planarFlip) || !(sx > 0 && sy > 0) || (rotatedBelow && sx !== sy))
        throw new Error('FXM Translate needs perpendicular planar parent axes');
      x *= sx;
      y *= sy;
      rotatedBelow ||= rz !== 0;
      path = parent.parentPath;
    }
    if (!(x > 0 && y > 0) || (rotatedBelow && attached && attached[0] !== attached[1]))
      throw new Error('Invalid FXM Translate parent scale');
    if (!separateAxes && rotatedBelow) throw new Error('Directional FXM Translate requires an axis-aligned hierarchy');
    // Relative Translate multiplies by lossyScale in world space. Conversion
    // back to the parent's local space cancels the scale above the target.
    return absolute ? [1 / x, 1 / y] : [Math.abs(target.localScale[0]), Math.abs(target.localScale[1])];
  }

  /** NKC_FX_UPDATE_SYNC_SMB -> PLAYER.UpdateInternal with game-update enabled:
   * supplied game delta,
   * TimeScale only, without the MonoBehaviour particle-delta cap. */
  advanceGamePlayer(playerId: string, delta: number): void {
    if (!Number.isFinite(delta) || delta < 0) throw new Error('Invalid original FXM game delta');
    const player = this.source.players.find(value => value.id === playerId);
    if (!player) throw new Error('Missing original FXM game-update player');
    this.updatePlayer(player, f(f(delta) * this.playerTimeScale(player)));
  }

  private playerTimeScale(player: CharacterFxmPlayer): number {
    return this.playerTimeScales.get(player.id) ?? numeric(player.fields, 'TimeScale');
  }

  private pathWalkerParentSpace(path: CharacterFxmNode, target: CharacterFxmNode) {
    type ParentSpace = { origin: CharacterFxmVec3; scale: CharacterFxmVec3 };
    if (path.parentPath === target.parentPath) return { origin: [0, 0, 0], scale: [1, 1, 1] } as ParentSpace;
    // Target.position is a world-space write. Combine each axis-aligned branch up to its common ancestor,
    // then remove the target parent's translation and scale to obtain the equivalent local write.
    const spaces = (node: CharacterFxmNode) => {
      const ancestors = new Map<string, ParentSpace>();
      let origin: CharacterFxmVec3 = [0, 0, 0], scale: CharacterFxmVec3 = [1, 1, 1];
      for (let parent = node.parentPath; parent;) {
        ancestors.set(parent, { origin, scale });
        const group = this.nodes.get(parent)!;
        if (group.rigBone || group.scaleSourcePath || group.positionSourcePath || group.transformConstraint || group.casterAnchor
          || group.localRotation.some((value, axis) => value !== (axis === 3 ? 1 : 0))
          || group.localScale.some(value => !Number.isFinite(value) || value <= 0)) break;
        origin = origin.map((value, axis) => f(f(value * group.localScale[axis]) + group.localPosition[axis])) as CharacterFxmVec3;
        scale = scale.map((value, axis) => f(value * group.localScale[axis])) as CharacterFxmVec3;
        if (scale.some(value => !Number.isFinite(value) || value <= 0)) break;
        parent = group.parentPath;
      }
      return ancestors;
    };
    const targetSpaces = spaces(target);
    for (const [ancestor, pathSpace] of spaces(path)) {
      const targetSpace = targetSpaces.get(ancestor);
      if (targetSpace) return {
        origin: pathSpace.origin.map((value, axis) => f(f(value - targetSpace.origin[axis]) / targetSpace.scale[axis])) as CharacterFxmVec3,
        scale: pathSpace.scale.map((value, axis) => f(value / targetSpace.scale[axis])) as CharacterFxmVec3,
      };
    }
    return undefined;
  }

  restartDelay(path: string, onlyIfStopped = false): void {
    const delay = this.effectDelays.get(path);
    if (!delay) throw new Error('Missing original FXM restart delay');
    delay.restart(onlyIfStopped ? true : undefined);
  }

  restartPlayer(playerId: string, onlyIfStopped = false): void {
    const player = this.source.players.find(value => value.id === playerId);
    if (!player) throw new Error('Missing original FXM restart player');
    const state = this.playerStates.get(playerId)!;
    if (onlyIfStopped && state.onUpdate) return;
    // Restart calls SetEvaluaterState before clearing time and Play.
    for (const id of player.memberIds) {
      const evaluator = this.evaluators.get(id)!;
      if (flag(evaluator.fields, 'm_Enabled')) this.randomize(evaluator);
      this.resetEvaluator(evaluator);
    }
    state.playbackTime = state.lastUpdateTime = state.waitTime = 0;
    this.playPlayer(state);
  }

  private playPlayer(state: PlayerState): void {
    state.isPlaying = state.onUpdate = true; state.isStopped = state.wait = false;
  }

  /** Native Awake -> Init; this does not schedule or execute OnEnable/Restart. */
  initializePlayer(playerId: string): void {
    if (!this.context.lifecycle) throw new Error('Explicit FXM lifecycle context is required');
    const player = this.source.players.find(value => value.id === playerId);
    if (!player) throw new Error('Missing original initialization player');
    const state = this.playerStates.get(playerId)!;
    state.isPlaying = false; state.isStopped = true;
    const binding = this.worldBindings.get(playerId);
    if (binding) { this.syncWorldGraph(); binding.captureTransform(); }
    // Evaluator state starts from the source serialized fields. Original Init
    // type-specific field writes are applied below before any delayed Restart.
    for (const id of player.memberIds) this.initializeEvaluator(this.evaluators.get(id)!);
    state.init = true;
  }

  updateNativePlayer(playerId: string, delta: number, externalTimeScale: number): void {
    if (!this.context.lifecycle || ![delta, externalTimeScale].every(value => Number.isFinite(value) && value >= 0)) throw new Error('Explicit native FXM clock is required');
    const player = this.source.players.find(value => value.id === playerId);
    if (!player) throw new Error('Missing original update player');
    const sourceDelta = f(Math.min(f(delta), this.context.maximumParticleDeltaTime));
    this.updatePlayer(player, f(sourceDelta * this.playerTimeScale(player) * f(externalTimeScale)));
  }

  lateUpdatePlayer(playerId: string, delta: number): void {
    if (!this.context.lifecycle || !Number.isFinite(delta) || delta < 0) throw new Error('Explicit native LateUpdate delta is required');
    const player = this.source.players.find(value => value.id === playerId);
    if (!player) throw new Error('Missing original LateUpdate player');
    const state = this.playerStates.get(playerId)!, binding = this.worldBindings.get(playerId);
    if (binding) { this.syncWorldGraph(); binding.lateUpdate(state.isStopped, state.onUpdate); this.writeWorldNode(player.nodePath); }
    if (!state.isPlaying) return;
    if (state.lastUpdateTime < state.playbackTime) {
      state.wait = false; state.waitTime = 0; state.lastUpdateTime = state.playbackTime;
    } else if (!state.wait && state.lastUpdateTime === state.playbackTime) state.waitTime = f(state.waitTime + f(delta));
    if (!state.wait && f(delta) < state.waitTime) { this.updateEvaluators(player, 0); state.wait = true; }
  }

  disablePlayer(playerId: string): void {
    const player = this.source.players.find(value => value.id === playerId);
    if (!this.context.lifecycle || !player) throw new Error('Explicit original OnDisable player is required');
    if (this.playerStates.get(playerId)!.init) this.stopPlayer(player);
  }

  stopTargets(ids: readonly string[], onlyIfRunning = false): string[] {
    const stopped: string[] = [];
    for (const id of ids) {
      const player = this.source.players.find(candidate => candidate.id === id);
      const stopParticles = this.context.particleStopTargets?.get(id);
      if (player) {
        if (onlyIfRunning && !this.playerStates.get(id)!.onUpdate) continue;
        this.stopPlayer(player);
      } else if (stopParticles) {
        // A ParticleSystem Stop callback lets previously emitted particles finish.
        stopParticles();
      } else {
        const delay = this.source.effectDelays?.find(candidate => candidate.id === id);
        const playback = delay && this.effectDelays.get(delay.nodePath);
        if (!playback) throw new Error(`Missing source Stop target: ${id}`);
        if (onlyIfRunning && !playback.snapshot().onUpdate) continue;
        playback.stop();
      }
      stopped.push(id);
    }
    return stopped;
  }

  setNodeActive(path: string, active: boolean): void {
    if (!this.context.lifecycle || !this.nodes.has(path) || typeof active !== 'boolean') throw new Error('Explicit source activation binding is required');
    this.nodes.get(path)!.activeSelf = active;
  }
  nodeActive(path: string): boolean {
    if (!this.nodes.has(path)) throw new Error('Missing source activation node');
    return this.isActive(path);
  }
  nodeActiveSelf(path: string): boolean {
    const node = this.nodes.get(path);
    if (!node) throw new Error('Missing source activation node');
    return node.activeSelf;
  }

  setNodePose(path: string, pose: { position?: CharacterFxmVec3; rotation?: CharacterFxmVec4; scale?: CharacterFxmVec3 }): void {
    const node = this.nodes.get(path);
    if (!this.context.lifecycle || !node) throw new Error('Explicit source pose binding is required');
    if (Object.values(pose).flat().some(value => !Number.isFinite(f(value)))) throw new Error('Invalid source pose value');
    if (pose.position) this.writeNodeVector(node, 'localPosition', pose.position.map(f) as CharacterFxmVec3);
    if (pose.rotation) this.writeNodeVector(node, 'localRotation', pose.rotation.map(f) as CharacterFxmVec4);
    if (pose.scale) this.writeNodeVector(node, 'localScale', pose.scale.map(f) as CharacterFxmVec3);
  }
  nodeChanged(path: string): boolean {
    if (!this.nodes.has(path)) throw new Error('Missing original Transform');
    return this.changedNodes.has(path);
  }
  setNodeChanged(path: string, value: boolean): void {
    if (!this.nodes.has(path)) throw new Error('Missing original Transform');
    if (value) this.changedNodes.add(path); else this.changedNodes.delete(path);
  }
  nodeTransform(path: string) {
    const rotations: CharacterFxmVec4[] = [], visited = new Set<string>();
    for (let next: string | null = path; next !== null;) {
      const node = this.nodes.get(next);
      if (!node || visited.has(next)) throw new Error('Missing/cyclic original Transform');
      visited.add(next); rotations.push(node.localRotation); next = node.parentPath;
    }
    const node = this.nodes.get(path)!;
    return { parent: node.parentPath, localPosition: [...node.localPosition], worldRotation: characterEffectWorldQuaternion(rotations) };
  }
  private markNodeChanged(path: string): void {
    this.changedNodes.add(path);
    for (const child of this.childNodes.get(path) ?? []) this.markNodeChanged(child);
  }
  private writeNodeVector<K extends 'localPosition' | 'localRotation' | 'localScale'>(node: CharacterFxmNode, key: K, next: CharacterFxmNode[K]): void {
    if (next.some((value, axis) => value !== node[key][axis])) this.markNodeChanged(node.path);
    node[key] = next;
  }

  setDetachedVisualRoot(position: CharacterFxmVec3, rotation: CharacterFxmVec4, scale: CharacterFxmVec3): void {
    this.detachedVisualRoot = { position, rotation, scale };
  }

  setDelayedWorldParent(path: string, detach: boolean): void {
    const original = this.delayedWorldTransforms.get(path);
    if (!original || !this.worldGraph || !this.context.lifecycle) throw new Error('Missing original delayed world binding');
    this.syncWorldGraph();
    this.worldGraph.setParent(path, detach ? this.context.lifecycle.worldParentPath : original.parentPath);
    if (!detach) {
      this.worldGraph.setPosition(path, original.localPosition);
      this.worldGraph.setRotation(path, original.localRotation);
      this.worldGraph.setScale(path, original.localScale);
      this.writeWorldNode(path);
    }
  }

  private syncWorldGraph(): void {
    for (const path of this.worldPaths) {
      const node = this.nodes.get(path)!;
      const placed = path === this.context.detachedVisual?.rootPath ? this.detachedVisualRoot : undefined;
      this.worldGraph!.setPosition(path, placed?.position ?? node.localPosition);
      this.worldGraph!.setRotation(path, placed?.rotation ?? node.localRotation);
      this.worldGraph!.setScale(path, placed?.scale ?? node.localScale); this.worldGraph!.setActive(path, node.activeSelf);
    }
  }
  private writeWorldNode(path: string): void {
    const pose = this.worldGraph!.snapshot(path), node = this.nodes.get(path)!;
    if (node.parentPath !== pose.parent) {
      this.childNodes.get(node.parentPath)!.delete(path);
      if (!this.childNodes.has(pose.parent)) this.childNodes.set(pose.parent, new Set());
      this.childNodes.get(pose.parent)!.add(path); node.parentPath = pose.parent; this.markNodeChanged(path);
    }
    this.writeNodeVector(node, 'localPosition', pose.localPosition as CharacterFxmVec3);
    this.writeNodeVector(node, 'localRotation', pose.localRotation as CharacterFxmVec4);
    this.writeNodeVector(node, 'localScale', pose.localScale as CharacterFxmVec3);
  }

  private initializeEvaluator(evaluator: CharacterFxmEvaluator): void {
    if (evaluator.type === 'NKC_FXM_SHAKER') {
      this.shakers.set(evaluator.id, { offset: this.shakeRandom(evaluator, 2), axes: [], scroll: 0 });
      this.initializedEvaluators.add(evaluator.id);
      return;
    }
    // TRANSFORM.Init validates its target bindings without resetting playback.
    const sprite = evaluator.type === 'NKC_FXM_SPRITE' || evaluator.type === 'NKC_FXM_SPRITE_PMA';
    if (sprite || evaluator.type === 'NKC_FXM_TMPRO' || evaluator.type === 'NKC_FXM_MATERIAL' || evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER'
      || evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT'
      || evaluator.type === 'NKC_FXM_EVENT' || evaluator.type === 'NKC_FXM_PATH_WALKER') {
      this.initializedEvaluators.add(evaluator.id);
      return;
    }
    const multi = flag(evaluator.fields, 'UseMultiTargets');
    const hasTargets = multi
      ? Boolean(evaluator.targetPaths?.length && evaluator.targetPaths.every(path => path !== null))
      : evaluator.targetPath !== null;
    if (!['NKC_FXM_POSITION', 'NKC_FXM_ROTATION', 'NKC_FXM_ROTATE', 'NKC_FXM_SCALE', 'NKC_FXM_TRANSLATE'].includes(evaluator.type) || !hasTargets)
      throw new Error('Unverified explicit evaluator Init branch');
    const state = this.states.get(evaluator.id)!;
    // Native Init allocates one zero vector per target when RandomValues has a different length.
    if (multi && state.targetFactors && flag(evaluator.fields, 'RandomValue')
      && state.targetFactors.length !== evaluator.targetPaths!.length) {
      state.targetFactors = evaluator.targetPaths!.map(() => [0, 0, 0]);
    }
    this.initializedEvaluators.add(evaluator.id);
  }

  /** Caller supplies Time.deltaTime separately for an explicit Animator.Update(.001) call. */
  advanceAnimators(delta: number, animatorSpeed = 1, unityFrameDelta = delta, playedLayer?: { animatorId: string; layer: number },
    trailEvaluators?: ReadonlySet<string>): CharacterFxmFrame {
    if (![delta, animatorSpeed, unityFrameDelta].every(value => Number.isFinite(value) && value >= 0) || animatorSpeed === 0) throw new Error('Invalid or unaudited source Animator delta/speed');
    if (playedLayer) this.resetAnimatorLayer(playedLayer.animatorId, playedLayer.layer);
    for (const [index, original] of this.animators.entries()) {
      let animator = original;
      if (!this.isActive(animator.nodePath)) continue;
      const states = this.animatorStates.get(animator.id)!;
      for (const layer of animator.layers) {
        const state = states.find(value => value.layer === layer.layer)!;
        if (playedLayer?.animatorId !== animator.id || playedLayer.layer !== layer.layer)
          state.normalizedTime = f(state.normalizedTime + f(f(f(f(delta) * f(animatorSpeed)) * f(layer.speed)) / f(layer.length)));
      }
      if (animator.automaticBaseEnd && !trailEvaluators) {
        const base = animator.baseStates!.BASE.layer, end = animator.baseStates!.BASE_END.layer;
        const layer = animator.layers.find(value => value.layer === 0)!;
        const state = states.find(value => value.layer === 0)!;
        if (layer.fullPathHash === base.fullPathHash && state.normalizedTime >= 1) {
          const remaining = f(f(state.normalizedTime - 1) * base.length);
          this.selectAnimatorBaseState('BASE_END');
          animator = this.animators[index];
          state.normalizedTime = f(remaining / end.length);
        }
      }
      if (!trailEvaluators) this.writeAnimatorTracks(animator);
      for (const group of animator.syncGroups) {
        const state = states.find(value => value.layer === group.layer)!;
        const layer = animator.layers.find(value => value.layer === group.layer)!;
        // AnimatorStateInfo.length is the runtime duration (source length / speed),
        // confirmed by original NKCAnim2D speed1/speed2 native captures.
        const since = f(f(f(layer.length) / f(animatorSpeed)) * state.normalizedTime);
        // Original Mono OnStateUpdate JIT 0109..013C keeps sub/mul in
        // double precision (subsd, mulsd), rounding only at the float field
        // store. Rounding the subtraction early differs at speed 1.005.
        let dt = group.multiplyAnimatorSpeed
          ? f((since - state.syncCurrent) * f(animatorSpeed)) : f(since - state.syncCurrent);
        const estimated = f(f(unityFrameDelta) * this.context.animatorSyncAdjustTimeScale);
        if (Math.abs(f(estimated - dt)) > f(unityFrameDelta)) dt = estimated;
        state.syncCurrent = since;
        for (const path of trailEvaluators ? [] : group.delayPaths ?? []) {
          if (this.isActive(path)) this.effectDelays.get(path)!.updateInternal(dt);
        }
        for (const id of group.playerIds) {
          // SetUseGameUpdate(true): ExternalTimeScale is intentionally absent.
          // Original SMB checks gameObject.activeSelf, while a direct
          // UpdateInternal call itself has no active/enabled guard.
          const player = this.source.players.find(value => value.id === id)!;
          if (!this.nodes.get(player.nodePath)!.activeSelf) continue;
          if (trailEvaluators) {
            const memberIds = player.memberIds.filter(id => trailEvaluators.has(id));
            if (memberIds.length) this.updatePlayer({ ...player, memberIds }, f(f(dt) * this.playerTimeScale(player)));
          } else this.advanceGamePlayer(id, dt);
        }
        if (!trailEvaluators && group.particlePaths?.length) {
          const speedScale = f((group.multiplyAnimatorSpeed ? animatorSpeed : 1) * this.context.animatorSyncAdjustTimeScale);
          // The source sync flag consumes this speed on the particle update.
          for (const path of group.particlePaths) this.context.syncParticleSpeed!(path, speedScale);
        }
      }
    }
    return this.snapshot();
  }

  /** Exact single-state layer slice; source controller/name validation belongs to the scene catalog. */
  resetAnimatorLayer(animatorId: string, layer: number): void {
    const state = this.animatorStates.get(animatorId)?.find(value => value.layer === layer);
    if (!state) throw new Error('Missing source Animator layer');
    state.normalizedTime = 0;
    // The four source sync behaviours are on separate layers; resetting one with
    // a behaviour would need its actual OnStateEnter callback ordering.
    if (this.source.animators.find(value => value.id === animatorId)!.syncGroups.some(group => group.layer === layer)) throw new Error('Unsupported Animator state re-entry with sync behaviour');
  }

  selectAnimatorBaseState(name: string): boolean {
    const index = this.animators.findIndex(animator => animator.baseStates && Object.hasOwn(animator.baseStates, name));
    if (index < 0) return false;
    const animator = this.animators[index];
    const state = animator.baseStates![name];
    for (const track of animator.spriteAlphaTracks ?? []) {
      if (track.layer === 0) this.animatedSpriteAlpha.delete(track.evaluatorId);
    }
    for (const track of animator.rotationSpeedTracks ?? []) {
      if (track.layer === 0) this.animatedRotationSpeed.delete(track.evaluatorId);
    }
    this.animators[index] = { ...animator, activeTracks: [...state.activeTracks, ...animator.activeTracks.filter(track => track.layer !== 0)],
      positionTracks: [...state.positionTracks ?? [], ...animator.positionTracks?.filter(track => track.layer !== 0) ?? []],
      scaleTracks: [...state.scaleTracks ?? [], ...animator.scaleTracks?.filter(track => track.layer !== 0) ?? []],
      colorTracks: [...state.colorTracks ?? [], ...animator.colorTracks?.filter(track => track.layer !== 0) ?? []],
      eulerTracks: [...state.eulerTracks ?? [], ...animator.eulerTracks?.filter(track => track.layer !== 0) ?? []],
      spriteAlphaTracks: [...state.spriteAlphaTracks ?? [], ...animator.spriteAlphaTracks?.filter(track => track.layer !== 0) ?? []],
      rotationSpeedTracks: [...state.rotationSpeedTracks ?? [], ...animator.rotationSpeedTracks?.filter(track => track.layer !== 0) ?? []],
      layers: animator.layers.map(layer => layer.layer === 0 ? state.layer : layer) };
    this.resetAnimatorLayer(animator.id, 0);
    return true;
  }

  private updatePlayer(player: CharacterFxmPlayer, dt: number): void {
    const state = this.playerStates.get(player.id)!;
    if (!state.onUpdate || !state.init) return;
    const binding = this.worldBindings.get(player.id);
    if (binding) { this.syncWorldGraph(); binding.beforeUpdate(state.playbackTime); this.writeWorldNode(player.nodePath); }
    const duration = numeric(player.fields, 'Duration');
    const looping = flag(player.fields, 'Loop');
    const nextTime = f(state.playbackTime + dt);
    if (looping && nextTime > duration) {
      // ExecuteEvaluaterState(Loop), IL004E..009A: reset only flags.
      // Playback values/renderer outputs remain; resimulate redraws randomness.
      for (const id of player.memberIds) {
        const evaluator = this.evaluators.get(id)!, value = this.states.get(id)!;
        value.isStarted = value.isCompleted = false;
        if (flag(evaluator.fields, 'Resimulate') && flag(evaluator.fields, 'm_Enabled')) this.randomize(evaluator);
      }
    }
    state.playbackTime = looping ? repeat(nextTime, duration) : clamp(nextTime, 0, duration);
    if (state.playbackTime > 0 || duration === 0) this.updateEvaluators(player, dt);
    if (!looping && state.playbackTime >= duration) this.stopPlayer(player);
  }

  private updateEvaluators(player: CharacterFxmPlayer, dt: number): void {
    const state = this.playerStates.get(player.id)!;
    for (const id of player.memberIds) {
      const evaluator = this.evaluators.get(id)!, value = this.states.get(id)!;
      if (value.isCompleted) continue;
      if (numeric(evaluator.fields, 'StartTime') <= state.playbackTime) this.updateEvaluator(evaluator, state.playbackTime, dt);
      else if (value.playbackTime > 0) this.updateEvaluator(evaluator, 0, dt);
    }
  }

  private writeAnimatorTracks(animator: CharacterFxmAnimator, restartOnEnable = true): void {
    const states = this.animatorStates.get(animator.id)!;
    const sample = (track: CharacterFxmAnimatorCurve) =>
      sampleCharacterFxmAnimatorCurve(track, states.find(state => state.layer === track.layer)!.normalizedTime);
    for (const track of animator.scaleTracks ?? []) {
      this.nodes.get(track.targetPath)!.localScale[track.axis] = sample(track);
      this.changedNodes.add(track.targetPath);
    }
    for (const track of animator.positionTracks ?? []) {
      this.nodes.get(track.targetPath)!.localPosition[track.axis] = sample(track);
      this.changedNodes.add(track.targetPath);
    }
    if (animator.eulerTracks?.length) {
      const rotations = new Map<string, CharacterFxmVec3>();
      for (const track of animator.eulerTracks) {
        const angles = rotations.get(track.targetPath) ?? characterEffectQuaternionEuler(this.nodes.get(track.targetPath)!.localRotation);
        angles[track.axis] = sample(track);
        rotations.set(track.targetPath, angles);
      }
      for (const [path, angles] of rotations) {
        this.writeNodeVector(this.nodes.get(path)!, 'localRotation',
          characterEffectStoredQuaternion(characterEffectEulerQuaternion(angles)));
      }
    }
    for (const track of animator.spriteAlphaTracks ?? []) this.animatedSpriteAlpha.set(track.evaluatorId, sample(track));
    for (const track of animator.rotationSpeedTracks ?? []) this.animatedRotationSpeed.set(track.evaluatorId, sample(track));
    for (const track of animator.colorTracks ?? []) {
      const renderer = this.nodes.get(track.targetPath)!.renderers!.find(value => value.id === track.rendererId)!;
      renderer.color[track.channel] = sample(track);
    }
    for (const track of animator.rendererTracks ?? []) {
      const renderer = this.nodes.get(track.targetPath)!.renderers!.find(value => value.id === track.rendererId)!;
      const value = sample(track);
      if (track.property === 'enabled') {
        renderer.enabled = value !== 0;
      } else {
        let property: number | CharacterFxmVec4 = value;
        if (track.vector) {
          const current = renderer.materialProperties?.[track.property];
          const channels: CharacterFxmVec4 = [...(Array.isArray(current) ? current : track.vector.source)];
          channels[track.vector.component] = value;
          property = channels;
        }
        renderer.materialProperties = { ...renderer.materialProperties, [track.property]: property };
      }
    }
    const activeEventsBefore = restartOnEnable && this.source.restartEvents?.length
      ? new Set(this.source.restartEvents.filter(event => this.isActive(event.nodePath)).map(event => event.nodePath))
      : undefined;
    for (const track of animator.activeTracks) {
      const layer = states.find(value => value.layer === track.layer)!;
      const elapsed = f(layer.normalizedTime * f(track.stopTime));
      const time = track.loopTime ? repeat(elapsed, track.stopTime) : Math.min(elapsed, track.stopTime);
      let active = track.keys[0].value;
      for (const key of track.keys) { if (key.time > time) break; active = key.value; }
      const target = this.nodes.get(track.targetPath)!;
      const wasActive = target.activeSelf;
      target.activeSelf = active !== 0;
      if (wasActive === target.activeSelf || !restartOnEnable) continue;
      if (target.activeSelf) {
        for (const player of this.source.players) {
          if (this.isActive(player.nodePath) && !this.playerStates.get(player.id)!.onUpdate
            && flag(player.fields, 'm_Enabled') && flag(player.fields, 'AutoStart')
            && this.isDescendantOrSelf(player.nodePath, target.path)) this.restartPlayer(player.id);
        }
        for (const [path, delay] of this.effectDelays) {
          if (this.isActive(path) && this.isDescendantOrSelf(path, target.path)) delay.onEnable();
        }
      } else {
        for (const player of this.source.players) {
          if (this.isDescendantOrSelf(player.nodePath, target.path)) this.stopPlayer(player);
        }
      }
    }
    if (activeEventsBefore) this.applyActivationEvents(activeEventsBefore);
  }

  private applyActivationEvents(previouslyActive?: ReadonlySet<string>): void {
    for (const event of this.source.restartEvents ?? []) {
      const { nodePath, targetPath, operation, onDisable } = event;
      const wasActive = previouslyActive?.has(nodePath) ?? false;
      const active = this.isActive(nodePath);
      if (onDisable ? !wasActive || active : wasActive || !active) continue;
      if (operation === 'enable' || operation === 'disable') {
        this.setDelayedActivation(targetPath, operation === 'enable');
        continue;
      }
      if (operation === 'set-renderer-enabled') {
        const renderer = this.nodes.get(targetPath)?.renderers?.find(value => value.id === event.rendererId);
        if (!renderer) throw new Error('Invalid source FXM activation renderer');
        renderer.enabled = event.enabled;
        continue;
      }
      if (!this.isActive(targetPath)) continue;
      const player = this.source.players.find(value => value.nodePath === targetPath);
      if (player) {
        const state = this.playerStates.get(player.id)!;
        if (operation === 'play') this.playPlayer(state);
        else if (operation === 'pause') state.onUpdate = false;
        else if (operation === 'set-time-scale') this.playerTimeScales.set(player.id, f(event.timeScale));
        else if (operation === 'stop' || operation === 'stop-if-playing') {
          if (operation === 'stop' || state.onUpdate) this.stopPlayer(player);
        } else if (operation !== 'restart-if-stopped' || !state.onUpdate) this.restartPlayer(player.id);
      } else {
        const delay = this.effectDelays.get(targetPath)!;
        if (operation === 'play') delay.play();
        else if (operation === 'stop' || operation === 'stop-if-playing') delay.stop(operation === 'stop-if-playing' ? true : undefined);
        else delay.restart(operation === 'restart-if-stopped' ? true : undefined);
      }
    }
  }

  private setDelayedActivation(path: string, active: boolean): void {
    const node = this.nodes.get(path)!;
    if (node.activeSelf === active) return;
    const wasActive = this.isActive(path);
    node.activeSelf = active;
    if (wasActive === this.isActive(path)) return;
    for (const player of this.source.players) {
      if (!flag(player.fields, 'm_Enabled') || !this.isDescendantOrSelf(player.nodePath, path)) continue;
      if (!active) this.stopPlayer(player);
      else if (this.isActive(player.nodePath) && flag(player.fields, 'AutoStart')) this.restartPlayer(player.id);
    }
    for (const [child, delay] of this.effectDelays) {
      if (!this.isDescendantOrSelf(child, path)) continue;
      if (!active) delay.onDisable();
      else if (this.isActive(child)) delay.onEnable();
    }
  }

  private isDescendantOrSelf(path: string, ancestor: string): boolean {
    for (let node = this.nodes.get(path); node; node = node.parentPath ? this.nodes.get(node.parentPath) : undefined) {
      if (node.path === ancestor) return true;
    }
    return false;
  }

  stop(): CharacterFxmFrame {
    for (const delay of this.effectDelays.values()) delay.onDisable();
    for (const player of this.source.players) this.stopPlayer(player);
    return this.snapshot();
  }

  private shakeRandom(evaluator: CharacterFxmEvaluator, count: 2 | 6): readonly number[] {
    const { noise } = this.context.randomSamples({ kind: 'shaker', evaluator, restart: this.restartCount, count });
    if (noise?.length !== count || noise.some(value => !Number.isFinite(value) || Math.abs(value) > 10))
      throw new Error(`Missing original FXM Shaker samples ${evaluator.id}`);
    return noise;
  }

  private randomize(evaluator: CharacterFxmEvaluator, random = true): void {
    const fields = evaluator.fields, state = this.states.get(evaluator.id)!;
    if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT') return;
    if (evaluator.type === 'NKC_FXM_SHAKER') {
      const shaker = this.shakers.get(evaluator.id) ?? { offset: this.shakeRandom(evaluator, 2), axes: [], scroll: 0 };
      if (!state.isStarted || random) shaker.axes = this.shakeRandom(evaluator, 6);
      this.shakers.set(evaluator.id, shaker);
      return;
    }
    if (evaluator.type === 'NKC_FXM_EVENT') return; // Inherited SetRandomValue is empty.
    if (evaluator.type === 'NKC_FXM_MATERIAL') {
      if (!random || !flag(fields, 'RandomValue')) return;
      for (const property of fields.Properties as CharacterFxmFields[]) {
        if (!flag(property, 'Enable') || !flag(property, 'RandomValue')) continue;
        if (property.Mode === 0 || property.Mode === 1) {
          // ExecuteProperty samples ConstantX once for constant and curve floats.
          const { scalar } = this.context.randomSamples({ kind: 'material-scalar', evaluator, restart: this.restartCount,
            min: numeric(property, 'rndX'), max: numeric(property, 'rndY') });
          if (scalar === undefined || !Number.isFinite(scalar)) throw new Error('Missing FXM material scalar');
          this.materialScalars.set(property, scalar);
          continue;
        }
        if (property.Mode === 9) {
          // ExecuteProperty samples Gradient.Evaluate(Random.value) on a random restart.
          const { colorSeed } = this.context.randomSamples({ kind: 'material-color', evaluator, restart: this.restartCount });
          if (colorSeed === undefined || !Number.isFinite(colorSeed) || colorSeed < 0 || colorSeed > 1)
            throw new Error('Missing FXM material gradient sample');
          this.materialColors.set(property, nativeCharacterFxmGradientColor(property.Gradient as CharacterFxmFields, colorSeed));
          continue;
        }
        // These source cases read the serialized vector, float or texture on random restarts.
        if (property.Mode === 2 || property.Mode === 12 || property.Mode === 28) continue;
        // Native mode 17 samples TimeZ/W. Modes 5 and 6 sample ConstantZ/W.
        const scroll = property.Mode === 17;
        const bounds = scroll ? 'rndTime' : 'rnd';
        const sample = this.context.randomSamples({ kind: 'material-offset', evaluator, restart: this.restartCount,
          min: [numeric(property, `${bounds}X`), numeric(property, `${bounds}Z`)],
          max: [numeric(property, `${bounds}Y`), numeric(property, `${bounds}W`)] });
        if (!sample.offset || sample.offset.some(value => !Number.isFinite(value))) throw new Error('Missing FXM material offsets');
        (scroll ? this.materialScrollSpeeds : this.materialOffsets).set(property, sample.offset);
      }
      return;
    }
    if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER') {
      this.context.particleControllers!.get(evaluator.id)!.setRandomValue(true);
      return;
    }
    if (evaluator.type === 'NKC_FXM_SPRITE' || evaluator.type === 'NKC_FXM_SPRITE_PMA') {
      if (!random || !flag(fields, 'm_Enabled')) return;
      // Both sprite classes sample despite RandomValue=false; empty/null arrays
      // consume only Random.value, without a Range(int) call.
      const count = evaluator.spriteIds?.length ?? 0;
      const targets = flag(fields, 'UseMultiTargets') ? evaluator.targetPaths : undefined;
      const sample = this.context.randomSamples({ kind: 'sprite', evaluator, restart: this.restartCount,
        spriteCount: count, flipTargetCount: targets?.length });
      if (!Number.isFinite(sample.colorSeed) || sample.colorSeed! < 0 || sample.colorSeed! > 1
        || !Number.isInteger(sample.currentIndex) || sample.currentIndex! < 0 || sample.currentIndex! >= Math.max(1, count)) throw new Error(`Missing/invalid source sprite random samples ${evaluator.id}`);
      state.colorSeed = f(sample.colorSeed!); state.currentIndex = sample.currentIndex!;
      const shuffle = this.spriteShuffles.get(evaluator.id);
      if (shuffle) {
        const { sprites, random } = shuffle;
        for (let index = sprites.length - 1; index > 0; index--) {
          const selected = random.rangeInt(0, index);
          [sprites[index], sprites[selected]] = [sprites[selected], sprites[index]];
        }
      }
      if (flag(fields, 'RandomFlipX') || flag(fields, 'RandomFlipY')) {
        const paths = targets ?? [evaluator.targetPath];
        const ids = targets ? evaluator.targetIds! : [evaluator.targetId];
        const flips = targets ? sample.targetFlips : [sample];
        if (flips?.length !== paths.length) throw new Error('Missing source sprite flip samples');
        for (const [index, path] of paths.entries()) {
          const renderer = this.nodes.get(path!)!.renderers!.find(value => value.id === ids[index])!;
          const { flipX, flipY } = flips[index];
          if (flag(fields, 'RandomFlipX')) {
            if (typeof flipX !== 'boolean') throw new Error('Missing source sprite X flip sample');
            renderer.flipX = flipX;
          }
          if (flag(fields, 'RandomFlipY')) {
            if (typeof flipY !== 'boolean') throw new Error('Missing source sprite Y flip sample');
            renderer.flipY = flipY;
          }
        }
      }
    } else if (flag(fields, 'RandomValue')) {
      const sampleFactors = () => {
        if (!random) return ['X', 'Y', 'Z'].map(axis => {
          const min = numeric(fields, `min${axis}`), max = numeric(fields, `max${axis}`);
          return f(min + (max - min) * .5); // Original Mono Mathf.Lerp(float,float,.5f).
        }) as CharacterFxmVec3;
        const sample = this.context.randomSamples({ kind: 'transform', evaluator, restart: this.restartCount,
          min: ['X', 'Y', 'Z'].map(axis => numeric(fields, `min${axis}`)) as CharacterFxmVec3,
          max: ['X', 'Y', 'Z'].map(axis => numeric(fields, `max${axis}`)) as CharacterFxmVec3 });
        if (!sample.factors || sample.factors.length !== 3 || sample.factors.some(value => !Number.isFinite(value))) throw new Error(`Missing source rotation random samples ${evaluator.id}`);
        return sample.factors.map(f) as CharacterFxmVec3;
      };
      // Native SetRandomValue iterates serialized RandomValues, even for null
      // Targets, and leaves the scalar FactorX/Y/Z fields unchanged in this branch.
      if (state.targetFactors) state.targetFactors = state.targetFactors.map(sampleFactors);
      else state.factors = sampleFactors();
    }
  }

  private resetEvaluator(evaluator: CharacterFxmEvaluator): void {
    const state = this.states.get(evaluator.id)!;
    state.isStarted = state.isCompleted = false;
    if (numeric(evaluator.fields, 'ResetMode') !== 2) {
      state.playbackTime = 0;
      this.write(evaluator, false);
    }
  }

  private updateEvaluator(evaluator: CharacterFxmEvaluator, playerTime: number, delta: number): void {
    const state = this.states.get(evaluator.id)!, duration = numeric(evaluator.fields, 'Duration');
    state.playbackTime = clamp(f(playerTime - numeric(evaluator.fields, 'StartTime')), 0, duration);
    state.deltaTime = delta;
    if (!flag(evaluator.fields, 'm_Enabled')) return;
    if (!state.isStarted) {
      state.isStarted = true;
      if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER') this.context.particleControllers!.get(evaluator.id)!.start();
      else if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT') {
        this.particleBursts.get(evaluator.id)!.counts.fill(0);
        if (numeric(evaluator.fields, 'RateOverDistance') > 0) this.context.emitParticleDistance!(evaluator, true);
      }
      else if (evaluator.type === 'NKC_FXM_EVENT' && this.isActive(evaluator.nodePath) && !state.eventExecuted) {
        const sample = this.context.eventRandomValue!();
        if (!Number.isFinite(sample) || sample < 0 || sample > 1) throw new Error('Invalid original FXM Event random value');
        const calls = this.persistentCalls.get(evaluator.id)!;
        if (calls.length && numeric(evaluator.fields, 'ProbFxEvent') > sample) {
          for (const call of calls) {
            if ('textRenderer' in call) {
              call.textRenderer.worldTextValue = characterEffectRandomText(call.textRenderer.worldText!, this.context.eventRandomValue!);
              continue;
            }
            if ('component' in call) {
              call.component.enabled = call.enabled;
              continue;
            }
            if ('activations' in call) {
              const choice = chooseWeighted(call.activations, this.context.eventRandomValue!());
              if (this.context.eventRandomValue!() < choice.probability) {
                for (const { path, active } of choice.activations) {
                  if (this.context.lifecycle?.setActive) this.context.lifecycle.setActive(path, active);
                  else this.setDelayedActivation(path, active);
                }
              }
              continue;
            }
            if ('activation' in call) {
              const { path, active } = call.activation;
              if (this.context.lifecycle?.setActive) this.context.lifecycle.setActive(path, active);
              else this.setDelayedActivation(path, active);
              continue;
            }
            if ('stopParticles' in call) {
              call.stopParticles();
              continue;
            }
            if ('timeScalePlayer' in call) {
              this.playerTimeScales.set(call.timeScalePlayer, f(call.timeScale));
              continue;
            }
            const { player, delay, operation, onlyIfStopped } = call;
            if (player) {
              if (operation === 'Stop') this.stopPlayer(player);
              else if (operation === 'Pause') this.playerStates.get(player.id)!.onUpdate = false;
              else {
                if (operation === 'RestartAndActive') this.setDelayedActivation(player.nodePath, true);
                if (this.isActive(player.nodePath)) this.restartPlayer(player.id, onlyIfStopped);
              }
            } else if (delay) {
              const target = this.effectDelays.get(delay.nodePath)!;
              if (operation === 'Stop') target.stop();
              else if (this.isActive(delay.nodePath)) target.restart(onlyIfStopped ? true : undefined);
            }
          }
          state.eventExecuted = true;
        }
      }
    }
    this.write(evaluator, true);
    if (state.playbackTime >= duration) {
      state.isCompleted = true;
      if (evaluator.type === 'NKC_FXM_EVENT') { state.playbackTime = 0; state.eventExecuted = false; }
      else if (numeric(evaluator.fields, 'ResetMode') === 0) { state.playbackTime = 0; this.write(evaluator, false); }
    }
  }

  private initializeParticleBursts(evaluator: CharacterFxmEvaluator): void {
    const { fields, targetPaths } = evaluator;
    const bursts = fields.BurstSequence;
    const rate = numeric(fields, 'RateOverTime');
    const continuous = Number.isFinite(rate) && rate > 0 && Array.isArray(bursts) && bursts.length === 0;
    const distanceRate = numeric(fields, 'RateOverDistance');
    const distance = Number.isFinite(distanceRate) && distanceRate > 0 && rate === 0
      && !!this.context.emitParticleDistance;
    if (!this.context.emitParticleBurst || !this.context.eventRandomValue || !this.context.particleBurstRange
      || !targetPaths?.length || targetPaths.some(path => path === null)
      || !flag(fields, 'UseTransformAsEmitter') || !flag(fields, 'ApplyShapeToPosition')
      || flag(fields, 'RandomValue') || flag(fields, 'Resimulate')
      || Object.entries(fields).some(([name, value]) => name.startsWith('Enable') && value !== 0)
      || (!continuous && rate !== 0) || (!distance && distanceRate !== 0)
      // The original uses the serialized sequence length. BurstCount may retain its default of one in a distance-only emitter.
      || !Array.isArray(bursts) || (!continuous && !(distance && !bursts.length)
        && (bursts.length !== numeric(fields, 'BurstCount') || !bursts.length)))
      throw new Error(`Unsupported FXM particle emission ${evaluator.id}`);
    for (const burst of bursts) {
      const min = numeric(burst, 'BurstCountMin'), max = numeric(burst, 'BurstCountMax');
      const cycles = numeric(burst, 'Cycles'), probability = numeric(burst, 'Probability');
      if (![min, max, cycles].every(Number.isSafeInteger) || min < 0 || max < min || cycles < 0
        || numeric(burst, 'StartTime') < 0 || numeric(burst, 'Interval') < 0 || probability < 0 || probability > 1)
        throw new Error(`Invalid FXM particle burst ${evaluator.id}`);
    }
    this.particleBursts.set(evaluator.id, { bursts, counts: bursts.map(() => 0), emissionTime: 0 });
  }

  private emitParticleBursts(evaluator: CharacterFxmEvaluator, time: number): void {
    const state = this.particleBursts.get(evaluator.id)!;
    const { bursts, counts } = state;
    const rate = numeric(evaluator.fields, 'RateOverTime');
    if (time > 0 && numeric(evaluator.fields, 'RateOverDistance') > 0)
      this.context.emitParticleDistance!(evaluator, false);
    if (time > 0 && rate > 0) {
      // Original EmitRateOverTime: test the retained clock before adding this
      // delta, subtract one interval, and do not add delta on an emitting frame.
      // OnStart resets BurstInfo.Count only; the rate clock survives Restart.
      const interval = f(1 / rate), delta = this.states.get(evaluator.id)!.deltaTime;
      if (state.emissionTime > interval) {
        state.emissionTime = f(state.emissionTime - interval);
        this.context.emitParticleBurst!(evaluator, interval < delta ? Math.ceil(f(delta / interval)) : 1);
      } else state.emissionTime = f(state.emissionTime + delta);
    }
    for (const [index, burst] of bursts.entries()) {
      const count = counts[index];
      // The original evaluator advances one scheduled burst per update, including cycle zero.
      if (count > numeric(burst, 'Cycles') || time < f(numeric(burst, 'StartTime') + f(count * numeric(burst, 'Interval')))) continue;
      counts[index]++;
      if (this.context.eventRandomValue!() <= numeric(burst, 'Probability')) {
        const size = this.context.particleBurstRange!(numeric(burst, 'BurstCountMin'), numeric(burst, 'BurstCountMax'));
        this.context.emitParticleBurst!(evaluator, size);
      }
    }
  }

  private write(evaluator: CharacterFxmEvaluator, executing: boolean): void {
    const fields = evaluator.fields, state = this.states.get(evaluator.id)!;
    if (!flag(fields, 'm_Enabled')) return;
    if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_RENDERER' || evaluator.type === 'NKC_FXM_EVENT') return; // Original particle OnExecute is editor-only; Event inherits empty OnExecute.
    if (evaluator.type === 'NKC_FXM_PARTICLE_SYSTEM_EMIT') {
      if (executing && this.isActive(evaluator.nodePath)) this.emitParticleBursts(evaluator, state.playbackTime);
      return;
    }
    const duration = numeric(fields, 'Duration');
    const time = duration === 0 ? 0 : f(state.playbackTime / duration);
    if (evaluator.type === 'NKC_FXM_TMPRO') {
      const renderer = this.nodes.get(evaluator.targetPath!)!.renderers!.find(r => r.worldText?.componentId === evaluator.targetId)!;
      renderer.color = nativeCharacterFxmGradientColor(fields.Gradient as CharacterFxmFields, time);
      renderer.enabled = executing && Boolean(renderer.worldTextValue);
      return;
    }
    if (evaluator.type === 'NKC_FXM_TRAIL_RENDERER') {
      const renderer = this.nodes.get(evaluator.nodePath)!.renderers!.find(value => value.id === evaluator.targetId)!;
      const source = fields.Curve as SourceCurve | undefined;
      renderer.trailWidth = f(numeric(fields, 'Width') * (source?.m_Curve.length ? curve(fields, 'Curve', time) : 1));
      renderer.trailEmitting = executing;
      return;
    }
    if (evaluator.type === 'NKC_FXM_PATH_WALKER') {
      // GetPoint and GetVelocity use the same normalized Bezier segment.
      const { nodePath, points, detachedWorldTarget } = evaluator.pathSource!;
      const path = this.nodes.get(nodePath)!;
      const target = this.nodes.get(evaluator.targetPath!)!;
      const parentSpace = this.pathWalkerParentSpace(path, target);
      if (!parentSpace && !detachedWorldTarget)
        throw new Error(`Original FXM path parent basis changed during playback: ${evaluator.id}`);
      const segments = (points.length - 1) / 3;
      const scaled = f(clamp(curve(fields, 'Curve', time), 0, 1) * segments);
      const segment = Math.min(segments - 1, Math.floor(scaled));
      const [a, b, c, d] = points.slice(segment * 3, segment * 3 + 4);
      const t = scaled - segment, u = 1 - t;
      const matrix = characterEffectTrs(path.localPosition, path.localRotation, path.localScale);
      const point = [0, 1, 2].map(axis => cubicBezier(a[axis], b[axis], c[axis], d[axis], t));
      if (parentSpace) {
        this.writeNodeVector(target, 'localPosition', [0, 1, 2].map(axis =>
          f((matrix[axis] * point[0] + matrix[axis + 4] * point[1] + matrix[axis + 8] * point[2] + matrix[axis + 12])
            * parentSpace.scale[axis] + parentSpace.origin[axis])) as CharacterFxmVec3);
      } else {
        // Native Target.position is a World write even after the FXM owner detaches.
        const worldMatrix = characterEffectWorldMatrix({ nodes: Object.fromEntries(this.nodes) });
        const sourceWorld = worldMatrix(nodePath);
        const position = [0, 1, 2].map(axis => f(sourceWorld[axis] * point[0] + sourceWorld[axis + 4] * point[1]
          + sourceWorld[axis + 8] * point[2] + sourceWorld[axis + 12]));
        const local = target.parentPath ? inverseTransformPoint(worldMatrix(target.parentPath), position) : position;
        if (!local) throw new Error(`Singular original FXM path target parent: ${evaluator.id}`);
        this.writeNodeVector(target, 'localPosition', local.map(f) as CharacterFxmVec3);
      }
      if (fields.ForwardSync === 1) {
        const [x, y, z] = [0, 1, 2].map(axis => 3 * (u * u * (b[axis] - a[axis])
          + 2 * u * t * (c[axis] - b[axis]) + t * t * (d[axis] - c[axis])));
        const angle = Math.atan2(matrix[1] * x + matrix[5] * y + matrix[9] * z,
          matrix[0] * x + matrix[4] * y + matrix[8] * z);
        this.writeNodeVector(target, 'localRotation', [0, 0, f(Math.sin(angle / 2)), f(Math.cos(angle / 2))]);
      }
      return;
    }
    if (evaluator.type === 'NKC_FXM_SHAKER') {
      const node = this.nodes.get(evaluator.targetPath!)!;
      const origin = ['x', 'y', 'z'].map(axis => numeric(fields.PositionOrigin as CharacterFxmFields, axis)) as CharacterFxmVec3;
      if (!executing) {
        this.writeNodeVector(node, 'localPosition', origin);
        return;
      }
      const magnitude = numeric(fields, 'Magnitude');
      if (!(magnitude > 0)) return;
      const shake = this.shakers.get(evaluator.id)!;
      shake.scroll = f(shake.scroll + f(f(f(2 * state.deltaTime) * numeric(fields, 'Frequency')) * curve(fields, 'CurveB', time)));
      const power = f(magnitude * curve(fields, 'Curve', time));
      const dimensions = flag(fields, 'Dimension3D') ? 3 : 2;
      for (let axis = 0; axis < dimensions; axis++) {
        const x = f(f(shake.scroll + shake.axes[axis * 2]) + shake.offset[0]);
        const y = f(f(shake.scroll + shake.axes[axis * 2 + 1]) + shake.offset[1]);
        const noise = clamp(characterEffectPerlin(x, y), 0, 1);
        origin[axis] = f(origin[axis] + f(-power + f(f(2 * power) * noise)));
      }
      this.writeNodeVector(node, 'localPosition', origin);
      return;
    }
    if (evaluator.type === 'NKC_FXM_MATERIAL') {
      const renderer = this.nodes.get(evaluator.targetPath!)!.renderers!.find(value => value.id === evaluator.targetId)!;
      if (flag(fields, 'SyncRenderer')) renderer.enabled = executing;
      const properties = fields.Properties as CharacterFxmFields[];
      if (!executing) {
        for (const property of properties) {
          if (property.Mode === 17 || property.Mode === 18 || property.Mode === 19) this.materialOffsets.delete(property);
          if (property.Mode === 14) this.materialScalars.set(property, 0);
        }
        return;
      }
      const values: NonNullable<CharacterFxmRenderer['materialProperties']> = {};
      for (const property of properties) {
        if (!flag(property, 'Enable')) continue;
        const name = String(property.PropertyName);
        const animated = (axis: string, multiplier = numeric(property, `Constant${axis}`)) =>
          f(curve(property, `Curve${axis}`, time) * multiplier);
        const constant = (axis: string) => numeric(property, `Constant${axis}`);
        const current = values[name] as CharacterFxmVec4 | undefined;
        switch (property.Mode) {
          case 1: values[name] = f(curve(property, 'CurveX', time) * (this.materialScalars.get(property) ?? constant('X'))); break;
          case 2: values[name] = ['X', 'Y', 'Z', 'W'].map(constant) as CharacterFxmVec4; break;
          case 3: values[name] = [constant('X'), constant('Y'), current?.[2] ?? 0, current?.[3] ?? 0]; break;
          case 4: {
            const additive = flag(fields, 'AdditiveCurve') && current;
            values[name] = [additive ? f(additive[0] + animated('X')) : animated('X'),
              additive ? f(additive[1] + animated('Y')) : animated('Y'), current?.[2] ?? 0, current?.[3] ?? 0];
            break;
          }
          case 5: {
            const offset = this.materialOffsets.get(property);
            values[name] = [current?.[0] ?? 0, current?.[1] ?? 0, offset?.[0] ?? constant('Z'), offset?.[1] ?? constant('W')];
            break;
          }
          case 6: {
            // The material block already holds the vector written by the preceding property.
            const additive = flag(fields, 'AdditiveCurve') && current;
            const offset = this.materialOffsets.get(property);
            const z = animated('Z', offset?.[0]);
            const w = animated('W', offset?.[1]);
            values[name] = [current?.[0] ?? 0, current?.[1] ?? 0,
              additive ? f(additive[2] + z) : z, additive ? f(additive[3] + w) : w];
            break;
          }
          case 9: values[name] = this.materialColors.get(property)
            ?? ['r', 'g', 'b', 'a'].map(channel => numeric(property.Color as CharacterFxmFields, channel)) as CharacterFxmVec4; break;
          case 10: values[name] = nativeCharacterFxmGradientColor(property.Gradient as CharacterFxmFields, time); break;
          case 21: values[name] = nativeCharacterFxmHsvColor(property, time); break;
          case 11: values[name] = constant('X') > 0 ? 1 : 0; break;
          case 0: values[name] = this.materialScalars.get(property) ?? constant('X'); break;
          case 12:
          case 13:
          case 26: // Original UV-set property writes ConstantX through SetFloatProperty.
          case 27: values[name] = constant('X'); break;
          case 14: {
            // The source advances the angle by TimeX at one tenth of the FXM clock.
            const speed = numeric(property, 'TimeX');
            const prior = this.materialScalars.get(property) ?? constant('X');
            const next = Math.abs(speed) < 1e-5 ? 0 : f(prior + f(f(state.deltaTime * f(.1)) * speed));
            const angle = next > 360 ? f(next - 360) : next < -360 ? f(next + 360) : next;
            this.materialScalars.set(property, angle);
            values[name] = angle;
            break;
          }
          case 7:
          case 8:
          case 20: {
            // The original modes 7 and 8 share AnimateTextureSheet. Mode 20 also scales the tile.
            const scaleTile = property.Mode === 20;
            const columns = Math.trunc(constant('Z')), rows = Math.trunc(constant('W'));
            if (!columns || !rows) { values[name] = [0, 0, 0, 0]; break; }
            const frame = Math.trunc(property.Mode === 7 ? constant('X') : curve(property, 'CurveX', time));
            const row = Math.trunc(frame / columns);
            values[name] = [f(f(1 / columns) * (scaleTile ? constant('X') : 1)), f(f(1 / rows) * (scaleTile ? constant('Y') : 1)),
              f(f(frame / columns) - row), f(f(1 - f(1 / rows)) - f(row / rows))];
            break;
          }
          case 17:
          case 18:
          case 19: {
            // The source accumulates a delta for either UV scale XY or offset ZW.
            const scale = property.Mode === 18;
            const axes = scale ? ['X', 'Y'] : ['Z', 'W'];
            const speeds = this.materialScrollSpeeds.get(property);
            const offset = axes.map((axis, i) => {
              const speed = speeds?.[i] ?? numeric(property, `Time${axis}`);
              if (Math.abs(speed) < 1e-5) return 0;
              const prior = this.materialOffsets.get(property)?.[i] ?? constant(axis);
              const speedFactor = property.Mode === 17 ? 1 : curve(property, `Curve${axis}`, time);
              const next = f(prior + state.deltaTime * f(.1) * speedFactor * speed);
              return next > 10 ? f(next - 10) : next < -10 ? f(next + 10) : next;
            }) as [number, number];
            this.materialOffsets.set(property, offset);
            const base = current ?? [0, 0, 0, 0];
            values[name] = scale ? [f(base[0] + offset[0]), f(base[1] + offset[1]), base[2], base[3]]
              : [base[0], base[1], f(base[2] + offset[0]), f(base[3] + offset[1])];
            break;
          }
        }
      }
      renderer.materialProperties = values;
      if (evaluator.textureOverrides) renderer.materialTextures = evaluator.textureOverrides;
      return;
    }
    const targets = flag(fields, 'UseMultiTargets') ? evaluator.targetPaths! : [evaluator.targetPath];
    for (let index = 0; index < targets.length; index++) {
      const path = targets[index];
      if (path === null) continue; // Original OnExecute skips null Transform PPtrs.
      const target = this.nodes.get(path)!;
      const factors = state.targetFactors ? state.targetFactors[index] : state.factors;
      if (evaluator.type === 'NKC_FXM_SCALE') {
        const x = f(curve(fields, 'CurveX', time) * factors[0]);
        const separate = flag(fields, 'SeparateAxes');
        const y = separate ? f(curve(fields, 'CurveY', time) * factors[1]) : x;
        // NKC_FXM_SCALE.GetValue fixes Z at 1 in both 2D and 2.5D.
        const z = numeric(fields, 'Dimension') === 0 ? (separate ? f(curve(fields, 'CurveZ', time) * factors[2]) : x) : 1;
        this.writeNodeVector(target, 'localScale', [x, y, z]);
      } else if (evaluator.type === 'NKC_FXM_POSITION') {
        const x = f(curve(fields, 'CurveX', time) * factors[0]);
        if (flag(fields, 'SeparateAxes')) {
          const z = numeric(fields, 'Dimension') === 0 ? f(curve(fields, 'CurveZ', time) * factors[2]) : 0;
          this.writeNodeVector(target, 'localPosition', [x, f(curve(fields, 'CurveY', time) * factors[1]), z]);
        } else {
          // The original 2D branch multiplies the X curve by Transform.right.y.
          const [qx, qy, qz, qw] = this.nodeTransform(path).worldRotation;
          this.writeNodeVector(target, 'localPosition', [x, f(x * (2 * (qx * qy + qw * qz))), 0]);
        }
      } else if (evaluator.type === 'NKC_FXM_ROTATION') {
        const angles = flag(fields, 'SeparateAxes')
          ? ['X', 'Y', 'Z'].map((axis, index) => f(curve(fields, `Curve${axis}`, time) * factors[index]))
          : [...characterEffectQuaternionEuler(target.localRotation).slice(0, 2), f(curve(fields, 'CurveX', time) * factors[0])];
        this.writeNodeVector(target, 'localRotation', characterEffectStoredQuaternion(characterEffectEulerQuaternion(angles)));
      } else if (evaluator.type === 'NKC_FXM_ROTATE') {
        // OnExecute resets at time zero. Subsequent calls rotate in local space.
        const speed = f(state.deltaTime * (this.animatedRotationSpeed.get(evaluator.id) ?? numeric(fields, 'Speed')));
        const angles = flag(fields, 'SeparateAxes')
          ? ['X', 'Y', 'Z'].map((axis, index) => f(f(curve(fields, `Curve${axis}`, time) * factors[index]) * speed))
          : [...characterEffectQuaternionEuler(target.localRotation).slice(0, 2), f(f(curve(fields, 'CurveX', time) * factors[0]) * speed)];
        this.writeNodeVector(target, 'localRotation', state.playbackTime === 0 ? [0, 0, 0, 1]
          : characterEffectStoredQuaternion(characterEffectWorldQuaternion([characterEffectEulerQuaternion(angles), target.localRotation])));
      } else if (evaluator.type === 'NKC_FXM_TRANSLATE') {
        if (state.playbackTime === 0) {
          this.writeNodeVector(target, 'localPosition', [0, 0, 0]);
          continue;
        }
        const [rx, ry, rz, rw] = target.localRotation;
        const absolute = flag(fields, 'Absolutely'), multi = flag(fields, 'UseMultiTargets');
        if (rx || ry || (rz && (absolute || multi)))
          throw new Error('FXM Translate with rotation needs a single relative planar target');
        const separateAxes = flag(fields, 'SeparateAxes');
        const [scaleX, scaleY] = this.translationScales(target, absolute, multi, separateAxes);
        const step = f(state.deltaTime * numeric(fields, 'Speed'));
        const x = f(curve(fields, 'CurveX', time) * factors[0] * (step * scaleX));
        // With SeparateAxes off, the native planar branch uses factorX * target.right.y for Y.
        const y = separateAxes ? f(curve(fields, 'CurveY', time) * factors[1] * (step * scaleY)) : 0;
        // Original Translate(v, Space.Self) rotates displacement before the
        // uniform parent scale is canceled in localPosition.
        const cosine = f(1 - f(2 * f(rz * rz)));
        const sine = f(2 * f(rz * rw));
        this.writeNodeVector(target, 'localPosition', [
          f(target.localPosition[0] + f(f(x * cosine) - f(y * sine))),
          f(target.localPosition[1] + f(f(x * sine) + f(y * cosine))), target.localPosition[2],
        ]);
      } else {
        const rendererId = evaluator.targetIds?.[index] ?? evaluator.targetId;
        const renderer = target.renderers!.find(value => value.id === rendererId)!;
        const sprites = evaluator.spriteIds ?? [];
        // Original OnExecute does not consult UseSheetAnimation in either class.
        if (sprites.length) {
          if (flag(fields, 'RandomSprite')) state.spriteIndex = state.currentIndex;
          else {
            const frame = curve(fields, 'Frame', time);
            state.spriteIndex = clamp(Math.trunc(flag(fields, 'ShuffleStart') ? repeat(f(frame + state.currentIndex), sprites.length) : frame), 0, sprites.length - 1);
          }
          const shuffle = this.spriteShuffles.get(evaluator.id);
          renderer.spriteId = !flag(fields, 'RandomSprite') && shuffle ? shuffle.sprites[state.spriteIndex] : sprites[state.spriteIndex];
        }
        const gradient = fields.MinMaxGradient as CharacterFxmFields;
        // PMA OnExecute blends two gradients at playback time, or samples one
        // at the color seed. The seed is sampled once on restart in both modes.
        const input = ['r', 'g', 'b', 'a'].map(channel => {
          if (gradient.m_Mode === 0) return numeric(gradient.m_ColorMax as CharacterFxmFields, channel);
          const max = gradientChannel(gradient.m_GradientMax as CharacterFxmFields, channel, gradient.m_Mode === 4 ? state.colorSeed : time);
          if (gradient.m_Mode !== 3) return max;
          const min = gradientChannel(gradient.m_GradientMin as CharacterFxmFields, channel, time);
          return f(min + f(f(max - min) * state.colorSeed));
        }) as CharacterFxmVec4;
        if (evaluator.type === 'NKC_FXM_SPRITE') {
          renderer.color = nativeCharacterFxmSpriteColor(input, numeric(fields, 'Intensity'),
            flag(fields, 'UseAlphaCurve') ? curve(fields, 'Alpha', time) : null);
        } else {
          const blend = f(numeric(fields, 'BlendFactor') * (flag(fields, 'UseBlendCurve') ? curve(fields, 'Blend', time) : 1));
          renderer.color = nativeCharacterFxmPmaColor(input, numeric(fields, 'ColorBoost'), blend,
            flag(fields, 'UseAlphaCurve') ? curve(fields, 'Alpha', time) : null,
            this.animatedSpriteAlpha.get(evaluator.id) ?? numeric(fields, 'AlphaMultiplier'));
        }
        renderer.enabled = executing;
      }
    }
  }

  private stopPlayer(player: CharacterFxmPlayer): void {
    const state = this.playerStates.get(player.id)!;
    if (state.isStopped) return;
    state.isStopped = true; state.isPlaying = state.onUpdate = false; state.playbackTime = 0;
    state.lastUpdateTime = state.waitTime = 0;
    for (const id of player.memberIds) this.resetEvaluator(this.evaluators.get(id)!);
    if (flag(player.fields, 'AutoDisable')) this.setDelayedActivation(player.nodePath, false);
  }

  private eventCalls(evaluator: CharacterFxmEvaluator): CharacterFxmEventCall[] {
    const event = evaluator.fields.Evt as { m_PersistentCalls?: { m_Calls?: {
      m_Target: { m_FileID: number; m_PathID: string };
      m_TargetAssemblyTypeName?: string;
      m_MethodName: string;
      m_Mode: number;
      m_CallState: number;
      m_Arguments?: { m_BoolArgument?: boolean | number; m_FloatArgument?: number };
    }[] } };
    const calls = event?.m_PersistentCalls?.m_Calls;
    if (!Array.isArray(calls)) throw new Error('Original persistent FXM Event calls are required');
    return calls.flatMap((call): CharacterFxmEventCall[] => {
      if (call.m_CallState === 0) return [];
      const target = `${evaluator.id.split(':')[0]}:${call.m_Target.m_PathID}`;
      if (call.m_Target.m_FileID !== 0 || ![1, 2].includes(call.m_CallState))
        throw new Error('Unverified source FXM event binding');
      const operation = call.m_MethodName;
      if (operation === 'SetRandomText' && call.m_Mode === 1) {
        const textRenderer = [...this.nodes.values()].flatMap(n => n.renderers ?? []).find(r => r.worldText?.randomId === target);
        if (!textRenderer || !this.context.eventRandomValue) throw new Error('Missing original world text random binding');
        return [{ textRenderer }];
      }
      const executor = this.source.randomActivationExecutors?.[evaluator.id];
      if (operation === 'Execute' && call.m_Mode === 1 && executor?.executorId === target) {
        const activations = executor.choices;
        if (!activations.some(choice => choice.weight > 0) || activations.some(choice =>
          !Number.isFinite(choice.weight) || choice.weight < 0 || !Number.isFinite(choice.probability)
          || choice.probability < 0 || choice.probability > 1 || !choice.activations.length
          || choice.activations.some(({ path, active }) => !this.nodes.has(path) || typeof active !== 'boolean')))
          throw new Error('Invalid source random activation target');
        return [{ activations }];
      }
      if (operation === 'SetActive' && call.m_Mode === 6) {
        const node = this.source.nodes.find(node => node.sourceId === target);
        const active = call.m_Arguments?.m_BoolArgument;
        if (!node || ![false, true, 0, 1].includes(active ?? -1))
          throw new Error('Unverified source FXM GameObject activation binding');
        return [{ activation: { path: node.path, active: Boolean(active) } }];
      }
      if (operation === 'set_enabled' && call.m_Mode === 6) {
        const nodes = [...this.nodes.values()];
        const targetType = call.m_TargetAssemblyTypeName?.split(',')[0];
        const spriteMask = targetType === 'UnityEngine.SpriteMask' || targetType === 'UnityEngine.Renderer'
          ? nodes.find(node => node.spriteMask?.sourceId === target)?.spriteMask : undefined;
        const component = spriteMask ?? (targetType === 'UnityEngine.SpriteMask' ? undefined
          : nodes.flatMap(node => node.renderers ?? []).find(renderer => renderer.id === target));
        const enabled = call.m_Arguments?.m_BoolArgument;
        if (!component || enabled === undefined) throw new Error('Unverified source FXM renderer enable binding');
        return [{ component, enabled: Boolean(enabled) }];
      }
      if (operation === 'Stop' && call.m_Mode === 1
        && call.m_TargetAssemblyTypeName?.split(',')[0] === 'UnityEngine.ParticleSystem') {
        const stopParticles = this.context.particleStopTargets?.get(target);
        if (!stopParticles) throw new Error('Unverified source FXM particle stop binding');
        return [{ stopParticles }];
      }
      const player = this.source.players.find(player => player.id === target);
      if (operation === 'SetTimeScale' && call.m_Mode === 4 && player) {
        const timeScale = call.m_Arguments?.m_FloatArgument;
        if (typeof timeScale !== 'number' || !Number.isFinite(timeScale) || timeScale < 0)
          throw new Error('Unverified source FXM player time scale');
        return [{ timeScalePlayer: player.id, timeScale }];
      }
      const delay = this.context.lifecycle ? undefined : this.source.effectDelays?.find(delay => delay.id === target);
      const onlyIfStopped = operation === 'Restart' && call.m_Mode === 6
        && [true, 1].includes(call.m_Arguments?.m_BoolArgument ?? false);
      if ((operation !== 'Restart' && operation !== 'Stop' && !((operation === 'Pause' || operation === 'RestartAndActive') && player))
        || (call.m_Mode !== 1 && !onlyIfStopped) || !(player || delay))
        throw new Error('Unverified source FXM player or delay binding');
      // Restart resets evaluator state. Timed events run when the target player advances.
      return [{ player, delay, operation, onlyIfStopped }];
    });
  }

  private isActive(path: string): boolean {
    const visited = new Set<string>();
    for (let node = this.nodes.get(path); node; node = node.parentPath ? this.nodes.get(node.parentPath) : undefined) {
      if (visited.has(node.path)) throw new Error('Cyclic FXM source transform hierarchy');
      visited.add(node.path);
      if (!node.activeSelf) return false;
    }
    return true;
  }

  snapshot(): CharacterFxmFrame {
    return {
      nodes: Object.fromEntries([...this.nodes].map(([path, node]) => [path, { ...cloneNode(node), activeInHierarchy: this.isActive(path) }])),
      players: Object.fromEntries([...this.playerStates].map(([id, state]) => [id, this.context.lifecycle
        ? { ...state, isLocal: this.worldBindings.get(id)?.snapshot().isLocal ?? false }
        : { playbackTime: state.playbackTime, isPlaying: state.isPlaying, onUpdate: state.onUpdate, isStopped: state.isStopped }])),
      evaluators: Object.fromEntries([...this.states].map(([id, state]) => [id, { ...state,
        ...(this.context.lifecycle ? { init: this.initializedEvaluators.has(id) } : {}), factors: [...state.factors] as CharacterFxmVec3,
        ...(state.targetFactors ? { targetFactors: state.targetFactors.map(value => [...value] as CharacterFxmVec3) } : {}) }])),
      animators: Object.fromEntries([...this.animatorStates].map(([id, states]) => [id, states.map(state => ({ layer: state.layer, normalizedTime: state.normalizedTime }))])),
    };
  }
}
import type { CharacterSpineParticleController } from './characterSpineParticleController';
