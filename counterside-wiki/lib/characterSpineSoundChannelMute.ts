import { setNativeSoundChannelVolume } from "./characterSpineSoundChannelVolume.ts";
import type { NativeSoundChannelVolumeState, NativeSoundChannelVolumeDispatch } from "./characterSpineSoundChannelVolume";

export interface NativeSoundMuteGroup {
  /** Group A0 byte and parent48 pointer. Shared group nodes remain caller-owned. */
  muted: number;
  parent: NativeSoundMuteGroup | null;
}

/** Original16E9390. Explicit channel mute (flag2) remains distinct from mute
 * inherited through the group chain (combined flag8). input uses DL only. */
export function setNativeSoundChannelMute(state: NativeSoundChannelVolumeState, input: number, group: NativeSoundMuteGroup, dispatch: NativeSoundChannelVolumeDispatch): number {
  if (!state.firstBackendPresent) return 36;
  const requested = !!(input & 0xff);
  state.channelFlags = (requested ? state.channelFlags | 2 : state.channelFlags & ~2) >>> 0;
  let inherited = false;
  for (let current: NativeSoundMuteGroup | null = group; current; current = current.parent) {
    if (current.muted & 0xff) { inherited = true; break; }
  }
  if (!inherited && !requested) {
    state.channelFlags = (state.channelFlags & ~8) >>> 0;
    return setNativeSoundChannelVolume(state, state.volumeBits, 1, dispatch);
  }
  state.channelFlags = (state.channelFlags | 8) >>> 0;
  let firstError = 0;
  for (let index = 0; index < state.backendCount; index++) {
    const result = dispatch.setBackendVolume(index, 0);
    if (!firstError) firstError = result;
  }
  return firstError || dispatch.refreshPriority();
}
