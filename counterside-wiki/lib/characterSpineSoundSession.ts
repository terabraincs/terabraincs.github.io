import { CharacterSpineSoundBackend } from "./characterSpineSoundBackend.ts";
import { CharacterSpineSoundRouting } from "./characterSpineSoundRouting.ts";
import { CharacterSpineSoundGraph } from "./characterSpineSoundGraph.ts";
import { CharacterSpineSoundQueue } from "./characterSpineSoundQueue.ts";
import { CharacterSpineSoundRequests } from "./characterSpineSoundRequests.ts";
import type { NativeSoundBackendResources } from "./characterSpineSoundBackend";
import type { NativeSoundMixerGroupName } from "./characterSpineSoundGraph";
import type { NativeSoundVolumeContext } from "./characterSpineSoundManager";
import type { NativePreparedPcmClip } from "./characterSpineSoundAssets";
import type { NativeSoundRequestBackend } from "./characterSpineSoundRequests";

export interface NativeSoundSessionOptions {
  outputRate: number;
  resources: NativeSoundBackendResources;
  readVolumeContext: () => NativeSoundVolumeContext;
  readRequestState: NativeSoundRequestBackend<NativePreparedPcmClip>["readState"];
  /** An available original leaf, resolved from the actual game/mixer context.
   * Dry output and direct parent-group routing need their separate paths. */
  groupForTrack: (track: "sound" | "voice") => number;
  initialUid: number;
  initialPoolSize: number;
  mixerVolumes?: Partial<Record<NativeSoundMixerGroupName, number>>;
  firstFrame?: number;
}

/** One prepared sound session. The game manager, Unity source update, mixer
 * update and DSP output are explicit phases, not one elapsed-time callback.
 * Callers must supply their verified phase order and output sample boundary. */
export class CharacterSpineSoundSession {
  readonly routing: CharacterSpineSoundRouting;
  readonly graph: CharacterSpineSoundGraph;
  readonly backend: CharacterSpineSoundBackend;
  readonly queue: CharacterSpineSoundQueue;
  readonly requests: CharacterSpineSoundRequests<NativePreparedPcmClip>;
  private buffers: Float32Array[] = [];
  constructor(options: NativeSoundSessionOptions) {
    this.graph = new CharacterSpineSoundGraph(options.outputRate, options.mixerVolumes, options.firstFrame ?? 0, 0, []);
    this.routing = new CharacterSpineSoundRouting(options.groupForTrack);
    this.backend = new CharacterSpineSoundBackend(options.outputRate, options.resources, options.readRequestState, options.initialPoolSize, {
      created: id => this.routing.created(id), opened: id => this.routing.opened(id),
      closed: id => this.routing.closed(id), destroyed: id => this.routing.destroyed(id),
      beforePlay: (id, track) => this.routing.beforePlay(id, track),
      started: id => { this.routing.started(id); this.graph.suspension.wake(); },
    });
    this.queue = new CharacterSpineSoundQueue(options.readVolumeContext);
    this.requests = new CharacterSpineSoundRequests(this.queue, this.backend, options.initialUid);
  }
  updateManager(delta: number): void { this.queue.update(delta); }
  updateSources(tick?: number): void { this.backend.mainUpdate(tick); }
  updateMixer(): void { this.graph.suspension.update(this.backend.sources.some(source => source.playing)); }
  process(output: Float32Array, firstFrame: number): void {
    if (output.length % 2) throw new Error("Original sound session requires stereo output");
    const sources = this.backend.sources;
    this.graph.growInputCount(sources.length);
    this.graph.setSourceRoutes(this.routing.routes);
    for (const source of sources) {
      let buffer = this.buffers[source.id];
      if (!buffer || buffer.length !== output.length) this.buffers[source.id] = buffer = new Float32Array(output.length);
      source.process(buffer);
    }
    this.graph.process(this.buffers, output, firstFrame);
  }
  stopAll(): void {
    for (const sound of [...this.queue.active, ...this.queue.reserved]) this.queue.stop(sound.uid);
  }
  dispose(): void { this.stopAll(); this.backend.dispose(); this.buffers = []; }
}
