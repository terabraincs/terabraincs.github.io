import type { NativeSoundPriorityLink } from "./characterSpineSoundChannelPriority";

export interface NativeSoundStopResource { id: number; references: number; lastClock: string }
export interface NativeSoundStopSound { id: number; parent: NativeSoundStopResource | null }
export interface NativeSoundStoppedBackend {
  id: number;
  flags: number;
  sound: NativeSoundStopSound | null;
  dsp: number | null;
  channel: number | null;
}
export interface NativeSoundChannelListState {
  system: { dspClock: string; poolHead: number } | null;
  systemLink: number;
  soundLink: number;
  poolLink: number;
  links: NativeSoundPriorityLink[];
}

/** Original16E78C0. Remove system/sound priority links and move channel08
 * immediately after system500. Its pool link owner stays null; key is untouched. */
export function detachNativeSoundChannelLists(state: NativeSoundChannelListState): number {
  const system = state.system;
  if (!system) return 37;
  const link = (id: number) => { const value = state.links.find(link => link.id === id); if (!value) throw new Error("Missing native channel-list link"); return value; };
  for (const [id, clearKey] of [[state.systemLink, true], [state.soundLink, true], [state.poolLink, false]] as const) {
    const current = link(id);
    link(current.previous).next = current.next;
    link(current.next).previous = current.previous;
    current.previous = id; current.next = id;
    if (clearKey) current.key = 0xffffffff;
    current.owner = null;
  }
  const current = link(state.poolLink), head = link(system.poolHead);
  current.next = head.next; current.previous = head.id;
  link(current.next).previous = current.id; head.next = current.id;
  return 0;
}

/** Original1750E50, shared real/virtual backend stop completion. */
export function finishNativeSoundBackendStop(state: { flags: number; owner: { count: number } | null }): 0 {
  if (state.owner) state.owner.count = (state.owner.count - 1) >>> 0;
  state.flags = ((state.flags & 0xfffffe8f) | 0x80) >>> 0;
  return 0;
}

export interface NativeSoundChannelStopState extends NativeSoundChannelListState {
  backendCount: number;
  backends: (NativeSoundStoppedBackend | null)[];
  channelFlags: number;
  value160: number;
  clock168: string;
  systemKey: number;
  dsp188: number | null;
  callbackPresent: boolean;
  cursor: number | null;
  handle: number;
  generation78: number;
  matrix: { id: number } | null;
}
export interface NativeSoundChannelStopDispatch {
  updatePoints(reset: number): number;
  setGroup(group: null, apply: number, option: number): number;
  stopBackend(index: number): number;
  notify(handle: number, type: number, value: number, extra: number): number;
  querySound(sound: NativeSoundStopSound): number;
  lockResources(): void;
  unlockResources(): void;
  releaseMatrix(matrix: { id: number }): number;
}

/** Original16EA4B0. Keep the saved backend pointer array separate from live
 * slots because the notification can replace or restart a channel. */
export function stopNativeSoundChannel(state: NativeSoundChannelStopState, flags: number, dispatch: NativeSoundChannelStopDispatch): number {
  const first = state.backends[0];
  if (!first) return 36;
  if (first.flags & 0x80) return 0;
  if ((flags & 0x20) && (state.value160 >>> 0) !== 0) {
    state.channelFlags = (state.channelFlags | 0x400) >>> 0;
    return 0;
  }
  if (flags & 0x40) dispatch.updatePoints(0);
  if (flags & 0x10) {
    const result = dispatch.setGroup(null, 0, 0);
    if (result) return result;
  }
  for (let index = 0; index < state.backendCount; index++) {
    const result = dispatch.stopBackend(index);
    if (result) return result;
    const current = state.backends[index];
    if (!current) throw new Error("Native stop lost its live backend slot");
    if (current.sound) {
      const parent = current.sound.parent;
      if (!parent) throw new Error("Native stop sound requires its parent resource");
      if (index === 0) parent.references = (parent.references - 1) >>> 0;
      if ((parent.references >>> 0) === 0) parent.lastClock = state.system?.dspClock ?? "0";
    }
  }
  if (flags & 2) {
    state.value160 = 0; state.clock168 = "0";
    const result = detachNativeSoundChannelLists(state);
    if (result) return result;
    state.channelFlags = (state.channelFlags & ~4) >>> 0;
    state.systemKey = 0xffffffff; state.dsp188 = null;
  }
  state.channelFlags = (state.channelFlags & 0xfffffe7f) >>> 0;
  const count = state.backendCount;
  if (count > 16) throw new Error("Native stop backend snapshot exceeds its16 pointer slots");
  const saved = count > 0 ? state.backends.slice(0, count) : [];
  if ((flags & 8) && state.callbackPresent) dispatch.notify(state.handle, 0, 0, 0);
  for (let index = 0; index < state.backendCount; index++) {
    const current = state.backends[index], previous = saved[index];
    if (!current || !previous) throw new Error("Native stop requires initialized current and saved backend pointers");
    if ((current.flags & 0x40) && current === previous) continue;
    const sound = previous.sound;
    const locked = sound ? !!(dispatch.querySound(sound) & 0xff) : false;
    if (locked) dispatch.lockResources();
    previous.sound = null; previous.dsp = null; previous.channel = null;
    if (locked) dispatch.unlockResources();
  }
  if ((state.systemKey >>> 0) === 0xffffffff && !(state.channelFlags & 0x100)) {
    for (let index = 0; index < state.backendCount; index++) state.backends[index] = null;
    if (flags & 4) { state.callbackPresent = false; state.cursor = null; }
    if (flags & 1) {
      const next = (state.generation78 & 0xffff) + 1;
      state.handle = ((state.handle & 0xffff0000) | (next < 0xffff ? next : 1)) >>> 0;
    }
  }
  const matrix = state.matrix;
  if (matrix && !(flags & 0x80)) {
    dispatch.releaseMatrix(matrix);
    state.matrix = null;
  }
  return 0;
}
