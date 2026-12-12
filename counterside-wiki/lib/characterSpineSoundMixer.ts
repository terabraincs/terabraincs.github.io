/** NKCSoundManager.GetMixerVolumeValue. This is the exposed mixer parameter,
 * separate from AudioSource.volume and from the original mixer's DSP. */
export function nativeSoundMixerVolumeRange(group: string): { max: number; min: number } {
  switch (group) {
    case "InBgm": case "OutBgm": return { max: 6, min: -14 };
    case "InSoundNormal": case "OutSoundNormal": return { max: 8, min: -12 };
    case "InSoundVoice": case "OutSoundVoice": return { max: 4, min: -16 };
    default: return { max: 0, min: 0 };
  }
}

export function nativeSoundMixerVolume(group: string, input: number): number {
  const value = Math.fround(input);
  if (!Number.isFinite(value)) throw new Error("Mixer volume must be a finite float32");
  const { max, min } = nativeSoundMixerVolumeRange(group);
  // Mono keeps the expression on its evaluation stack until the final float local.
  // Neither the original caller nor AudioMixer.SetFloat clamps this stored parameter.
  return Math.fround((max - min) * value + min);
}

export function nativeSoundMixerRoute(
  track: "sound" | "voice", enabled: boolean, inGame: boolean,
  custom: string | null, customGroups: ReadonlyMap<string, string | null>,
): string | null {
  if (!enabled) return null;
  if (custom && customGroups.has(custom)) return customGroups.get(custom) ?? null;
  return `${inGame ? "In" : "Out"}Sound${track === "voice" ? "Voice" : "Normal"}`;
}
