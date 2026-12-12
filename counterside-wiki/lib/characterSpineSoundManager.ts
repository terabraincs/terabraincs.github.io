export interface NativeSoundVolumeContext {
  readonly cameraX: number;
  readonly allVolume: number;
  readonly soundVolume: number;
  readonly voiceVolume: number;
  readonly soundMuted: boolean;
  readonly powerSave: boolean;
  readonly jukeboxMode: boolean;
}
const f = Math.fround;
function finite(value: number): number {
  if (!Number.isFinite(f(value))) throw new Error("Native sound volume context requires finite float32 values");
  return f(value);
}

/** Original GetFinalVol / GetFinalVoiceVolume, before AudioSource.volume's clamp.
 * Explicit source options are required; these functions do not invent user settings. */
export function nativeSoundVolume(track: "sound" | "voice", positionX: number, focusRange: number, localVolume: number,
  context: NativeSoundVolumeContext): number {
  if (context.powerSave && (track === "voice" || !context.jukeboxMode)) return 0;
  if (track === "sound" && context.soundMuted) return 0;
  const category = finite(track === "voice" ? context.voiceVolume : context.soundVolume);
  const all = finite(context.allVolume); const local = finite(localVolume);
  const range = finite(focusRange);
  if (range <= 0) return f(category * local * all);
  const distance = Math.abs(f(finite(context.cameraX) - finite(positionX)));
  if (distance <= range) return f(category * local * all);
  // Mono's evaluation stack keeps precision within this expression; stloc rounds.
  const attenuation = Math.max(f(0.3), f(1 - distance * f(0.01) * f(0.1)));
  return f(category * local * attenuation * all);
}

/** NKCDamageEffect retains this list across Close; StateStart calls StopSound.
 * Actual sound-manager UIDs, including a failed play's UID 0, are retained in order. */
export class NativeDamageEffectSoundUids {
  private readonly values: number[] = [];
  track(uid: number): void {
    if (!Number.isInteger(uid) || uid < -2147483648 || uid > 2147483647) throw new Error("Sound UID must be Int32");
    this.values.push(uid);
  }
  get uids(): readonly number[] { return [...this.values]; }
  stop(stopSound: (uid: number) => void): void {
    for (const uid of this.values) stopSound(uid);
    this.values.length = 0;
  }
}
