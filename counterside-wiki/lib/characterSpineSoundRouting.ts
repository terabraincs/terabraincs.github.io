import type { NativeSoundBackendRouting } from "./characterSpineSoundBackend";
import type { NativeSoundGraphSourceRoute } from "./characterSpineSoundGraph";

type Entry = { active: boolean; groupsReady: boolean; group: number | null };
/** Original AudioSource's persistent group connections, distinct from its
 * temporary playing voice. set_outputAudioMixerGroup skips equal IDs, otherwise
 * reparents to the tail. Disable releases source groups; a later Play recreates
 * them. Merely reopening a pooled source for a reservation leaves them absent.
 * Stop/restart leave these groups attached. Verified with original DSP heads. */
export class CharacterSpineSoundRouting implements NativeSoundBackendRouting {
  private readonly entries = new Map<number, Entry>();
  private readonly groups: number[][] = Array.from({ length: 6 }, () => []);
  private readonly groupForTrack: (track: "sound" | "voice") => number | null;
  constructor(groupForTrack: (track: "sound" | "voice") => number | null) { this.groupForTrack = groupForTrack; }
  private entry(id: number): Entry {
    const entry = this.entries.get(id);
    if (!entry) throw new Error("Unknown original mixer source");
    return entry;
  }
  private detach(id: number, entry: Entry): void {
    if (entry.group === null) return;
    const group = this.groups[entry.group], index = group.indexOf(id);
    if (index >= 0) group.splice(index, 1);
  }
  private attach(id: number, entry: Entry): void {
    if (entry.active && entry.groupsReady && entry.group !== null) this.groups[entry.group].push(id);
  }
  created(id: number): void {
    if (!Number.isSafeInteger(id) || id < 0 || this.entries.has(id)) throw new Error("Invalid original mixer source allocation");
    this.entries.set(id, { active: true, groupsReady: true, group: null });
  }
  opened(id: number): void {
    const entry = this.entry(id); if (entry.active) return;
    entry.active = true;
  }
  closed(id: number): void {
    const entry = this.entry(id); this.detach(id, entry); entry.active = false; entry.groupsReady = false;
  }
  destroyed(id: number): void {
    const entry = this.entries.get(id); if (!entry) return;
    this.detach(id, entry); this.entries.delete(id);
  }
  setGroup(id: number, group: number | null): void {
    if (group !== null && (!Number.isInteger(group) || group < 0 || group >= this.groups.length))
      throw new Error("Unsupported original mixer leaf");
    const entry = this.entry(id); if (entry.group === group) return;
    this.detach(id, entry); entry.group = group; this.attach(id, entry);
  }
  beforePlay(id: number, track: "sound" | "voice"): void { this.setGroup(id, this.groupForTrack(track)); }
  started(id: number): void {
    const entry = this.entry(id); if (entry.groupsReady || !entry.active) return;
    entry.groupsReady = true; this.attach(id, entry);
  }
  groupOf(id: number): number | null { return this.entry(id).group; }
  get routes(): readonly NativeSoundGraphSourceRoute[] {
    return this.groups.flatMap((sources, group) => sources.map(input => ({ input, group })));
  }
}
