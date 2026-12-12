import { CharacterSpineSoundPlayback } from "./characterSpineSoundPlayback.ts";
import { nativeSoundVirtualUpdateDelta } from "./characterSpineSoundVirtualVoice.ts";
import type { NativePreparedPcmClip } from "./characterSpineSoundAssets";
import type { NativeSoundRequestBackend, NativeSoundRequestSource, NativeSoundResource } from "./characterSpineSoundRequests";

type Resource = NativeSoundResource<NativePreparedPcmClip>;
export interface NativeSoundBackendResources {
  isBundleAvailable(bundle: string, asset: string): boolean;
  openResource(bundle: string, asset: string): Resource | null;
  closeResource(resource: Resource): void;
}
export interface NativeSoundBackendRouting {
  created(id: number): void;
  opened(id: number): void;
  closed(id: number): void;
  destroyed(id: number): void;
  beforePlay(id: number, track: "sound" | "voice"): void;
  started?(id: number): void;
}

/** One original SoundData/AudioSource allocation, retained in the FIFO pool.
 * Unit/DE requests use startTime=delay=0. Source outputs remain separate so the
 * mixer receives its independently verified connection order. */
export class CharacterSpineSoundBackendSource implements NativeSoundRequestSource<NativePreparedPcmClip> {
  readonly id: number;
  private exists = true;
  private activated = true;
  private currentResource: Resource | null = null;
  private currentClip: NativePreparedPcmClip | null = null;
  private playback: CharacterSpineSoundPlayback | null = null;
  private volume = 1;
  private loop = false;
  private track: "sound" | "voice" = "sound";
  private listenerPaused = false;
  private readonly outputRate: number;
  private readonly returnToPool: (source: CharacterSpineSoundBackendSource) => void;
  private readonly release: (resource: Resource) => void;
  private readonly routing: NativeSoundBackendRouting | undefined;
  constructor(id: number, outputRate: number, returnToPool: (source: CharacterSpineSoundBackendSource) => void,
    release: (resource: Resource) => void, routing?: NativeSoundBackendRouting) {
    this.id = id; this.outputRate = outputRate; this.returnToPool = returnToPool; this.release = release;
    this.routing = routing; routing?.created(id);
  }
  get available(): boolean { return this.exists; }
  get active(): boolean { return this.activated; }
  get playing(): boolean { return this.exists && this.activated && (this.playback?.state.playing ?? false); }
  get resource(): Resource | null { return this.currentResource; }
  get clip(): NativePreparedPcmClip | null { return this.currentClip; }
  get soundTrack(): "sound" | "voice" { return this.track; }
  get sourceVolume(): number { return this.volume; }
  get timeSamples(): number { return this.playback?.state.timeSamples ?? 0; }
  open(): void { this.activated = true; this.playback?.control("open"); this.routing?.opened(this.id); }
  setResource(resource: Resource | null): void {
    if (this.currentResource) this.release(this.currentResource);
    this.currentResource = resource;
  }
  setClip(clip: NativePreparedPcmClip): void {
    if (this.playing) throw new Error("Live clip reassignment is outside the original pooled request path");
    this.currentClip = clip;
  }
  setLoop(loop: boolean): void {
    if (this.playing) throw new Error("Live loop reassignment is outside the original pooled request path");
    this.loop = loop;
  }
  setStartTime(time: number): void {
    if (Math.fround(time) !== 0) throw new Error("Nonzero start time requires the original source seek path");
  }
  setTrack(track: "sound" | "voice"): void { this.track = track; }
  setVolume(volume: number): void {
    const value = Math.fround(volume);
    if (!Number.isFinite(value)) throw new Error("Invalid native source volume");
    this.volume = Math.max(0, Math.min(1, value)); this.playback?.setVolume(this.volume);
  }
  play(delay: number): void {
    if (Math.fround(delay) !== 0) throw new Error("Delayed source playback requires the original DSP scheduling path");
    // Low PlaySound assigns the mixer after source volume and before Play,
    // including requests whose clip is null. Reserving alone does not assign it.
    if (this.exists) this.routing?.beforePlay(this.id, this.track);
    if (!this.exists || !this.activated || !this.currentClip) return;
    const clip = this.currentClip;
    this.playback = new CharacterSpineSoundPlayback(clip.pcm, clip.sampleRate, this.outputRate, this.loop, this.volume);
    if (this.listenerPaused) this.playback.control("listener-pause");
    this.playback.control("play");
    this.routing?.started?.(this.id);
  }
  stop(): void { this.playback?.control("stop"); }
  close(): void {
    if (!this.exists) { this.unload(); return; }
    this.activated = false; this.playback?.control("close");
    this.routing?.closed(this.id);
    // CloseSoundData retains resource, clip and source settings in the pool.
    this.returnToPool(this);
  }
  setListenerPaused(paused: boolean): void {
    this.listenerPaused = paused; this.playback?.control(paused ? "listener-pause" : "listener-unpause");
  }
  mainUpdate(): void { this.playback?.mainUpdate(); }
  process(output: Float32Array): void {
    if (this.exists && this.activated && this.playback) this.playback.process(output);
    else output.fill(0);
  }
  /** External GameObject destruction, distinct from CloseSoundData. */
  destroy(): void { this.exists = false; this.playback = null; this.routing?.destroyed(this.id); }
  unload(): void {
    if (this.currentResource) this.release(this.currentResource);
    this.currentResource = null; this.currentClip = null; this.playback = null; this.exists = false; this.activated = false;
    this.routing?.destroyed(this.id);
  }
}

/** Synchronous backend for the original request manager. Resource preparation
 * happens before construction/use; this class neither fetches nor retimes plays. */
export class CharacterSpineSoundBackend implements NativeSoundRequestBackend<NativePreparedPcmClip> {
  private readonly pool: CharacterSpineSoundBackendSource[] = [];
  private readonly allocated: CharacterSpineSoundBackendSource[] = [];
  private readonly rate: number;
  private readonly resources: NativeSoundBackendResources;
  private readonly read: NativeSoundRequestBackend<NativePreparedPcmClip>["readState"];
  private listenerPaused = false;
  private schedulerTick: number | null = null;
  private schedulerElapsed: number | null = null;
  private readonly routing: NativeSoundBackendRouting | undefined;
  constructor(outputRate: number, resources: NativeSoundBackendResources,
    readState: NativeSoundRequestBackend<NativePreparedPcmClip>["readState"], initialPoolSize: number, routing?: NativeSoundBackendRouting) {
    if ((outputRate !== 44100 && outputRate !== 48000) || !Number.isSafeInteger(initialPoolSize) || initialPoolSize < 0)
      throw new Error("Invalid original sound backend configuration");
    this.rate = outputRate; this.resources = resources; this.read = readState; this.routing = routing;
    for (let index = 0; index < initialPoolSize; index++) this.create().close();
  }
  get sources(): readonly CharacterSpineSoundBackendSource[] { return [...this.allocated]; }
  get pooled(): readonly CharacterSpineSoundBackendSource[] { return [...this.pool]; }
  /** Only observed native main-thread ticks establish this clock. The first
   * tick has no known predecessor; neither DSP frames nor game delta fills it.
   * This clock does not select or advance virtual voices by itself. */
  get schedulerClock(): { tick: number | null; elapsed: number | null } {
    return { tick: this.schedulerTick, elapsed: this.schedulerElapsed };
  }
  readState(): ReturnType<NativeSoundRequestBackend<NativePreparedPcmClip>["readState"]> { return this.read(); }
  isBundleAvailable(bundle: string, asset: string): boolean { return this.resources.isBundleAvailable(bundle, asset); }
  openResource(bundle: string, asset: string): Resource | null { return this.resources.openResource(bundle, asset); }
  private create(): CharacterSpineSoundBackendSource {
    const source = new CharacterSpineSoundBackendSource(this.allocated.length, this.rate,
      source => this.pool.push(source), resource => this.resources.closeResource(resource), this.routing);
    source.setListenerPaused(this.listenerPaused); this.allocated.push(source); return source;
  }
  openSource(): CharacterSpineSoundBackendSource {
    let source = this.pool.shift();
    // Original recovers this invalid entry with a new allocation, rather than
    // consuming the next valid pooled entry in the same call.
    if (source && !source.available) { source.unload(); source = undefined; }
    source ??= this.create(); source.open(); return source;
  }
  setListenerPaused(paused: boolean): void {
    this.listenerPaused = paused; for (const source of this.allocated) source.setListenerPaused(paused);
  }
  mainUpdate(tick?: number): void {
    if (tick !== undefined) {
      // Validate even the first tick through the original uint32 clock rule.
      const elapsed = nativeSoundVirtualUpdateDelta(this.schedulerTick ?? tick, tick);
      this.schedulerElapsed = this.schedulerTick === null ? null : elapsed;
      this.schedulerTick = tick;
    } else {
      // An unobserved update breaks continuity. Retaining the old tick would
      // falsely combine multiple native scheduler invocations into one delta.
      this.schedulerTick = null; this.schedulerElapsed = null;
    }
    for (const source of this.allocated) if (source.available) source.mainUpdate();
  }
  dispose(): void { for (const source of this.allocated) source.unload(); this.pool.length = 0; }
}
