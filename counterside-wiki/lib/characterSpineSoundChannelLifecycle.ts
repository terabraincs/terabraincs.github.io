import { setNativeSoundVirtualPaused } from "./characterSpineSoundVirtualSettings.ts";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";
import type { NativeSoundPriorityLink } from "./characterSpineSoundChannelPriority";

export interface NativeSoundPauseGroup { paused: number; parent: NativeSoundPauseGroup | null }
export interface NativeSoundChannelPauseState {
  channelFlags: number;
  firstBackendMode: number | null;
  backendCount: number;
  group: NativeSoundPauseGroup | null;
}
export interface NativeSoundChannelPauseDispatch {
  refreshPriority(): number;
  updateChannel(elapsed: number, option: number): number;
  pauseBackend(index: number, paused: number): number;
}
/** Original16E9560. Preserve the requested low byte for backend calls, unless
 * an ancestor group forces1. Priority/update errors are ignored; every backend
 * is visited and the first nonzero backend result is returned. */
export function pauseNativeSoundChannel(state: NativeSoundChannelPauseState, paused: number, dispatch: NativeSoundChannelPauseDispatch): number {
  if (state.firstBackendMode === null) return 36;
  paused &= 0xff;
  if (paused) state.channelFlags = (state.channelFlags | 1) >>> 0;
  else {
    state.channelFlags = (state.channelFlags & ~1) >>> 0;
    if (state.channelFlags & 0x100) {
      state.channelFlags = (state.channelFlags & ~0x100) >>> 0;
      dispatch.refreshPriority();
      const mode = state.firstBackendMode;
      if (mode !== null && (mode & 0x10)) dispatch.updateChannel(0, 1);
    }
  }
  let group = state.group;
  if (!group) throw new Error("Native channel pause requires its group");
  while (group) {
    if (group.paused & 0xff) { paused = 1; break; }
    group = group.parent;
  }
  let result = 0;
  for (let index = 0; index < state.backendCount; index++) {
    const current = dispatch.pauseBackend(index, paused);
    if (result === 0) result = current;
  }
  return result;
}

interface FlagNode { value: number }
export interface NativeSoundRealPauseState {
  flags: number;
  auxiliary: FlagNode;
  soundPresent: boolean;
  primary: FlagNode | null;
  alternate: FlagNode | null;
  postA0: FlagNode | null;
  postA8: FlagNode | null;
  preferred: FlagNode | null;
  dsp: FlagNode | null;
}
/** Original17686A0 then1750420. The primary node changes only with sound38;
 * all other listed DSPs change independently. Flag objects alias graph flags. */
export function pauseNativeSoundRealBackend(state: NativeSoundRealPauseState, paused: number): 0 {
  const set = (node: FlagNode) => { node.value = (paused & 0xff ? node.value & ~2 : node.value | 2) >>> 0; };
  set(state.auxiliary);
  if (state.soundPresent && state.primary) set(state.primary);
  if (state.alternate) set(state.alternate);
  if (state.postA0) set(state.postA0);
  if (state.postA8) set(state.postA8);
  if (state.preferred) set(state.preferred);
  if (state.dsp) set(state.dsp);
  return setNativeSoundVirtualPaused(state, paused);
}

export interface NativeSoundBackendGroup { dsp: number | null }
export interface NativeSoundRealGroupState { auxiliary: number | null; directConnection: number | null }
/** Original17680B0. The old connection settings are copied before pressure
 * draining. Failed connects leave backend4C0 unchanged, including after a
 * successful old-group disconnect enqueue. */
export function setNativeSoundRealBackendGroup(state: NativeSoundRealGroupState, oldGroup: NativeSoundBackendGroup | null,
  newGroup: NativeSoundBackendGroup, force: number, graph: CharacterSpineSoundGraphCommands): number {
  if (oldGroup === newGroup && !(force & 0xff)) return 0;
  if (oldGroup !== null && oldGroup.dsp !== null) {
    const result = graph.enqueueConnection(oldGroup.dsp, state.auxiliary, null);
    if (result) return result;
  }
  // A null source returns37 before the native target pointer is dereferenced.
  if (newGroup.dsp === null && state.auxiliary !== null) throw new Error("Native group connect requires its DSP");
  const result = graph.enqueueConnect(newGroup.dsp!, state.auxiliary, false, state.directConnection);
  if (result.result === 0) state.directConnection = result.edge;
  return result.result;
}

export interface NativeSoundChannelGroupState {
  channelId: number;
  groupId: number | null;
  groupLink: number;
  links: NativeSoundPriorityLink[];
  groups: { id: number; head: number; count: number }[];
  system: { defaultGroupId: number; rows: number; columns: number };
  firstBackendMode: number | null;
  backendCount: number;
  channelFlags: number;
  routingMode: number;
  volumeBits: number;
  frequencyBits: number;
  panBits: number;
  levels: readonly number[];
}
export interface NativeSoundChannelGroupDispatch {
  readRow(row: number, scratch: Uint32Array, offset: number, columns: number): number;
  setBackendGroup(index: number, oldGroup: number | null, newGroup: number, force: number): number;
  mute(value: number): number;
  pause(value: number): number;
  volume(bits: number, force: number): number;
  pan(bits: number, force: number): number;
  speakerLevels(bits: readonly number[], force: number): number;
  matrixRow(row: number, scratch: Uint32Array, offset: number, columns: number, force: number): number;
  frequency(bits: number): number;
}

/** Original16E7F00. List membership changes before backend validation. Backend
 * group errors are discarded; only mute/pause errors abort setting reapplication.
 * Scratch represents caller-owned native stack words, not a zero-filled matrix. */
export function setNativeSoundChannelGroup(state: NativeSoundChannelGroupState, requestedGroup: number | null,
  apply: number, force: number, scratch: Uint32Array, dispatch: NativeSoundChannelGroupDispatch): number {
  const link = (id: number) => { const value = state.links.find(item => item.id === id); if (!value) throw new Error("Missing native group list link"); return value; };
  const group = (id: number) => { const value = state.groups.find(item => item.id === id); if (!value) throw new Error("Missing native channel group"); return value; };
  const previousGroup = state.groupId, current = link(state.groupLink);
  if (previousGroup !== null) {
    if (current.next === current.id && current.previous === current.id) return 0;
    const previous = group(previousGroup); previous.count = (previous.count - 1) >>> 0;
    link(current.previous).next = current.next;
    link(current.next).previous = current.previous;
    current.previous = current.id; current.next = current.id; current.owner = null;
  }
  state.groupId = requestedGroup ?? state.system.defaultGroupId;
  const next = group(state.groupId), head = link(next.head);
  current.previous = head.id; current.next = head.next;
  link(current.next).previous = current.id; head.next = current.id;
  current.owner = state.channelId; next.count = (next.count + 1) >>> 0;
  if (state.firstBackendMode === null) return 36;
  if (!(apply & 0xff)) return 0;
  if (state.routingMode === 2) {
    const rows = state.system.rows | 0, columns = state.system.columns | 0;
    if (rows > 16 || scratch.length < Math.max(0, rows) * 16) throw new Error("Native group matrix exceeds initialized scratch storage");
    for (let row = 0; row < rows; row++) dispatch.readRow(row, scratch, row * 16, columns);
  }
  for (let index = 0; index < state.backendCount; index++) {
    if (state.groupId === null) throw new Error("Native backend group lost its live channel group");
    dispatch.setBackendGroup(index, previousGroup, state.groupId, force & 0xff);
  }
  let result = dispatch.mute((state.channelFlags >>> 1) & 1);
  if (result) return result;
  result = dispatch.pause(state.channelFlags & 1);
  if (result) return result;
  dispatch.volume(state.volumeBits, 0);
  const mode = state.firstBackendMode;
  if (mode === null) throw new Error("Native group reapplication lost its first backend");
  if (!(mode & 0x10)) {
    if (state.routingMode === 0) dispatch.pan(state.panBits, 1);
    else if (state.routingMode === 1) {
      if (state.levels.length !== 8) throw new Error("Native group requires eight speaker levels");
      dispatch.speakerLevels([...state.levels], 1);
    } else if (state.routingMode === 2) {
      for (let row = 0; row < state.system.rows; row++) {
        if (row >= 16 || scratch.length < (row + 1) * 16) throw new Error("Native group matrix exceeds initialized scratch storage");
        dispatch.matrixRow(row, scratch, row * 16, state.system.columns | 0, 1);
      }
    }
  }
  dispatch.frequency(state.frequencyBits);
  return 0;
}
