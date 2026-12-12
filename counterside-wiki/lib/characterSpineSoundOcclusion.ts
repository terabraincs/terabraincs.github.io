export interface NativeSoundChannelOcclusionState {
  firstBackendPresent: boolean;
  firstBackendMode: number;
  backendCount: number;
  /** Raw float32 words at the original channel offsets. */
  value254: number;
  value258: number;
  value25c: number;
  value260: number;
}

export interface NativeSoundChannelOcclusionDispatch {
  setBackendOcclusion(index: number, firstBits: number, secondBits: number): number;
  refreshPriority(): number;
}

const storage = new DataView(new ArrayBuffer(4));
function clamp(bits: number): number {
  storage.setUint32(0, bits, true);
  const value = storage.getFloat32(0, true);
  // MAXSS(input,+0), MINSS(result,+1), including unordered/equal operand2.
  return value > 0 ? value < 1 ? bits >>> 0 : 0x3f800000 : 0;
}

/** Original16E7D50. Backend errors are ignored; the priority result is returned.
 * The apply byte controls only the additional stored values, not dispatch. */
export function setNativeSoundChannelOcclusion(state: NativeSoundChannelOcclusionState, firstBits: number, secondBits: number, apply: number, dispatch: NativeSoundChannelOcclusionDispatch): number {
  if (!state.firstBackendPresent) return 36;
  if (!(state.firstBackendMode & 0x10)) return 47;
  const first = clamp(firstBits), second = clamp(secondBits);
  state.value254 = first;
  state.value258 = second;
  if (apply & 0xff) { state.value25c = first; state.value260 = second; }
  for (let index = 0; index < state.backendCount; index++) dispatch.setBackendOcclusion(index, first, second);
  return dispatch.refreshPriority();
}

/** Original1750280. The two occlusion arguments are unused. A null channel
 * returns0; otherwise vtable80 receives the channel's current194 value. */
export function setNativeSoundVirtualOcclusion(channel: { volumeBits: number } | null, setBackendVolume: (volumeBits: number) => number): number {
  return channel ? setBackendVolume(channel.volumeBits) : 0;
}
