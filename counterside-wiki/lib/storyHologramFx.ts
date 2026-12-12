import serialized from "./storyHologramFxData.json" with { type: "json" };

export const STORY_HOLOGRAM_FX_MARKER = "STV-RDR-011";
type State = "OPEN" | "IDLE" | "CLOSE";
type Pair = [number, number];
type Key = [number, number, number, number, number];
type Binding = {
  path: string; property: string; channel: number; pptr: boolean;
  keys: Key[]; nativePptr?: Pair[];
};
export type StoryHologramFxNode = {
  path: string; parent: number; active: boolean;
  position: Pair; scale: [number, number, number]; size: Pair;
  anchorMin: Pair; anchorMax: Pair; pivot: Pair;
  image?: { sprite: string; color: [number, number, number, number]; enabled: boolean };
};
type Clip = { duration: number; loop: boolean; bindings: Binding[]; pptr: string[] };
type Rig = {
  clock: { maximumDeltaTime: number; timeScale: number; sourceSha256: string };
  nodes: StoryHologramFxNode[]; clips: Record<State, Clip>;
  sprites: Record<string, { name: string; texture: string; uv: [number, number, number, number]; padding: [number, number, number, number] }>;
  textures: Record<string, { file: string; width: number; height: number }>;
};
export const storyHologramFxData = serialized as unknown as Rig;
export const STORY_HOLOGRAM_FX_MAX_DELTA_SECONDS = storyHologramFxData.clock.maximumDeltaTime;
const f = Math.fround;
const cloneNodes = (nodes: StoryHologramFxNode[]) => nodes.map(node => ({
  ...node, position: [...node.position] as Pair, scale: [...node.scale] as [number, number, number],
  size: [...node.size] as Pair,
  image: node.image ? { ...node.image, color: [...node.image.color] as [number, number, number, number] } : undefined,
}));

export function sampleStoryHologramFxClip(
  state: State, seconds: number, base = storyHologramFxData.nodes, normalized?: number,
) {
  const clip = storyHologramFxData.clips[state];
  const time = f(Math.max(0, Math.min(seconds, clip.duration)));
  const nodes = cloneNodes(base);
  for (const binding of clip.bindings) {
    const node = nodes.find(value => value.path === binding.path)!;
    let key = binding.keys[0];
    for (let index = 1; index < binding.keys.length && binding.keys[index][0] <= time; index++) key = binding.keys[index];
    const dt = f(Math.max(0, time - key[0]));
    const value = f(f(f(f(f(key[1] * dt) + key[2]) * dt) + key[3]) * dt + key[4]);
    if (binding.pptr) {
      let index = Math.round(value);
      if (normalized !== undefined) {
        // The compiled Animator PPtr evaluator differs at a few float32
        // boundaries from AnimationClip.SampleAnimation. These exact adjacent
        // float thresholds come from the original Animator, not an epsilon.
        const keys = binding.nativePptr!;
        let point = keys[0];
        for (let i = 1; i < keys.length && keys[i][0] <= normalized; i++) point = keys[i];
        index = point[1];
      }
      node.image!.sprite = clip.pptr[index];
    } else if (binding.property === "scale") node.scale[binding.channel] = value;
    else if (binding.property === "m_IsActive") node.active = value !== 0;
    else if (binding.property === "m_Color.a") node.image!.color[3] = value;
    else if (binding.property.startsWith("m_AnchoredPosition.")) node.position[binding.property.endsWith(".x") ? 0 : 1] = value;
    else if (binding.property.startsWith("m_SizeDelta.")) node.size[binding.property.endsWith(".x") ? 0 : 1] = value;
  }
  return nodes;
}

const weighted = (a: number, b: number, amount: number) => f(f(a * f(1 - amount)) + f(b * amount));
function sampleState(state: State, normalized: number, base: StoryHologramFxNode[]) {
  const clip = storyHologramFxData.clips[state];
  const phase = clip.loop ? f(normalized % 1) : Math.min(normalized, 1);
  return sampleStoryHologramFxClip(state, f(phase * clip.duration), base, phase);
}

export class StoryHologramFxAnimator {
  current: State = "OPEN";
  normalized = 0;
  next: State | null;
  nextNormalized = 0;
  transition = 0;
  finishRequested = false;
  private base: StoryHologramFxNode[];
  private lastPose: StoryHologramFxNode[];

  constructor(start = true, base = storyHologramFxData.nodes) {
    this.next = start ? "OPEN" : null;
    this.base = cloneNodes(base);
    this.lastPose = this.update(0);
  }

  // Animator.keepAnimatorStateOnDisable=false resets the state machine, while
  // the serialized animated properties remain at their last applied values.
  reactivate() {
    this.base = cloneNodes(this.lastPose);
    this.current = "OPEN"; this.normalized = 0;
    this.next = null; this.nextNormalized = 0; this.transition = 0;
    this.finishRequested = false;
    return this.update(0);
  }

  update(delta: number) {
    const dt = f(Math.max(0, delta));
    const before = this.normalized;
    this.normalized = f(before + f(dt / storyHologramFxData.clips[this.current].duration));
    if (this.next) {
      this.nextNormalized = f(this.nextNormalized + f(dt / storyHologramFxData.clips[this.next].duration));
      this.transition = f(this.transition + f(dt / 0.25));
      if (this.transition >= 1) {
        this.current = this.next; this.normalized = this.nextNormalized;
        this.next = null; this.nextNormalized = 0; this.transition = 0;
      }
    } else if (this.current === "OPEN") {
      const exitTime = 0.2857142686843872;
      // If a large delta crosses multiple normalized cycles, Mecanim uses
      // the latest exit crossing in that update, not the first missed one.
      const exit = f(Math.floor(this.normalized - exitTime) + exitTime);
      if (before < exit && this.normalized >= exit) {
        const cycle = Math.floor(this.normalized - exitTime);
        const overshoot = f(f(f(this.normalized - cycle) - exitTime) * storyHologramFxData.clips.OPEN.duration);
        this.next = "IDLE";
        this.nextNormalized = f(overshoot / storyHologramFxData.clips.IDLE.duration);
        this.transition = f(overshoot / 0.25);
      }
    } else if (this.current === "IDLE" && this.finishRequested) {
      this.finishRequested = false;
      this.next = "CLOSE"; this.nextNormalized = 0; this.transition = 0;
    }
    const nodes = sampleState(this.current, this.normalized, this.base);
    if (this.next) {
      const target = sampleState(this.next, this.nextNormalized, this.base);
      const pointers = new Set(storyHologramFxData.clips[this.next].bindings.filter(value => value.pptr).map(value => value.path));
      const channels = new Set([
        ...storyHologramFxData.clips[this.current].bindings,
        ...storyHologramFxData.clips[this.next].bindings,
      ].map(binding => `${binding.path}/${binding.property}/${binding.channel}`));
      nodes.forEach((node, index) => {
        const other = target[index];
        const animated = (property: string, channel = 0) => channels.has(`${node.path}/${property}/${channel}`);
        // Original GameObject animation treats weighted values <= .001 as
        // false, confirmed on both adjacent sides of this transition weight.
        if (animated("m_IsActive")) node.active = weighted(+node.active, +other.active, this.transition) > 0.001;
        node.position = node.position.map((value, c) => animated(`m_AnchoredPosition.${c ? "y" : "x"}`) ? weighted(value, other.position[c], this.transition) : value) as Pair;
        node.scale = node.scale.map((value, c) => animated("scale", c) ? weighted(value, other.scale[c], this.transition) : value) as [number, number, number];
        node.size = node.size.map((value, c) => animated(`m_SizeDelta.${c ? "y" : "x"}`) ? weighted(value, other.size[c], this.transition) : value) as Pair;
        if (node.image && other.image) {
          if (animated("m_Color.a")) node.image.color[3] = weighted(node.image.color[3], other.image.color[3], this.transition);
          if (pointers.has(node.path) && this.transition > 0) node.image.sprite = other.image.sprite;
        }
      });
    }
    this.lastPose = nodes;
    return nodes;
  }
}

function uiByte(value: number) {
  const scaled = f(f(Math.max(0, Math.min(1, value))) * 255);
  const lower = Math.floor(scaled), fraction = scaled - lower;
  return fraction === 0.5 ? lower + (lower % 2) : Math.round(scaled);
}

export function storyHologramFxQuads(nodes: StoryHologramFxNode[], alpha = 1) {
  const transforms: { x: number; y: number; sx: number; sy: number; width: number; height: number; active: boolean }[] = [];
  const quads: { path: string; sprite: string; texture: string; positions: number[]; uv: number[]; color: number[] }[] = [];
  nodes.forEach((node, index) => {
    const parent = node.parent < 0 ? null : transforms[node.parent];
    const width = f(node.size[0] + f((node.anchorMax[0] - node.anchorMin[0]) * (parent?.width ?? 0)));
    const height = f(node.size[1] + f((node.anchorMax[1] - node.anchorMin[1]) * (parent?.height ?? 0)));
    const transform = {
      x: f((parent?.x ?? 0) + f(node.position[0] * (parent?.sx ?? 1))),
      y: f((parent?.y ?? 0) + f(node.position[1] * (parent?.sy ?? 1))),
      sx: f(node.scale[0] * (parent?.sx ?? 1)), sy: f(node.scale[1] * (parent?.sy ?? 1)),
      width, height, active: node.active && (parent?.active ?? true),
    };
    transforms[index] = transform;
    if (!transform.active || !node.image?.enabled) return;
    const sprite = storyHologramFxData.sprites[node.image.sprite];
    const [pl, pb, pr, pt] = sprite.padding, [ul, ub, ur, ut] = sprite.uv;
    const left = f(transform.x + f(f(width * (pl - node.pivot[0])) * transform.sx));
    const right = f(transform.x + f(f(width * (pr - node.pivot[0])) * transform.sx));
    const bottom = f(transform.y + f(f(height * (pb - node.pivot[1])) * transform.sy));
    const top = f(transform.y + f(f(height * (pt - node.pivot[1])) * transform.sy));
    const color = node.image.color.map(uiByte).map(value => value / 255);
    color[3] *= alpha;
    quads.push({ path: node.path, sprite: node.image.sprite, texture: sprite.texture,
      positions: [left, bottom, left, top, right, top, right, bottom],
      uv: [ul, ub, ul, ut, ur, ut, ur, ub], color });
  });
  return quads;
}
