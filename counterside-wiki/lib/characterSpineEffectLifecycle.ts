import { CharacterSpineEffectFxm, type CharacterFxmContext, type CharacterFxmSource } from './characterSpineEffectFxm';
import { CharacterSpineEffectDelay, type CharacterFxDelaySource } from './characterSpineEffectDelay';
import { CharacterSpineEffectPlayerLoop } from './characterSpineEffectPlayerLoop';
import { CharacterSpineEffectAnimator, type CharacterEffectAnimatorSource } from './characterSpineEffectAnimator';
import { CharacterSpineAnim2DPlayback } from './characterSpineAnim2DPlayback';
import { CharacterSpineEffectDistanceSort } from './characterSpineEffectDistanceSort';

export interface CharacterEffectLifecycleSource extends CharacterFxmSource {
  readonly callbackOrder: readonly string[];
  readonly delays: readonly { id: string; nodePath: string; source: CharacterFxDelaySource }[];
  readonly manualAnimator?: CharacterEffectAnimatorSource;
  readonly distanceSorters?: readonly { id: string; nodePath: string; distance: number; enabled: boolean }[];
}
export interface CharacterEffectLifecycleContext extends Omit<CharacterFxmContext, 'lifecycle'> {
  readonly worldParentPath: string | null;
  readonly externalDelayRestarts?: Readonly<Record<string, () => void>>;
}

/** Original PLAYER/DELAY callbacks sharing one FXM state and Transform graph.
 * Manager and Animator phases remain explicit caller responsibilities. This
 * does not enable a prefab until its other components/rendering are verified.
 * SetActive uses the current hierarchy: a detached World player remains active
 * when the prefab root is disabled. Destroy/pool teardown remains separate.
 */
export class CharacterSpineEffectLifecycle {
  readonly fxm: CharacterSpineEffectFxm;
  private readonly source: CharacterEffectLifecycleSource;
  private readonly loop: CharacterSpineEffectPlayerLoop;
  private readonly delays = new Map<string, CharacterSpineEffectDelay>();
  private readonly delayedWorldReturns = new Set<string>();
  private readonly distanceSorters = new Map<string, CharacterSpineEffectDistanceSort>();
  private readonly initialized = new Set<string>();
  private readonly enabled = new Set<string>();
  private callbacksActivated = false;
  private delta = 0;
  private externalScale = 1;
  private readonly animator?: CharacterSpineEffectAnimator;
  private readonly animation?: CharacterSpineAnim2DPlayback;

  constructor(source: CharacterEffectLifecycleSource, context: CharacterEffectLifecycleContext) {
    this.source = source;
    const all = [...source.players, ...source.delays, ...source.distanceSorters ?? []];
    if (all.length !== source.callbackOrder.length || new Set(source.callbackOrder).size !== all.length
      || source.callbackOrder.some(id => !all.some(value => value.id === id))) throw new Error('Complete original callback order is required');
    if (source.animators.length) throw new Error('Explicit multi-player Animator lifecycle has not been connected');
    this.fxm = new CharacterSpineEffectFxm(source, { ...context,
      lifecycle: { worldParentPath: context.worldParentPath, onHierarchyChanged: () => this.syncActivation(),
        setActive: (path, active) => this.setActive(path, active) } });
    for (const sorter of source.distanceSorters ?? []) this.distanceSorters.set(sorter.id, new CharacterSpineEffectDistanceSort({
      snapshot: path => this.fxm.nodeTransform(path), hasChanged: path => this.fxm.nodeChanged(path),
      setChanged: (path, value) => this.fxm.setNodeChanged(path, value), setPosition: (path, position) => this.fxm.setNodePose(path, { position }),
    }, sorter.nodePath, sorter.distance, sorter.enabled));
    for (const delay of source.delays) this.delays.set(delay.id, new CharacterSpineEffectDelay(delay.source, {
      isActive: target => context.externalDelayRestarts?.[target] ? true : this.fxm.nodeActiveSelf(target),
      setActive: (target, active) => this.setActive(target, active),
      disableHost: () => this.setActive(delay.nodePath, false),
      worldParent: (path, detach) => {
        if (!detach) this.delayedWorldReturns.add(path);
        else {
          this.delayedWorldReturns.delete(path);
          this.fxm.setDelayedWorldParent(path, true);
        }
      },
      restart: (path, onlyIfStopped) => {
        const external = context.externalDelayRestarts?.[path];
        if (external) {
          if (onlyIfStopped) throw new Error('External source delay requires plain Restart');
          external();
        } else this.restartTarget(path, onlyIfStopped);
      },
      stop: path => {
        const target = source.players.find(player => player.nodePath === path)
          ?? source.delays.find(executer => executer.nodePath === path);
        if (!target) throw new Error('Missing original FXM stop target');
        this.stopTargets([target.id]);
      },
    }));
    this.loop = new CharacterSpineEffectPlayerLoop(source.callbackOrder.map(id => {
      const delay = this.delays.get(id);
      const sorter = this.distanceSorters.get(id);
      const autoStart = source.players.find(value => value.id === id)?.fields.AutoStart;
      return { id, callbacks: sorter ? { update: () => this.updateDistanceSort(id) } : delay ? { update: () => delay.update(Math.min(Math.fround(this.delta), context.maximumParticleDeltaTime)) } : {
        update: () => this.fxm.updateNativePlayer(id, this.delta, this.externalScale),
        delayedRestart: autoStart ? () => this.fxm.restartPlayer(id) : undefined,
        lateUpdate: () => this.fxm.lateUpdatePlayer(id, this.delta),
      } };
    }));
    if (source.manualAnimator) {
      this.animator = new CharacterSpineEffectAnimator(source.manualAnimator, {
        isActive: path => this.fxm.nodeActive(path), setActive: (path, active) => this.setActive(path, active),
      });
      this.animation = new CharacterSpineAnim2DPlayback(this.animator);
    }
  }

  private active(id: string): boolean {
    const component = this.source.players.find(value => value.id === id) ?? this.source.delays.find(value => value.id === id)
      ?? this.source.distanceSorters?.find(value => value.id === id);
    if (!component) throw new Error('Missing original lifecycle component');
    const enabled = 'fields' in component ? !!component.fields.m_Enabled : 'source' in component ? component.source.enabled : component.enabled;
    return enabled && this.callbacksActivated && this.fxm.nodeActive(component.nodePath);
  }
  private activateComponent(id: string): void {
    if (this.enabled.has(id)) return;
    const delay = this.delays.get(id);
    if (!this.initialized.has(id)) {
      if (delay) delay.init(); else if (!this.distanceSorters.has(id)) this.fxm.initializePlayer(id);
      this.initialized.add(id);
    }
    this.enabled.add(id);
    if (delay) delay.onEnable();
    this.loop.enable(id);
  }
  private deactivateComponent(id: string): void {
    if (!this.enabled.delete(id)) return;
    const delay = this.delays.get(id);
    if (delay) delay.onDisable(); else if (!this.distanceSorters.has(id)) this.fxm.disablePlayer(id);
    this.loop.disable(id);
  }
  private syncActivation(): void {
    for (const id of this.source.callbackOrder) {
      if (this.active(id)) this.activateComponent(id); else this.deactivateComponent(id);
    }
  }
  setActive(path: string, active: boolean): void {
    const before = new Map(this.source.callbackOrder.map(id => [id, this.active(id)]));
    this.fxm.setNodeActive(path, active);
    // Nested SetActive during parent OnEnable must only notify components
    // whose hierarchy activation changed; it must not awaken pending siblings.
    for (const id of this.source.callbackOrder) {
      const after = this.active(id);
      if (after === before.get(id)) continue;
      if (after) this.activateComponent(id); else this.deactivateComponent(id);
    }
  }

  activate(): void { this.callbacksActivated = true; this.syncActivation(); }
  restartTarget(path: string, onlyIfStopped = false): void {
    const player = this.source.players.find(value => value.nodePath === path);
    if (player && this.enabled.has(player.id)) this.fxm.restartPlayer(player.id, onlyIfStopped);
    else {
      const delay = this.source.delays.find(value => value.nodePath === path);
      if (delay && this.enabled.has(delay.id)) this.delays.get(delay.id)!.restart();
    }
  }
  stopTargets(ids: readonly string[], onlyIfRunning = false): string[] {
    const stopped: string[] = [];
    for (const id of ids) {
      const delay = this.delays.get(id);
      if (!delay) stopped.push(...this.fxm.stopTargets([id], onlyIfRunning));
      else if (!onlyIfRunning || delay.snapshot().onUpdate) {
        delay.stop();
        stopped.push(id);
      }
    }
    return stopped;
  }
  updateDistanceSort(id: string): void {
    const sorter = this.distanceSorters.get(id);
    if (!sorter) throw new Error('Missing original DistanceSort');
    sorter.update();
  }
  playAnimation(name: string, loop: boolean, speed: number): void {
    if (!this.animation) throw new Error('Original manual Animator binding is required');
    this.animation.play(name, loop, speed);
  }
  advanceAnimation(delta: number): void {
    if (!this.animation) throw new Error('Original manual Animator binding is required');
    this.animation.update(delta);
  }
  get animationEnded(): boolean {
    if (!this.animation) throw new Error('Original manual Animator binding is required');
    return this.animation.isAnimationEnd;
  }
  setFrameClock(delta: number, externalScale: number): void {
    if (![delta, externalScale].every(value => Number.isFinite(value) && value >= 0)) throw new Error('Explicit original lifecycle clock is required');
    this.delta = Math.fround(delta); this.externalScale = Math.fround(externalScale);
  }
  /** The optional callback runs inside the original early manager Update phase,
   * after Unity's current component list has been selected. */
  update(beforeComponents?: () => void): void {
    const returns = [...this.delayedWorldReturns];
    this.loop.update(beforeComponents);
    // NKC_FX_ACTIVE_ON_WORLD_SPACE.ReParent invokes its restoration one frame later.
    for (const path of returns) if (this.delayedWorldReturns.delete(path)) this.fxm.setDelayedWorldParent(path, false);
  }
  delayedCalls(): void { this.loop.delayedCalls(); }
  lateUpdate(): void { this.loop.lateUpdate(); }
  snapshot() { return { ...this.fxm.snapshot(), delays: Object.fromEntries([...this.delays].map(([id, delay]) => [id, delay.snapshot()])),
    distanceSorters: Object.fromEntries([...this.distanceSorters].map(([id, sorter]) => [id, sorter.snapshot()])),
    ...(this.animator && this.animation ? { manualAnimator: this.animator.snapshot(), animation: this.animation.snapshot() } : {}) }; }
}
