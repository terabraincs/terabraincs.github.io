import type { NativeSoundPriorityLink } from "./characterSpineSoundChannelPriority";

export interface NativeSoundByteOutput { value: number }
export interface NativeSoundDecoderPlayingState {
  resourceGeneration: number | null;
  groupGeneration: number;
  flags: number;
}
export interface NativeSoundPrimaryPlayingState {
  resourceGeneration: number | null;
  generation: number;
  flags: number;
}
export interface NativeSoundRealPlayingState {
  flags: number;
  preferred: NativeSoundDecoderPlayingState | null;
  alternate: NativeSoundDecoderPlayingState | null;
  primary: NativeSoundPrimaryPlayingState | null;
  soundPresent: boolean;
}

/** Original1750240; its third argument is unused. */
export function queryNativeSoundVirtualPlaying(state: { flags: number }, output: NativeSoundByteOutput | null): number {
  if (!output) return 37;
  output.value = state.flags & 0x50 ? 1 : 0;
  return 0;
}
/** Original1750260(real)/17665A0(virtual). */
export function queryNativeSoundVirtualKind(virtual: boolean, output: NativeSoundByteOutput | null): number {
  if (!output) return 37;
  output.value = virtual ? 1 : 0;
  return 0;
}
/** Original17013E0 output is inverted by its real-backend caller. */
function decoderFinished(state: NativeSoundDecoderPlayingState): number {
  if (state.resourceGeneration === null) return 1;
  if ((state.groupGeneration >>> 0) >= (state.resourceGeneration >>> 0) && !(state.flags & 8)) return 0;
  return state.flags & 0x100 ? 0 : 1;
}
/** Original1768000 composes17013E0/1774830, then clears backend flags50 if
 * finished. Read flags after writing output, retaining possible byte aliasing. */
export function queryNativeSoundRealPlaying(state: NativeSoundRealPlayingState, output: NativeSoundByteOutput | null): number {
  if (!output) return 37;
  if (state.flags & 0x10) { output.value = 1; return 0; }
  if (state.preferred) output.value = decoderFinished(state.preferred) ? 0 : 1;
  else if (state.alternate) output.value = decoderFinished(state.alternate) ? 0 : 1;
  else if (state.primary && state.soundPresent) {
    const primary = state.primary;
    output.value = primary.resourceGeneration !== null && (primary.generation >>> 0) >= (primary.resourceGeneration >>> 0) && !(primary.flags & 8) ? 1 : 0;
  } else output.value = 0;
  if (!(output.value & 0xff)) state.flags = (state.flags & ~0x50) >>> 0;
  return 0;
}

export interface NativeSoundPlayingChannelState {
  /** Stable allocation identity for the intrusive-list owner pointer. */
  channelId: number;
  firstBackend: { flags: number; sound: { parent: { listHead: number } | null } | null } | null;
  backendCount: number;
  channelFlags: number;
  value160: number;
  systemKey: number;
  systemListHead: number;
  systemLink: number;
  soundLink: number;
  links: NativeSoundPriorityLink[];
}
export interface NativeSoundPlayingChannelDispatch {
  /** Vtable120 receives option0. A failed query is returned immediately. */
  queryBackend(index: number, option: number): { result: number; value: number };
}

/** Original16E7300, including the inactive-channel cache/list mutations.
 * A false result is not a stop request; soundKey124 is deliberately untouched. */
export function queryNativeSoundChannelPlaying(state: NativeSoundPlayingChannelState, output: NativeSoundByteOutput | null, dispatch: NativeSoundPlayingChannelDispatch): number {
  if (!output) return 37;
  output.value = 0;
  if (!state.firstBackend) return 36;
  if (state.firstBackend.flags & 0x80) { output.value = 0; return 0; }
  if (state.backendCount > 0) {
    for (let index = 0; index < state.backendCount; index++) {
      const query = dispatch.queryBackend(index, 0);
      if (query.result) return query.result;
      if (query.value & 0xff) { output.value = 1; return 0; }
    }
    if (output.value & 0xff) return 0;
  }
  if ((state.value160 >>> 0) !== 0) {
    state.channelFlags = (state.channelFlags | 0x400) >>> 0;
    output.value = 1;
    return 0;
  }
  if (output.value & 0xff) return 0;
  const link = (id: number) => { const result = state.links.find(link => link.id === id); if (!result) throw new Error("Missing native playing-query list link"); return result; };
  const append = (current: NativeSoundPriorityLink, getHead: () => number) => {
    link(current.previous).next = current.next;
    link(current.next).previous = current.previous;
    current.previous = current.id; current.next = current.id; current.key = 0xffffffff; current.owner = null;
    const head = link(getHead());
    current.previous = head.previous; current.next = head.id;
    head.previous = current.id; link(current.previous).next = current.id;
    current.owner = state.channelId;
  };
  state.systemKey = 0xffffffff;
  const systemLink = link(state.systemLink);
  if (systemLink.owner !== null) append(systemLink, () => state.systemListHead);
  const soundLink = link(state.soundLink);
  if (soundLink.owner !== null) {
    const sound = state.firstBackend?.sound;
    if (!sound) throw new Error("Native playing-query sound-list owner requires a live sound");
    const parent = sound.parent;
    if (parent) append(soundLink, () => parent.listHead);
  }
  return 0;
}
