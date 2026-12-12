const storage = new DataView(new ArrayBuffer(4));
const value = (bits: number): number => { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); };
const bits = (number: number): number => { storage.setFloat32(0, number, true); return storage.getUint32(0, true); };
const nan = (input: number): boolean => (input & 0x7fffffff) > 0x7f800000;
function arithmetic(a: number, b: number, operation: "add" | "sub" | "mul"): number {
  if (nan(a)) return (a | 0x400000) >>> 0;
  if (nan(b)) return (b | 0x400000) >>> 0;
  const x = value(a), y = value(b), result = operation === "add" ? x + y : operation === "sub" ? x - y : x * y;
  return Number.isNaN(result) ? 0xffc00000 : bits(result);
}
function squareRoot(input: number): number {
  if (nan(input)) return (input | 0x400000) >>> 0;
  const result = Math.sqrt(value(input)); return Number.isNaN(result) ? 0xffc00000 : bits(result);
}

export interface NativeSoundChannelPanState {
  panBits: number;
  routingMode: number;
  firstBackendPresent: boolean;
  firstBackendMode: number;
  backendCount: number;
}

/** Original16E9490, with caller-owned backend dispatch. The first backend's
 * mode10 suppresses every setter, after updating the channel's stored fields. */
export function setNativeSoundChannelPan(state: NativeSoundChannelPanState, inputBits: number, apply: number, setBackendPan: (index: number, panBits: number, extraBits: number) => number): number {
  if (!state.firstBackendPresent) return 36;
  let bounded = value(inputBits) > -1 ? inputBits >>> 0 : 0xbf800000;
  if (!(value(bounded) < 1)) bounded = 0x3f800000;
  state.routingMode = 0; state.panBits = bounded;
  if ((state.firstBackendMode & 0x10) || !(apply & 0xff)) return 0;
  let firstError = 0;
  for (let index = 0; index < state.backendCount; index++) {
    const result = setBackendPan(index, bounded, 0x3f800000);
    if (!firstError) firstError = result;
  }
  return firstError;
}

export interface NativeSoundPanBackend {
  sound: { format: number } | null;
  auxiliaryChannels: number | null;
  outputMode: number;
}
export interface NativeSoundPanDispatch {
  /** Original16F0700. Called only when sound38 exists; errors propagate. */
  getSoundChannels(): { result: number; channels: number };
  /** Original vtableA0. All eight arguments are raw float32 bits in ABI order. */
  setSpeakerLevels(levels: readonly number[]): number;
}

/** Original1768500. Its second float argument is unused. The dispatch ports
 * preserve the native metadata lookup and subsequent speaker-matrix boundary. */
export function setNativeSoundBackendPan(state: NativeSoundPanBackend, panBits: number, dispatch: NativeSoundPanDispatch): number {
  const one = 0x3f800000, half = 0x3f000000;
  let right = arithmetic(arithmetic(panBits >>> 0, one, "add"), half, "mul"), channels: number, format = 0;
  if (state.sound) {
    const source = dispatch.getSoundChannels(); if (source.result) return source.result;
    channels = source.channels; format = state.sound.format;
  } else {
    if (state.auxiliaryChannels === null) return 36;
    channels = state.auxiliaryChannels;
  }
  let left = one;
  if (channels === 1) {
    left = arithmetic(one, right, "sub");
    if (state.outputMode !== 1000) { left = squareRoot(left); right = squareRoot(right); }
    return dispatch.setSpeakerLevels([left, right, 0, 0, 0, 0, 0, 0]);
  }
  if (value(right) > 0.5) {
    left = arithmetic(one, right, "sub"); right = one; left = arithmetic(left, left, "add");
  } else right = arithmetic(right, right, "add");
  if (channels === 2 && !(format & 0x10000000)) return dispatch.setSpeakerLevels([left, right, 0, 0, 0, 0, 0, 0]);
  return dispatch.setSpeakerLevels([left, right, one, one, left, right, left, right]);
}
