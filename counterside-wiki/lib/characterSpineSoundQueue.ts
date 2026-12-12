import { nativeSoundVolume, type NativeSoundVolumeContext } from "./characterSpineSoundManager.ts";

/** The backend owns the real clip, AudioSource-equivalent clamp, mixer and pool. */
export interface NativeSoundPlaybackSource {
  readonly available: boolean;
  readonly playing: boolean;
  setVolume(volume: number): void;
  play(delay: number): void;
  stop(): void;
  close(): void;
}
export interface NativePreparedSound {
  readonly uid: number;
  readonly track: "sound" | "voice";
  readonly gameUnitUid: number;
  /** OpenResource-normalized identity, retained while the source is reserved/live. */
  readonly resourceIdentity: { readonly bundle: string; readonly asset: string } | null;
  readonly positionX: number;
  readonly focusRange: number;
  readonly localVolume: number;
  readonly delay: number;
  readonly source: NativeSoundPlaybackSource;
  remaining: number;
  played: boolean;
}
const f = Math.fround;

/** Original NKCSoundManager sound/voice lists. Music and resource acquisition
 * are separate; this queue receives a fully prepared source from the caller. */
export class CharacterSpineSoundQueue {
  private readonly live: NativePreparedSound[] = [];
  private readonly pending: NativePreparedSound[] = [];
  private cameraX: number;
  private readonly readContext: () => NativeSoundVolumeContext;
  constructor(readContext: () => NativeSoundVolumeContext) {
    this.readContext = readContext;
    this.cameraX = f(readContext().cameraX);
  }
  get active(): readonly NativePreparedSound[] { return [...this.live]; }
  get reserved(): readonly NativePreparedSound[] { return [...this.pending]; }

  /** PlaySound's bIgnoreSameVoice compares the requested spelling with each
   * resource asset name, across both tracks and bundles, before allocating a UID. */
  hasDuplicateAsset(asset: string): boolean {
    for (const list of [this.pending, this.live]) for (const sound of list) {
      if (!sound.resourceIdentity) throw new Error("Native duplicate check encountered a missing resource");
      if (sound.resourceIdentity.asset === asset) return true;
    }
    return false;
  }

  /** Original ClearVoice: reserve removal loses LinkedListNode.Next and ends
   * that traversal after its first match; active traversal retains Next and
   * removes every matching voice. Native execution verifies this asymmetry. */
  clearVoice(gameUnitUid: number): void {
    if (!Number.isInteger(gameUnitUid) || gameUnitUid < -32768 || gameUnitUid > 32767)
      throw new Error("Native voice owner must be Int16");
    const index = this.pending.findIndex(sound => sound.track === "voice" && sound.gameUnitUid === gameUnitUid);
    if (index >= 0) { this.pending[index].source.close(); this.pending.splice(index, 1); }
    for (let index = 0; index < this.live.length;) {
      const sound = this.live[index];
      if (sound.track !== "voice" || sound.gameUnitUid !== gameUnitUid) { index++; continue; }
      sound.played = true; sound.source.stop(); sound.source.close(); this.live.splice(index, 1);
    }
  }

  submit(sound: NativePreparedSound): void {
    sound.remaining = f(sound.remaining);
    if (sound.remaining > 0) this.pending.push(sound);
    else this.play(sound);
  }
  private volume(sound: NativePreparedSound): number {
    return nativeSoundVolume(sound.track, sound.positionX, sound.focusRange, sound.localVolume,
      { ...this.readContext(), cameraX: this.cameraX });
  }
  private play(sound: NativePreparedSound): boolean {
    const context = this.readContext();
    if (context.powerSave && !context.jukeboxMode) return false;
    this.live.push(sound);
    sound.source.setVolume(this.volume(sound));
    sound.source.play(sound.delay > 0 ? f(sound.delay) : 0);
    return true;
  }
  update(delta: number): void {
    const dt = f(delta);
    if (!Number.isFinite(dt) || dt < 0) throw new Error("Sound update delta must be a nonnegative finite float32");
    const previousCamera = this.cameraX;
    this.cameraX = f(this.readContext().cameraX);
    for (let index = 0; index < this.pending.length;) {
      const sound = this.pending[index];
      sound.remaining = f(sound.remaining - dt);
      if (sound.remaining <= 0) {
        // Original removes the reservation even when PlaySound rejects power-save playback.
        this.play(sound);
        this.pending.splice(index, 1);
      } else index++;
    }
    let excess = this.live.length - 30;
    for (let index = 0; index < this.live.length;) {
      const sound = this.live[index];
      let remove = false;
      if (excess > 0) { excess--; sound.played = true; remove = true; }
      if (sound.source.available) {
        if (sound.source.playing) sound.played = true;
        if (sound.played && !sound.source.playing) remove = true;
        else if (previousCamera !== this.cameraX && sound.focusRange > 0) sound.source.setVolume(this.volume(sound));
      } else remove = true;
      if (remove) {
        if (sound.source.available) sound.source.stop();
        sound.source.close();
        this.live.splice(index, 1);
      } else index++;
    }
  }
  stop(uid: number): void {
    for (const list of [this.live, this.pending]) {
      const index = list.findIndex(sound => sound.uid === uid);
      if (index < 0) continue;
      const sound = list[index];
      sound.source.stop();
      list.splice(index, 1);
      sound.source.close();
      return;
    }
  }
}
