const buffer = new ArrayBuffer(4), view = new DataView(buffer);
const number = (bits: number): number => { view.setUint32(0, bits, true); return view.getFloat32(0, true); };
const bits = (value: number): number => { view.setFloat32(0, value, true); return view.getUint32(0, true); };
const nan = (value: number): boolean => (value & 0x7fffffff) > 0x7f800000;
function arithmetic(left: number, right: number, operation: "add" | "sub" | "mul" | "div"): number {
  if (nan(left)) return (left | 0x400000) >>> 0;
  if (nan(right)) return (right | 0x400000) >>> 0;
  const a = number(left), b = number(right);
  const value = operation === "add" ? a + b : operation === "sub" ? a - b : operation === "mul" ? a * b : a / b;
  return Number.isNaN(value) ? 0xffc00000 : bits(value);
}
const minimum = (left: number, right: number): number => number(left) < number(right) ? left : right;
const maximum = (left: number, right: number): number => number(left) > number(right) ? left : right;
const fixedStep = (frequency: number, outputRate: number): string => {
  const result = number(arithmetic(arithmetic(frequency, bits(outputRate | 0), "div"), 0x4f800000, "mul"));
  const integer = !Number.isFinite(result) || result < -9223372036854775808 || result >= 9223372036854775808 ?
    BigInt("-9223372036854775808") : BigInt(Math.trunc(result));
  return BigInt.asUintN(64, integer).toString(16).padStart(16, "0");
};

export interface NativeSoundFrequencyDecoder {
  id: number;
  kind: "source" | "pcm";
  frequencyBits: number;
  outputRate: number;
  direction: number;
  step: string;
  pcmHeaderPresent?: boolean;
  pcmMode?: number;
}
export interface NativeSoundFrequencyBackend {
  kind: "real" | "virtual";
  minimumBits: number;
  maximumBits: number;
  adpcm: number | null;
  auxiliary: number | null;
  pcm: number | null;
}
export interface NativeSoundFrequencyState {
  frequencyBits: number;
  value210Bits: number;
  value288Bits: number;
  group9CBits: number;
  syncPoints: boolean;
  backends: NativeSoundFrequencyBackend[];
  decoders: NativeSoundFrequencyDecoder[];
}

export interface NativeSoundChannelFrequencyView {
  firstBackend: { minimumBits: number; maximumBits: number } | null;
  backendCount: number;
  frequencyBits: number;
  syncPoints: boolean;
}
export interface NativeSoundChannelFrequencyDispatch {
  setBackendFrequency(index: number, bits: number): number;
  updateSyncPoints(reset: number): void;
}

/** Original16E8A60 wrapper with live channel88/90 views. Each backend sees the
 * current channel198; the count is reread after each call. */
export function dispatchNativeSoundChannelFrequency(state: NativeSoundChannelFrequencyView, frequency: number, dispatch: NativeSoundChannelFrequencyDispatch): number {
  const first = state.firstBackend;
  if (!first) return 36;
  const previous = number(state.frequencyBits);
  state.frequencyBits = minimum(maximum(first.minimumBits, frequency >>> 0), first.maximumBits);
  let result = 0;
  for (let index = 0; index < state.backendCount; index++) {
    const next = dispatch.setBackendFrequency(index, state.frequencyBits);
    if (!result) result = next;
  }
  const current = number(state.frequencyBits);
  const crosses = (!(previous >= 0) && (current > 0 || Number.isNaN(current))) || (previous > 0 && current < 0);
  if (state.syncPoints && crosses) dispatch.updateSyncPoints(1);
  return result;
}

/** Original1701E80 and1775180. Preserve the moved frequency's NaN payload,
 * signed zero and XOR sign bit independently of later arithmetic. */
export function setNativeSoundDecoderFrequency(decoder: NativeSoundFrequencyDecoder, frequency: number): 0 {
  frequency >>>= 0;
  if (!(number(frequency) >= 0)) {
    frequency = (frequency ^ 0x80000000) >>> 0; decoder.direction = 1;
  } else if (decoder.kind === "source" || (decoder.pcmHeaderPresent && !((decoder.pcmMode ?? 0) & 4))) decoder.direction = 0;
  decoder.frequencyBits = frequency;
  decoder.step = fixedStep(frequency, decoder.outputRate);
  return 0;
}

/** Original1768320. The owning channel and group's scalar values remain
 * separate inputs; ADPCM takes precedence over auxiliary, then PCM. */
export function setNativeSoundBackendFrequency(state: Pick<NativeSoundFrequencyState, "value210Bits" | "value288Bits" | "group9CBits" | "decoders">, backend: NativeSoundFrequencyBackend, frequency: number): 0 {
  if (backend.kind === "virtual") return 0;
  const id = backend.adpcm ?? backend.auxiliary ?? backend.pcm;
  if (id === null) return 0;
  const decoder = state.decoders.find(d => d.id === id);
  if (!decoder) throw new Error("Missing native frequency decoder");
  const complement = arithmetic(0x3f800000, state.value288Bits, "sub");
  let value = arithmetic(state.value288Bits, state.value210Bits, "mul");
  value = arithmetic(value, complement, "add");
  value = arithmetic(value, frequency, "mul");
  value = arithmetic(value, state.group9CBits, "mul");
  value = maximum(minimum(value, backend.maximumBits), backend.minimumBits);
  return setNativeSoundDecoderFrequency(decoder, value);
}

/** Original16E8A60. Sync-point recalculation is a separate original routine;
 * callers using that path must supply its implementation. */
export function setNativeSoundChannelFrequency(state: NativeSoundFrequencyState, frequency: number, updateSyncPoints?: () => void): number {
  return dispatchNativeSoundChannelFrequency({
    get firstBackend() { return state.backends[0] ?? null; },
    get backendCount() { return state.backends.length; },
    get frequencyBits() { return state.frequencyBits; },
    set frequencyBits(bits: number) { state.frequencyBits = bits; },
    get syncPoints() { return state.syncPoints; },
  }, frequency, {
    setBackendFrequency: (index, bits) => setNativeSoundBackendFrequency(state, state.backends[index], bits),
    updateSyncPoints: () => {
      if (!updateSyncPoints) throw new Error("Native frequency sync-point update is not implemented");
      updateSyncPoints();
    },
  });
}
