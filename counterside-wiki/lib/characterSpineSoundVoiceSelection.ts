export interface NativeSoundSelectableChannel {
  id: number;
  flags: number;
  backends: { virtualRva: string; mode: number; soundFormat: number | null }[];
}

/** Tail cursors in original16DD3D0. They retain node identities across channel
 * stop/restart and priority-list reinsertion; they are not array positions.
 * Construct once per scheduler invocation, after the channel-update pass.
 * Backend allocation, transfer and restart remain the caller's native phases. */
export class CharacterSpineSoundVoiceSelection {
  private readonly tails: (number | null)[] = [null, null, null];
  get tailCursors(): readonly (number | null)[] { return [...this.tails]; }

  /** Original16DD830..16DD98D, one-backend request. The donor branch stops and
   * virtualizes selected channels. It does not promote the waiting target in
   * that branch (16DDA89 jumps to16DDC30); a later free-pool pass can promote it. */
  selectReleaseCandidate(targetId: number, channels: NativeSoundSelectableChannel[], order: readonly number[],
    codecAvailable: (format: number) => boolean): { result: 0; victim: number } | { result: 10; victim: null } {
    const get = (id: number) => {
      const channel = channels.find(entry => entry.id === id);
      if (!channel || channel.backends.length !== 1 || !channel.backends[0]) throw new Error("Native single-backend selection metadata is required");
      return channel;
    };
    const target = get(targetId), mode = target.backends[0].mode, format = target.backends[0].soundFormat;
    const bucket = (mode >>> 5) & 2;
    if (this.tails[bucket] === null) this.tails[bucket] = order.at(-1) ?? null;
    for (let visited = 0; visited <= order.length; visited++) {
      const id = this.tails[bucket];
      if (id === null || id === targetId) return { result: 10, victim: null };
      const index = order.indexOf(id);
      if (index < 0) throw new Error("Native priority cursor is detached");
      const channel = get(id), backend = channel.backends[0];
      if (backend.virtualRva === "17665A0") channel.flags &= ~4;
      else {
        if (backend.virtualRva !== "1750260") throw new Error("Native backend classification is not implemented");
        if (((backend.mode >>> 5) & 2) === bucket) {
          if (bucket === 0 || !(mode & 0x200)) return { result: 0, victim: id };
          if (format === null) throw new Error("Native codec format is required");
          if ([7, 11, 15].includes(format) && codecAvailable(format)) return { result: 0, victim: id };
          if ((backend.mode & 0x200) && backend.soundFormat === format) return { result: 0, victim: id };
        }
      }
      this.tails[bucket] = index > 0 ? order[index - 1] : null;
    }
    throw new Error("Native priority list contains a cycle");
  }
}
