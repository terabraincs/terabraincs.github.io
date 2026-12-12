import type { NativeSoundWordView } from "./characterSpineSoundChannelAttributes";
import type { NativeSoundPriorityLink } from "./characterSpineSoundChannelPriority";

export interface NativeSoundStartSound {
  fields: NativeSoundWordView;
  streamLink: number | null;
  syncHead: { first: number | null } | null;
}
export interface NativeSoundStartChannel {
  fields: NativeSoundWordView;
  firstBackendPresent: boolean;
  system: {
    resourceHead: number;
    defaultGroupMuted: number;
    listenerPosition: NativeSoundWordView;
  } | null;
  syncCursor: number | null;
  links: NativeSoundPriorityLink[];
}
export interface NativeSoundStartSoundDispatch {
  attachCore(sound: NativeSoundStartSound, reset: number): number;
  pause(value: number): number;
  initializeDefaults(): number;
  seek(position: number, unit: number): number;
  start(): number;
  lockResources(): void;
  unlockResources(): void;
  queryMode(sound: NativeSoundStartSound, output: { value: number }): number;
  /** Null position represents original (null system)+9180. The original still
   * calls this branch; the binding must not silently supply a zero position. */
  attributes(position: NativeSoundWordView | null, velocity: readonly number[]): number;
  mute(value: number): number;
}
const read = (view: NativeSoundWordView, offset: number): number => {
  const value = view.words[view.offset + offset / 4];
  if (value === undefined) throw new Error("Missing original sound start fields");
  return value >>> 0;
};
const write = (view: NativeSoundWordView, offset: number, value: number): void => {
  read(view, offset); view.words[view.offset + offset / 4] = value >>> 0;
};

/** Original16E7640..16E7866. All changes preceding a failed callee remain.
 * modeScratch is the caller's raw home-space word; query148 may leave it
 * untouched even on error. Its return value is deliberately ignored. */
export function startNativeSoundOnChannel(channel: NativeSoundStartChannel, sound: NativeSoundStartSound | null,
  paused: number, reset: number, silent: number, modeScratch: { value: number }, dispatch: NativeSoundStartSoundDispatch): number {
  if (!sound) return 37;
  if (!channel.firstBackendPresent) return 36;
  const initialize = reset & 255;
  let result = dispatch.attachCore(sound, initialize);
  if (result) return result;
  write(channel.fields, 0x114, read(channel.fields, 0x114) | 0x100);
  result = dispatch.pause(1);
  if (result) return result;
  if (initialize) {
    const gain = silent & 255 ? 0 : 0x3f800000;
    write(channel.fields, 0x158, gain); write(channel.fields, 0x15c, gain);
    result = dispatch.initializeDefaults(); if (result) return result;
    result = dispatch.seek(0, 2); if (result) return result;
  }
  result = dispatch.start(); if (result) return result;
  write(sound.fields, 0x1e8, read(sound.fields, 0x1e8) + 1);
  if (sound.streamLink !== null && channel.system !== null) {
    dispatch.lockResources();
    const link = (id: number | null) => {
      const value = channel.links.find(link => link.id === id);
      if (!value) throw new Error("Missing original sound stream list node");
      return value;
    };
    const current = link(sound.streamLink);
    link(current.previous).next = current.next;
    link(current.next).previous = current.previous;
    current.previous = current.id; current.next = current.id; current.owner = null;
    if (!channel.system) throw new Error("Original sound start lost its system inside resource lock");
    const head = link(channel.system.resourceHead), inserted = link(sound.streamLink);
    inserted.next = head.next; inserted.previous = head.id;
    link(inserted.next).previous = inserted.id; link(inserted.previous).next = inserted.id;
    dispatch.unlockResources();
  }
  if (initialize) {
    dispatch.queryMode(sound, modeScratch);
    if (modeScratch.value & 0x10) {
      result = dispatch.attributes(channel.system?.listenerPosition ?? null, [0, 0, 0]);
      if (result) return result;
    }
    if (channel.system && (channel.system.defaultGroupMuted & 255)) {
      result = dispatch.mute((read(channel.fields, 0x114) >>> 1) & 1);
      if (result) return result;
    }
  }
  if (sound.syncHead !== null && read(sound.fields, 0x194)) {
    channel.syncCursor = sound.syncHead.first;
    write(channel.fields, 0x130, 0);
  }
  if (!(paused & 255)) {
    result = dispatch.pause(0); if (result) return result;
  }
  return 0;
}
