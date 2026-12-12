import { CharacterSpineSoundQueue, type NativeSoundPlaybackSource } from "./characterSpineSoundQueue.ts";

export interface NativeSoundResource<TClip> {
  readonly identity: { readonly bundle: string; readonly asset: string };
  readonly clip: TClip | null;
}
export interface NativeSoundRequestSource<TClip> extends NativeSoundPlaybackSource {
  readonly resource: NativeSoundResource<TClip> | null;
  /** Assign after OpenResource succeeds/returns; closes the previous resource. */
  setResource(resource: NativeSoundResource<TClip> | null): void;
  setClip(clip: TClip): void;
  setLoop(loop: boolean): void;
  setStartTime(time: number): void;
  setTrack(track: "sound" | "voice"): void;
}
export interface NativeSoundRequest {
  readonly bundle: string;
  readonly asset: string;
  readonly track: "sound" | "voice";
  readonly gameUnitUid: number;
  readonly clearVoice: boolean;
  readonly ignoreSameVoice: boolean;
  readonly localVolume: number;
  readonly positionX: number;
  readonly focusRange: number;
  readonly loop: boolean;
  readonly reserveTime: number;
  readonly startTime: number;
  readonly delay: number;
}
export interface NativeSoundRequestBackend<TClip> {
  /** Preload browser assets before advancing the game clock. These operations
   * correspond to the client's synchronous resource path, not async placeholders. */
  isBundleAvailable(bundle: string, asset: string): boolean;
  openSource(): NativeSoundRequestSource<TClip>;
  openResource(bundle: string, asset: string): NativeSoundResource<TClip> | null;
  readState(): { readonly sceneAvailable: boolean; readonly rootAvailable: boolean; readonly powerSave: boolean; readonly jukeboxMode: boolean };
}

/** Long NKCSoundManager.PlaySound, without optional captions/custom mixer names.
 * String-to-bundle lookup precedes this overload and retains its case rules. */
export class CharacterSpineSoundRequests<TClip> {
  private uidIndex: number;
  private readonly queue: CharacterSpineSoundQueue;
  private readonly backend: NativeSoundRequestBackend<TClip>;
  constructor(queue: CharacterSpineSoundQueue, backend: NativeSoundRequestBackend<TClip>, initialUid: number) {
    if (!Number.isInteger(initialUid) || initialUid < -2147483648 || initialUid > 2147483647)
      throw new Error("Original sound UID origin must be Int32");
    this.queue = queue; this.backend = backend; this.uidIndex = initialUid;
  }
  get nextUid(): number { return this.uidIndex; }
  play(request: NativeSoundRequest): number {
    const state = this.backend.readState();
    if (state.sceneAvailable && state.powerSave && !state.jukeboxMode) return 0;
    if (!state.rootAvailable || !this.backend.isBundleAvailable(request.bundle, request.asset)) return 0;
    if (request.ignoreSameVoice && this.queue.hasDuplicateAsset(request.asset)) return 0;
    const source = this.backend.openSource();
    const uid = this.uidIndex; this.uidIndex = (this.uidIndex + 1) | 0;
    source.setTrack(request.track);
    if (request.clearVoice) this.queue.clearVoice(request.gameUnitUid);
    const resource = this.backend.openResource(request.bundle, request.asset);
    source.setResource(resource);
    // Original pool path does not clear a prior AudioSource.clip when the new
    // resource is null or has no AudioClip. Do not silently substitute a clip.
    if (resource?.clip !== null && resource?.clip !== undefined) source.setClip(resource.clip);
    source.setLoop(request.loop); source.setStartTime(Math.fround(request.startTime));
    this.queue.submit({ uid, track: request.track, gameUnitUid: request.gameUnitUid,
      resourceIdentity: resource?.identity ?? null, localVolume: Math.fround(request.localVolume),
      positionX: Math.fround(request.positionX), focusRange: Math.fround(request.focusRange),
      delay: Math.fround(request.delay), remaining: Math.fround(request.reserveTime), played: false, source });
    return uid;
  }
}
