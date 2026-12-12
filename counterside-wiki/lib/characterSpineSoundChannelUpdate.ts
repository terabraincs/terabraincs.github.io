import { updateNativeSoundSpatial } from "./characterSpineSoundSpatialMath.ts";
import { updateNativeSoundPoints } from "./characterSpineSoundPointUpdates.ts";
import type { NativeSoundSpatialUpdateState } from "./characterSpineSoundSpatialMath";
import type { NativeSoundPointUpdateState, NativeSoundPointUpdateDispatch } from "./characterSpineSoundPointUpdates";

export interface NativeSoundChannelUpdateState extends NativeSoundSpatialUpdateState, NativeSoundPointUpdateState {
  /** Same live first-backend pointer used by the point-update view. */
  firstBackend: (NonNullable<NativeSoundPointUpdateState["firstBackend"]> & { flags: number }) | null;
  value160: number;
}
export interface NativeSoundChannelUpdateDispatch extends NativeSoundPointUpdateDispatch {
  rolloff(channelId: number, distanceBits: number): number;
  /** Vtable18: virtual523A0 or real177C4B0. */
  updateBackend(index: number): number;
  /** Vtable58: virtual17666E0 or real523A0. elapsed is uint32 milliseconds. */
  advanceBackend(index: number, elapsed: number): number;
  /** Bind updateNativeSoundChannelPriority to the same live channel/list state. */
  refreshPriority(): number;
}

/** Original16EA7F0. Its third native argument is unused. All fields and views
 * retain caller-owned identity so callbacks can change later branches. */
export function updateNativeSoundChannel(state: NativeSoundChannelUpdateState, elapsed: number, dispatch: NativeSoundChannelUpdateDispatch): number {
  elapsed >>>= 0;
  if (!state.firstBackend) return 36;
  if (state.channelFlags & 0x100) return 0;
  const remaining = state.value160 >>> 0;
  if (remaining !== 0 && (state.channelFlags & 0x400)) state.value160 = remaining <= elapsed ? 0 : (remaining - elapsed) >>> 0;
  let result = updateNativeSoundSpatial(state, (id, distance) => dispatch.rolloff(id, distance));
  if (result) return result;
  for (let index = 0; index < state.backendCount; index++) {
    result = dispatch.updateBackend(index);
    if (result) return result;
  }
  result = updateNativeSoundPoints(state, 0, dispatch);
  if (result) return result;
  if (state.firstBackend && (state.firstBackend.flags & 0x80)) return 0;
  for (let index = 0; index < state.backendCount; index++) {
    result = dispatch.advanceBackend(index, elapsed);
    if (result) return result;
  }
  if (!(state.channelFlags & 0x10)) {
    const firstListener = state.system.listeners[0];
    if (!firstListener) throw new Error("Missing native system91EC storage");
    if (!(firstListener.value6c & 0xff)) return 0;
  }
  result = dispatch.refreshPriority();
  if (result) return result;
  state.channelFlags = (state.channelFlags & ~0x10) >>> 0;
  return 0;
}
