export interface NativeSoundChannelVolumeState {
  /** Raw float32 bits of channel194. */
  volumeBits: number;
  channelFlags: number;
  /** The original checks channel90 independently of the signed channel88 count. */
  firstBackendPresent: boolean;
  backendCount: number;
}

export interface NativeSoundChannelVolumeDispatch {
  /** Vtable80 of the backend in the current channel slot. Implementations own
   * their shared real-volume state; the wrapper never clones backend state. */
  setBackendVolume(index: number, volumeBits: number): number;
  /** Original16EA930, including any resulting list/virtualization changes. */
  refreshPriority(): number;
}

const storage = new DataView(new ArrayBuffer(4));
const value = (bits: number): number => { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); };

/** Original16EA350. The backend loop intentionally keeps the LAST result,
 * whereas the optional priority call replaces that result. force uses R8b. */
export function setNativeSoundChannelVolume(state: NativeSoundChannelVolumeState, inputBits: number, force: number, dispatch: NativeSoundChannelVolumeDispatch): number {
  if (!state.firstBackendPresent) return 36;
  // MAXSS(input,+0), then MINSS(result,1000): equal/unordered selects operand2.
  let bounded = value(inputBits) > 0 ? inputBits >>> 0 : 0;
  if (!(value(bounded) < 1000)) bounded = 0x447a0000;
  const previous = value(state.volumeBits), next = value(bounded);
  // UCOMISS/JE treats an unordered previous value as unchanged.
  const changed = !Number.isNaN(previous) && next !== previous;
  state.volumeBits = bounded;
  const backendBits = state.channelFlags & 8 ? 0 : bounded;
  let result = 0;
  for (let index = 0; index < state.backendCount; index++) result = dispatch.setBackendVolume(index, backendBits);
  if (changed || (force & 0xff)) result = dispatch.refreshPriority();
  return result;
}
