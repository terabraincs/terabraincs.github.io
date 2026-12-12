export interface CharacterEffectPlayerLoopCallbacks {
  /** Original Update() clock selection belongs to the component implementation. */
  readonly update: () => void;
  readonly lateUpdate?: () => void;
  /** PLAYER.OnEnable's Invoke("Restart", 0); DELAY restarts synchronously. */
  readonly delayedRestart?: () => void;
}

/** Ordered callback dispatch for the verified FXM/DELAY source lifecycle.
 * Native 22-method tracing checks stable activation order, removal, deferred
 * additions during Update and both delayed-call phases. The caller must supply
 * the actual activation, manager and Animator phases, including synchronous
 * Awake/OnEnable/OnDisable. This is not a replacement for Unity's full loop.
 */
export class CharacterSpineEffectPlayerLoop {
  private readonly callbacks = new Map<string, CharacterEffectPlayerLoopCallbacks>();
  private readonly enabled = new Set<string>();
  private pending: string[] = [];
  private dispatching = false;
  private flushing = false;
  private earlyUpdate = false;
  private readonly removedInPhase = new Set<string>();

  constructor(entries: readonly { id: string; callbacks: CharacterEffectPlayerLoopCallbacks }[]) {
    for (const entry of entries) {
      if (!entry.id || this.callbacks.has(entry.id)) throw new Error('Unique original component identities are required');
      this.callbacks.set(entry.id, entry.callbacks);
    }
  }

  enable(id: string): void {
    const callbacks = this.require(id);
    if (this.enabled.has(id)) throw new Error('Duplicate original OnEnable notification');
    if (this.flushing) throw new Error('Activation during a delayed Restart requires a native ordering fixture');
    if (this.dispatching && this.removedInPhase.has(id) && !this.earlyUpdate)
      throw new Error('Disable/re-enable inside a component callback requires a native ordering fixture');
    this.enabled.add(id);
    if (callbacks.delayedRestart) this.pending.push(id);
  }

  disable(id: string): void {
    this.require(id);
    if (!this.enabled.has(id)) throw new Error('Duplicate original OnDisable notification');
    this.enabled.delete(id);
    if (this.dispatching) this.removedInPhase.add(id);
    // Original OnDisable cancels Invoke("Restart") synchronously.
    this.pending = this.pending.filter(value => value !== id);
  }

  private require(id: string): CharacterEffectPlayerLoopCallbacks {
    const callbacks = this.callbacks.get(id);
    if (!callbacks) throw new Error(`Unresolved original component ${id}`);
    return callbacks;
  }

  private dispatch(phase: 'update' | 'lateUpdate', beforeComponents?: () => void): void {
    if (this.dispatching || this.flushing) throw new Error('Recursive native loop dispatch is unsupported');
    this.dispatching = true;
    this.removedInPhase.clear();
    try {
      const entries = [...this.enabled];
      // An early manager callback is already inside ScriptRunBehaviourUpdate.
      // Native additions (including a removed/re-enabled component) wait for
      // the following Update, but join the later phases of this frame.
      try { this.earlyUpdate = phase === 'update'; beforeComponents?.(); }
      finally { this.earlyUpdate = false; }
      // Newly enabled components join the following phase, not the currently
      // iterating Update list. Disabling one removes its remaining callbacks.
      for (const id of entries) if (this.enabled.has(id) && !this.removedInPhase.has(id)) this.require(id)[phase]?.();
    } finally { this.dispatching = false; this.removedInPhase.clear(); }
  }

  update(beforeComponents?: () => void): void { this.dispatch('update', beforeComponents); }
  lateUpdate(): void { this.dispatch('lateUpdate'); }

  /** Call at Update.ScriptRunDelayedDynamicFrameRate and again at its
   * PostLateUpdate counterpart. Activation inside the first delayed phase
   * therefore restarts only in the second, after the first LateUpdate. */
  delayedCalls(): void {
    if (this.dispatching || this.flushing) throw new Error('Recursive delayed-call dispatch is unsupported');
    this.flushing = true;
    try {
      const pending = this.pending; this.pending = [];
      for (const id of pending) if (this.enabled.has(id)) this.require(id).delayedRestart!();
    } finally { this.flushing = false; }
  }

  snapshot() { return { enabled: [...this.enabled], pending: [...this.pending] }; }
}
