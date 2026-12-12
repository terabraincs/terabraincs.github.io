import { CharacterSpineSoundSession } from "./characterSpineSoundSession.ts";
import { CharacterSpineSoundFrameQueue } from "./characterSpineSoundFrameQueue.ts";
import { CharacterSpineSoundMotion, type NativeSoundMotionCommand } from "./characterSpineSoundMotion.ts";
import type { NativePreparedPcmClip } from "./characterSpineSoundAssets";
import type { NativePreparedSoundResource } from "./characterSpineSoundAssets";
import type { NativeSoundVolumeContext } from "./characterSpineSoundManager";
import type { NativeSoundRequest } from "./characterSpineSoundRequests";
import type { NativeSoundMixerGroupName } from "./characterSpineSoundGraph";

export interface NativeSoundSessionHostState extends NativeSoundVolumeContext {
  sceneAvailable: boolean;
  rootAvailable: boolean;
  soundGroup: number;
  voiceGroup: number;
}
/** Exact queries audited/prepared by the asset provider. Unknown queries fail;
 * they must not become guessed missing bundles or late asynchronous fetches. */
export interface NativeSoundSessionLookup {
  bundle: string;
  asset: string;
  available: boolean;
  resource: NativePreparedSoundResource | null;
}
export interface NativeSoundSessionStreamOptions {
  lookups: readonly NativeSoundSessionLookup[];
  /** Exact asset-only name mappings prepared with the same resource context. */
  soundBundles?: readonly (readonly [string, string])[];
  state: NativeSoundSessionHostState;
  initialUid: number;
  initialPoolSize: number;
  mixerVolumes?: Partial<Record<NativeSoundMixerGroupName, number>>;
}
export type NativeSoundSessionUpdate = { frame: number; tag?: string } & (
  { kind: "request"; request: NativeSoundRequest }
  | { kind: "motion"; commands: readonly NativeSoundMotionCommand[] }
  | { kind: "stop"; uid: number }
  | { kind: "stop-all" | "mixer-update" | "observe" }
  /** Captured WINMM.timeGetTime uint32 from the native scheduler. Omission
   * leaves that boundary unknown; output samples are not a replacement. */
  | { kind: "sources-update"; tick?: number }
  | { kind: "manager-update"; delta: number }
  | { kind: "context"; state: Partial<NativeSoundSessionHostState> }
  | { kind: "listener"; paused: boolean }
);
export interface NativeSoundSessionObservation {
  kind: "update" | "render";
  frame: number;
  tag?: string;
  uid?: number;
  state: ReturnType<CharacterSpineSoundSessionStream["snapshot"]>;
}
const key = (bundle: string, asset: string): string => JSON.stringify([bundle, asset]);
function validateState(state: Partial<NativeSoundSessionHostState>): void {
  for (const [name, value] of Object.entries(state)) {
    if (["sceneAvailable", "rootAvailable", "soundMuted", "powerSave", "jukeboxMode"].includes(name)) {
      if (typeof value !== "boolean") throw new Error("Invalid native sound context flag");
    } else if (["soundGroup", "voiceGroup"].includes(name)) {
      if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value >= 6) throw new Error("Invalid original sound leaf");
    } else if (!["cameraX", "allVolume", "soundVolume", "voiceVolume"].includes(name) || typeof value !== "number" || !Number.isFinite(Math.fround(value)))
      throw new Error("Invalid native sound context value");
  }
}
/** All requests, pools, source channels and mixer state stay on one output
 * clock. Commands use caller-supplied integer frames and native phase order. */
export class CharacterSpineSoundSessionStream {
  readonly session: CharacterSpineSoundSession;
  readonly motion: CharacterSpineSoundMotion<NativePreparedPcmClip>;
  private readonly clock: CharacterSpineSoundFrameQueue<NativeSoundSessionUpdate>;
  private readonly state: NativeSoundSessionHostState;
  private readonly lookups = new Map<string, NativeSoundSessionLookup>();
  private readonly soundBundles = new Map<string, string>();
  private readonly onUpdate?: (observation: NativeSoundSessionObservation) => void;
  private disposed = false;
  constructor(rate: number, options: NativeSoundSessionStreamOptions, firstFrame = 0,
    onUpdate?: (observation: NativeSoundSessionObservation) => void) {
    validateState(options.state); this.state = { ...options.state }; this.onUpdate = onUpdate;
    for (const row of options.lookups) {
      const identity = key(row.bundle, row.asset);
      if (this.lookups.has(identity)) throw new Error("Duplicate prepared native sound query");
      this.lookups.set(identity, { ...row });
    }
    const get = (bundle: string, asset: string): NativeSoundSessionLookup => {
      const row = this.lookups.get(key(bundle, asset));
      if (!row) throw new Error("Unprepared native sound query");
      return row;
    };
    this.session = new CharacterSpineSoundSession({ outputRate: rate, initialUid: options.initialUid,
      initialPoolSize: options.initialPoolSize, mixerVolumes: options.mixerVolumes, firstFrame,
      readVolumeContext: () => this.state, readRequestState: () => this.state,
      groupForTrack: track => track === "voice" ? this.state.voiceGroup : this.state.soundGroup,
      resources: { isBundleAvailable: (bundle, asset) => get(bundle, asset).available,
        openResource: (bundle, asset) => get(bundle, asset).resource,
        // Prepared immutable PCM belongs to the transport packet until dispose.
        // Native resource reference counts/unload timers are not emulated here.
        closeResource() {},
      },
    });
    const names = this.soundBundles;
    for (const [asset, bundle] of options.soundBundles ?? []) {
      if (names.has(asset)) throw new Error("Duplicate prepared native sound name");
      if (bundle) get(bundle, asset);
      names.set(asset, bundle);
    }
    this.motion = new CharacterSpineSoundMotion(this.session.requests, this.session.queue, { bundleFor(asset) {
      const bundle = names.get(asset);
      if (bundle === undefined) throw new Error("Unprepared native motion sound name");
      return bundle;
    } });
    this.clock = new CharacterSpineSoundFrameQueue(firstFrame);
  }
  snapshot() {
    const session = this.session;
    const row = (sound: typeof session.queue.active[number]) => ({ uid: sound.uid, played: sound.played, remaining: sound.remaining });
    return { live: session.queue.active.map(row), reserved: session.queue.reserved.map(row),
      pool: session.backend.pooled.map(source => source.id), routes: session.routing.routes,
      sources: session.backend.sources.map(source => ({ id: source.id, active: source.active, playing: source.playing,
        timeSamples: source.timeSamples, volume: source.sourceVolume, asset: source.resource?.identity.asset ?? null })),
      trackedSoundUids: this.motion.trackedOwners(), schedulerClock: session.backend.schedulerClock,
      suspension: session.graph.suspension.state, compressors: session.graph.compressors.map(compressor => compressor.state) };
  }
  schedule(updates: readonly NativeSoundSessionUpdate[]): void {
    if (this.disposed) throw new Error("Native sound session disposed");
    for (const update of updates) {
      if (update.kind === "context") validateState(update.state);
      else if (update.kind === "manager-update") {
        if (!Number.isFinite(Math.fround(update.delta)) || update.delta < 0) throw new Error("Invalid sound manager delta");
      } else if (update.kind === "listener") {
        if (typeof update.paused !== "boolean") throw new Error("Invalid listener state");
      } else if (update.kind === "sources-update") {
        if (update.tick !== undefined && (!Number.isInteger(update.tick) || update.tick < 0 || update.tick > 0xffffffff))
          throw new Error("Invalid native virtual scheduler tick");
      } else if (update.kind === "stop") {
        if (!Number.isInteger(update.uid)) throw new Error("Invalid sound UID");
      } else if (update.kind === "motion") {
        for (const command of update.commands) {
          if (!["sound", "sound-stop", "reset"].includes(command.kind)) throw new Error("Invalid native motion sound command");
          if (command.kind === "sound" && !this.soundBundles.has(command.plan.soundName)) throw new Error("Unprepared native motion sound name");
        }
      } else if (!["request", "stop-all", "sources-update", "mixer-update", "observe"].includes(update.kind)) throw new Error("Invalid native sound update");
    }
    this.clock.schedule(updates.map(update => update.kind === "context" ? { ...update, state: { ...update.state } }
      : update.kind === "request" ? { ...update, request: { ...update.request } }
      : update.kind === "motion" ? { ...update, commands: update.commands.map(command => command.kind === "reset" ? { ...command }
        : command.kind === "sound-stop" ? { ...command, owner: { ...command.owner } }
        : { ...command, owner: { ...command.owner }, plan: { ...command.plan, voice: command.plan.voice ? { ...command.plan.voice } : null } }) }
      : { ...update }));
  }
  private apply = (update: NativeSoundSessionUpdate): void => {
    let uid: number | undefined;
    switch (update.kind) {
      case "request": uid = this.session.requests.play(update.request); break;
      case "motion": this.motion.process(update.commands); break;
      case "stop": this.session.queue.stop(update.uid); break;
      case "stop-all": this.motion.reset(); break;
      case "manager-update": this.session.updateManager(update.delta); break;
      case "sources-update": this.session.updateSources(update.tick); break;
      case "mixer-update": this.session.updateMixer(); break;
      case "context": Object.assign(this.state, update.state); break;
      case "listener": this.session.backend.setListenerPaused(update.paused); break;
    }
    this.onUpdate?.({ kind: "update", frame: update.frame, tag: update.tag, uid, state: this.snapshot() });
  };
  process(output: Float32Array, firstFrame: number): void {
    if (this.disposed) throw new Error("Native sound session disposed");
    if (output.length % 2) throw new Error("Original session stream requires stereo output");
    this.clock.begin(firstFrame); this.clock.drain(firstFrame, this.apply);
    const end = firstFrame + output.length / 2;
    for (let cursor = firstFrame; cursor < end;) {
      const next = Math.min(end, this.clock.nextScheduledFrame ?? end);
      this.session.process(output.subarray((cursor - firstFrame) * 2, (next - firstFrame) * 2), cursor);
      cursor = next; if (cursor < end) this.clock.drain(cursor, this.apply);
    }
    this.clock.end(output.length / 2);
  }
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true; this.motion.reset(); this.session.dispose(); this.lookups.clear(); this.soundBundles.clear();
  }
}
