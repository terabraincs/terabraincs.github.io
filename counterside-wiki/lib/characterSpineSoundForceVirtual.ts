import { queryNativeSoundChannelPlaying } from "./characterSpineSoundPlayingQuery.ts";
import type { NativeSoundPlayingChannelState, NativeSoundPlayingChannelDispatch } from "./characterSpineSoundPlayingQuery";

export interface NativeSoundForceBackend extends NonNullable<NativeSoundPlayingChannelState["firstBackend"]> {
  id: number;
  mode: number;
}
export interface NativeSoundForceVirtualState extends NativeSoundPlayingChannelState {
  firstBackend: NativeSoundForceBackend | null;
  groupId: string | null;
  value158: number;
  value15c: number;
}
export interface NativeSoundForceVirtualDispatch extends NativeSoundPlayingChannelDispatch {
  queryFirstVirtual(): { result: number; value: number };
  /** Original system7E0 manager vtable8. Preserve explicit argument positions. */
  allocateBackend(mode: number, value9: number, value20: number, value28: null, value30: number): { result: number; backend: NativeSoundForceBackend | null };
  /** Bind verified saveNativeSoundRestart to the same64-byte packet. */
  saveRestart(packet: Uint8Array): number;
  stop(flags: number): number;
  /** Original soundE0 pointer, resolved from the saved sound allocation. */
  soundParent(address: string): string | null;
  attachSound(parent: string | null, value8: number, value9: number, value20: number): number;
  attachDsp(address: string, option: number): number;
  setPaused(value: number): number;
  start(): number;
  setGroup(group: string | null, apply: number, option: number): number;
  /** Bind verified restoreNativeSoundChannel through live packet views. */
  restoreRestart(packet: Uint8Array): number;
}

/** Original16E65E0. The caller owns restart scratch bytes: preserve values
 * left untouched by original save/getter errors instead of inventing zeros. */
export function forceNativeSoundChannelVirtual(state: NativeSoundForceVirtualState, requested: number, restart: Uint8Array, dispatch: NativeSoundForceVirtualDispatch): number {
  if (!(requested & 0xff)) {
    if (state.channelFlags & 0x40) state.channelFlags = (state.channelFlags & ~0x40) >>> 0;
    return 0;
  }
  const playing = { value: 0 };
  let result = queryNativeSoundChannelPlaying(state, playing, dispatch);
  if (result) return result;
  if ((state.channelFlags & 0x40) || !(playing.value & 0xff)) return 0;
  if (!state.firstBackend) return 36;
  const virtual = dispatch.queryFirstVirtual();
  if (virtual.result) return virtual.result;
  state.channelFlags = (state.channelFlags | 0x40) >>> 0;
  const wasFlag100 = !!(state.channelFlags & 0x100);
  if ((virtual.value & 0xff) || !state.firstBackend) return 0;
  const allocated = dispatch.allocateBackend(state.firstBackend.mode, 1, 1, null, 0);
  if (allocated.result) return allocated.result;
  const savedGroup = state.groupId;
  if (restart.length !== 64) throw new Error("Native virtual replacement requires64 restart bytes");
  const view = new DataView(restart.buffer, restart.byteOffset, restart.byteLength);
  dispatch.saveRestart(restart);
  dispatch.stop(0x90);
  const sourceSound = view.getBigUint64(0x18, true);
  state.backendCount = 1;
  state.firstBackend = allocated.backend;
  let restore = true;
  if (sourceSound !== BigInt(0)) {
    dispatch.attachSound(dispatch.soundParent(sourceSound.toString(16)), 1, 0, 0);
  } else {
    const sourceDsp = view.getBigUint64(0x20, true);
    if (sourceDsp === BigInt(0)) restore = false;
    else if (allocated.backend) {
      result = dispatch.attachDsp(sourceDsp.toString(16), 0);
      if (!result) {
        result = dispatch.setPaused(1);
        if (!result) {
          state.value158 = 0x3f800000; state.value15c = 0x3f800000;
          dispatch.start();
        }
      }
    }
  }
  if (restore) {
    dispatch.setGroup(savedGroup, 1, 0);
    dispatch.restoreRestart(restart);
    const paused = restart[0x2d];
    state.channelFlags = (state.channelFlags & ~0x100) >>> 0;
    dispatch.setPaused(paused);
  }
  if (wasFlag100) state.channelFlags = (state.channelFlags | 4) >>> 0;
  return 0;
}
