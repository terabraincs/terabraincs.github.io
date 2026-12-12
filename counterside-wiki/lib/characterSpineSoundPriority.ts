const f = Math.fround;
const truncInt32 = (value: number): number => !Number.isFinite(value) || value < -2147483648 || value >= 2147483648 ? -2147483648 : Math.trunc(value);

/** Original16E6800/16E6A05 2D path with includeAttenuation=false, used by16EA930.
 * graphGain is the actual DSP graph value1B8, not an inferred mixer dB value. */
export function nativeSound2dPriorityVolume(sourceVolume: number, groupGain: number, graphGain: number, muted: boolean): number {
  if (muted) return 0;
  const graph = Math.max(0, Math.min(1, f(graphGain)));
  return f(f(f(groupGain) * f(sourceVolume)) * graph);
}
/** Original16EAA5C..16EAABA. Smaller unsigned keys rank first. Priority affects
 * both lists; channel attenuation additionally affects the system list. */
export function nativeSoundVoicePriority(priority: number, volume: number, attenuation: number): { system: number; sound: number } {
  if (!Number.isInteger(priority) || priority < 0 || priority > 256) throw new Error("Invalid native channel priority");
  const base = (Math.imul(priority, 1001) + 0x1000000 + 1000) | 0;
  return {
    system: (base - truncInt32(f(f(f(volume) * f(attenuation)) * 1000))) >>> 0,
    sound: (base - truncInt32(f(f(volume) * 1000))) >>> 0,
  };
}

/** A new zeroed channel starts with system=FFFFFFFF/sound=0. The score is
 * a cache, refreshed at the original API/update call boundaries, not whenever
 * a consumer reads volume. Graph gain changes alone must not recompute it. */
export class CharacterSpineSoundPriorityCache {
  private system = 0xffffffff;
  private sound = 0;
  get keys(): { system: number; sound: number } { return { system: this.system, sound: this.sound }; }
  /** Original16E71C7 initializer,16E73E4 inactive-channel check and16EA604 stop:
   * only system120 is invalidated. Pool reuse retains sound124. */
  invalidateSystem(): void { this.system = 0xffffffff; }
  refresh(priority: number, volume: number, attenuation: number, channelFlags: number): void {
    // Original16EA93D early-return leaves both cached values unchanged.
    if (channelFlags & 0x100) return;
    const keys = nativeSoundVoicePriority(priority, volume, attenuation);
    this.system = keys.system; this.sound = keys.sound;
  }
}

/** Original16EAAC0..16EAB32 ordered system list: no reposition when the key is
 * unchanged, and insertion after existing equal keys when it changes. */
export class CharacterSpineSoundPriorityList {
  private readonly values = new Map<number, number>();
  private readonly entries: number[] = [];
  get order(): readonly number[] { return [...this.entries]; }
  update(id: number, key: number): void {
    if (!Number.isSafeInteger(id) || !Number.isInteger(key) || key < 0 || key >= 0xffffffff) throw new Error("Invalid native priority list entry");
    if (this.values.get(id) === key) return;
    this.remove(id);
    const before = this.entries.findIndex(other => this.values.get(other)! > key);
    this.entries.splice(before < 0 ? this.entries.length : before, 0, id);
    this.values.set(id, key);
  }
  remove(id: number): void {
    if (!this.values.delete(id)) return;
    this.entries.splice(this.entries.indexOf(id), 1);
  }
}
