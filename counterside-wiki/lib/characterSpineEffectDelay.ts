export interface CharacterFxDelaySequence {
  readonly enabled: boolean;
  readonly type: 0 | 1 | 3 | 4 | 5 | 6 | 7 | 8;
  readonly start: number;
  readonly target: string;
  /** The single player call bound to the source NKC_FX_EVENT for type 8. */
  readonly restartMode?: "activate" | "if-stopped";
  /** Ordered Restart() listeners on a single NKC_FX_EVENT. */
  readonly restartTargets?: readonly string[];
}
export interface CharacterFxDelaySource {
  readonly duration: number;
  readonly timeScale: number;
  readonly gameTimeScale: number;
  readonly autoStart: boolean;
  readonly autoDisable: boolean;
  readonly loop: boolean;
  readonly enabled: boolean;
  readonly sequence: readonly CharacterFxDelaySequence[];
}
export interface CharacterFxDelayTargets {
  readonly isActive: (target: string) => boolean;
  /** Execute the actual target activation lifecycle synchronously. */
  readonly setActive: (target: string, active: boolean) => void;
  /** GameObject.SetActive(false), including the host's OnDisable callback. */
  readonly disableHost: () => void;
  readonly restart?: (target: string, onlyIfStopped?: boolean) => void;
  readonly play?: (target: string) => void;
  readonly stop?: (target: string) => void;
  readonly worldParent?: (target: string, detach: boolean) => void;
}

const f = Math.fround;

/** Original NKC_FX_DELAY_EXECUTER's Enable/Disable sequences, in a playing app.
 * The caller supplies Awake/OnEnable and Update(float)/UpdateInternal phases;
 * this class does not invent Unity PlayerLoop ordering or target FXM callbacks.
 * The source List.Sort order matters when several cues share a start time.
 */
export class CharacterSpineEffectDelay {
  private readonly source: CharacterFxDelaySource;
  private readonly targets: CharacterFxDelayTargets;
  private pending: number[] = [];
  private original: number[] = [];
  private playbackTime = 0;
  private onUpdate = false;
  private isPlaying = false;
  private isStopped = true;
  private initialized = false;
  private useGameUpdate = false;

  constructor(source: CharacterFxDelaySource, targets: CharacterFxDelayTargets) {
    if (!source || !Array.isArray(source.sequence)) throw new Error('Missing original delay sequence');
    for (const name of ['duration', 'timeScale', 'gameTimeScale'] as const)
      if (!Number.isFinite(source[name]) || source[name] < 0) throw new Error(`Invalid original delay ${name}`);
    for (const name of ['autoStart', 'autoDisable', 'loop', 'enabled'] as const)
      if (typeof source[name] !== 'boolean') throw new Error(`Missing original delay flag ${name}`);
    for (const entry of source.sequence) {
      if (typeof entry.enabled !== 'boolean' || ![0, 1, 3, 4, 5, 6, 7, 8].includes(entry.type)
        || ((entry.type === 6 || entry.type === 7) && !targets.worldParent)
        || ((entry.type === 3 || entry.type === 8) && !targets.restart) || (entry.type === 4 && !targets.play)
        || (entry.restartTargets !== undefined
          ? entry.type !== 8 || entry.restartMode !== undefined || !Array.isArray(entry.restartTargets)
            || !entry.restartTargets.length || entry.restartTargets.some((path: unknown) =>
              typeof path !== 'string' || !path.startsWith(entry.target + '/') || typeof targets.isActive(path) !== 'boolean')
          : entry.type === 8 && entry.restartMode !== 'activate' && entry.restartMode !== 'if-stopped')
        || (entry.type === 5 && !targets.stop) || !Number.isFinite(entry.start)
        || typeof entry.target !== 'string' || !entry.target || typeof targets.isActive(entry.target) !== 'boolean')
        throw new Error('Unaudited delay action or unresolved original GameObject binding');
    }
    this.targets = targets;
    this.source = { ...source, duration: f(source.duration), timeScale: f(source.timeScale), gameTimeScale: f(source.gameTimeScale),
      sequence: source.sequence.map(entry => ({ ...entry, start: f(entry.start) })) };
  }

  init(): void {
    // These two writes precede even the already-initialized early return.
    this.isPlaying = false;
    this.isStopped = true;
    if (this.initialized || !this.source.sequence.length) return;
    this.pending = this.source.sequence.flatMap((entry, index) => entry.enabled ? [index] : []);
    // All accepted bindings exist. The native null-target mutation/log branch is
    // deliberately rejected before construction rather than replaced by a no-op.
    this.initialized = this.pending.length > 0;
    this.sortSequence();
    this.original = [...this.pending];
  }

  private sortSequence(): void {
    const list = this.pending;
    const time = (cue: number) => this.source.sequence[cue].start;
    const swap = (a: number, b: number) => { [list[a], list[b]] = [list[b], list[a]]; };
    const swapIfGreater = (a: number, b: number) => { if (time(list[a]) > time(list[b])) swap(a, b); };
    const sortSmall = (low: number, high: number) => {
      if (high - low <= 2) {
        if (high > low + 1) swapIfGreater(low, high - 1);
        swapIfGreater(low, high);
        if (high > low + 1) swapIfGreater(high - 1, high);
        return;
      }
      for (let index = low + 1; index <= high; index++) {
        const cue = list[index];
        let previous = index - 1;
        while (previous >= low && time(cue) < time(list[previous])) {
          list[previous + 1] = list[previous];
          previous--;
        }
        list[previous + 1] = cue;
      }
    };
    const downHeap = (low: number, index: number, length: number) => {
      const cue = list[low + index];
      while (index * 2 + 1 < length) {
        let child = index * 2 + 1;
        if (child + 1 < length && time(list[low + child]) < time(list[low + child + 1])) child++;
        if (time(cue) >= time(list[low + child])) break;
        list[low + index] = list[low + child];
        index = child;
      }
      list[low + index] = cue;
    };
    // Unity Mono's ArraySortHelper uses a median-of-three pivot and insertion
    // sort for partitions of 16 or fewer entries. Equal cues can change order.
    const sort = (low: number, high: number, depth: number) => {
      while (low < high) {
        const length = high - low + 1;
        if (length <= 16) { sortSmall(low, high); return; }
        if (!depth) {
          for (let index = Math.floor(length / 2) - 1; index >= 0; index--) downHeap(low, index, length);
          for (let end = high; end > low; end--) { swap(low, end); downHeap(low, 0, end - low); }
          return;
        }
        const middle = low + Math.floor((high - low) / 2);
        swapIfGreater(low, middle);
        swapIfGreater(low, high);
        swapIfGreater(middle, high);
        const pivot = time(list[middle]);
        swap(middle, high - 1);
        let left = low, right = high - 1;
        while (left < right) {
          do { left++; } while (time(list[left]) < pivot);
          do { right--; } while (pivot < time(list[right]));
          if (left < right) swap(left, right);
        }
        swap(left, high - 1);
        depth--;
        sort(left + 1, high, depth);
        high = left - 1;
      }
    };
    if (list.length > 1) sort(0, list.length - 1, 2 * (Math.floor(Math.log2(list.length)) + 1));
  }

  onEnable(): void {
    if (this.initialized && this.source.autoStart) { this.resetSequence(); this.restart(); }
  }
  onDisable(): void { this.stop(); }
  setUseGameUpdate(value: boolean): void { this.useGameUpdate = value; }
  restart(request?: boolean): void {
    if (request !== undefined && (!request || this.onUpdate)) return;
    this.pending = [...this.original]; this.playbackTime = 0; this.play();
  }
  play(): void { this.isPlaying = true; this.isStopped = false; this.onUpdate = true; }
  pause(): void { this.onUpdate = false; }
  stop(request?: boolean): void {
    if (request !== undefined && (!request || !this.onUpdate)) return;
    if (this.isStopped) return;
    this.isStopped = true; this.isPlaying = false; this.onUpdate = false; this.playbackTime = 0;
    this.pending = [...this.original]; this.resetSequence();
  }
  update(delta: number, gameTimeScale = this.source.gameTimeScale): void {
    if (!this.useGameUpdate) this.updateInternal(delta, gameTimeScale);
  }
  updateInternal(delta: number, gameTimeScale = this.source.gameTimeScale): void {
    if (!Number.isFinite(delta) || !Number.isFinite(gameTimeScale) || gameTimeScale < 0) throw new Error('Explicit original delay clock is required');
    // The Mono local rounds once after both multiplications. Game updates omit
    // GameTimeScale because the caller has already applied the game's clock.
    const scaled = f(f(delta) * this.source.timeScale * (this.useGameUpdate ? 1 : f(gameTimeScale)));
    if (!this.onUpdate || !this.initialized) return;
    // Original checks the previous time, strictly >, before adding this frame.
    if (this.source.duration < this.playbackTime) { this.complete(); return; }
    this.playbackTime = f(this.playbackTime + scaled);
    this.execute();
  }
  private complete(): void {
    if (this.source.loop) {
      this.pending = [...this.original];
      this.playbackTime = f(this.playbackTime - this.source.duration);
      // Original calls Clamp but discards its return; do not clamp this value.
      this.execute();
    } else {
      this.playbackTime = this.source.duration;
      this.execute(); this.stop();
      if (this.source.autoDisable) this.targets.disableHost();
    }
  }
  private execute(): void {
    if (!this.source.enabled) return;
    for (let index = 0; index < this.pending.length; index++) {
      const entry = this.source.sequence[this.pending[index]];
      if (!entry.enabled || entry.start > this.playbackTime) return;
      if (entry.type === 8 && entry.restartTargets) {
        // One UnityEvent invokes all listeners before the queue advances.
        for (const path of entry.restartTargets) this.targets.restart!(path);
      } else if (entry.type === 8) {
        if (entry.restartMode === 'activate') this.targets.setActive(entry.target, true);
        this.targets.restart!(entry.target, entry.restartMode === 'if-stopped');
      } else if (entry.type === 3) this.targets.restart!(entry.target);
      else if (entry.type === 4) this.targets.play!(entry.target);
      else if (entry.type === 5) this.targets.stop!(entry.target);
      else if (entry.type === 6 || entry.type === 7) this.targets.worldParent!(entry.target, entry.type === 6);
      else this.targets.setActive(entry.target, entry.type === 0);
      // Native IL043D..044C removes then increments: the shifted next entry is
      // skipped in this call, even when it has the same start time.
      this.pending.splice(index, 1);
    }
  }
  resetSequence(): void {
    if (!this.initialized) return;
    for (const index of this.pending) {
      const entry = this.source.sequence[index];
      if (entry.enabled && entry.type === 0 && this.targets.isActive(entry.target)) this.targets.setActive(entry.target, false);
    }
  }
  snapshot() {
    return { playbackTime: this.playbackTime, onUpdate: this.onUpdate, isPlaying: this.isPlaying, isStopped: this.isStopped,
      initialized: this.initialized, useGameUpdate: this.useGameUpdate, enabled: this.source.enabled,
      pending: [...this.pending], original: [...this.original], sequenceEnabled: this.source.sequence.map(entry => entry.enabled) };
  }
}
