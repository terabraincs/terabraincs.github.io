import { setNativeSoundConnectionGain } from "./characterSpineSoundConnectionSettings.ts";
import type { NativeSoundConnectionSettings } from "./characterSpineSoundConnectionSettings";

const storage = new DataView(new ArrayBuffer(4));
const value = (bits: number): number => { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); };
const bits = (number: number): number => { storage.setFloat32(0, number, true); return storage.getUint32(0, true); };
const nan = (a: number): boolean => (a & 0x7fffffff) > 0x7f800000;
function op(a: number, b: number, operation: "add" | "sub" | "mul" | "div"): number {
  if (nan(a)) return (a | 0x400000) >>> 0;
  if (nan(b)) return (b | 0x400000) >>> 0;
  const x = value(a), y = value(b), result = operation === "add" ? x + y : operation === "sub" ? x - y : operation === "mul" ? x * y : x / y;
  return Number.isNaN(result) ? 0xffc00000 : bits(result);
}
const min = (a: number, b: number): number => value(a) < value(b) ? a : b;
const below = (a: number, b: number): boolean => value(a) < value(b) || nan(a) || nan(b);
const one = 0x3f800000, fullCutoff = 0x46ac4400, minimumCutoff = 0x41200000;

export interface NativeSoundDirectVolumeFilter {
  id: number;
  flags: number;
  dispatchRva: string;
  callbackRva: string | null;
  parameterCount: number;
  minimumBits: number;
  maximumBits: number;
  pendingBits: number;
  owner: "self" | "other" | null;
}
export interface NativeSoundDirectVolumeState {
  channelFlags: number;
  channelValues: Record<string, number>;
  group84: number;
  group90: number;
  soundGroup80: number | null;
  backend78: number;
  systemFlags: number;
  system958c: number;
  system9590: number;
  system9594: number;
  lowPass: number | null;
  highPass: number | null;
  filters: NativeSoundDirectVolumeFilter[];
  connection: NativeSoundConnectionSettings;
}

/** Original generic16E3B80 with simple-filter callback1710410, parameter0.
 * The owning slot changes only after validation. This writes a pending cutoff;
 * filter coefficients and PCM history are handled by separate original paths. */
export function setNativeSoundSimpleFilterCutoff(filter: NativeSoundDirectVolumeFilter, cutoff: number): number {
  if (filter.dispatchRva !== "16e3b80") throw new Error("Native direct-volume filter dispatch is not implemented");
  if (filter.callbackRva === null) return 80;
  if (filter.parameterCount <= 0) return 37;
  if (filter.callbackRva !== "1710410") throw new Error("Native simple-filter parameter callback is not implemented");
  const bounded = min(value(filter.minimumBits) > value(cutoff) ? filter.minimumBits : cutoff, filter.maximumBits);
  filter.owner = "self";
  filter.pendingBits = bounded;
  return 0;
}

/** Original176AA20 including the filter-present branches. Shared filters retain
 * their identity; ignored filter-setter errors do not skip the connection gain. */
export function setNativeSoundDirectVolume(state: NativeSoundDirectVolumeState, volume: number): 0 {
  const c = state.channelValues;
  const field = (offset: string): number => {
    const result = c[offset]; if (result === undefined) throw new Error(`Missing native channel field ${offset}`); return result;
  };
  const filter = (id: number): NativeSoundDirectVolumeFilter => {
    const result = state.filters.find(entry => entry.id === id); if (!result) throw new Error("Missing native direct-volume filter"); return result;
  };
  let gain = (state.channelFlags & 8) ? 0 : volume >>> 0;
  gain = op(gain, field("158"), "mul");
  gain = op(gain, field("208"), "mul");
  const complement = op(one, field("288"), "sub");
  const blend20c = op(op(field("288"), field("20c"), "mul"), complement, "add");
  const blend238 = op(op(field("288"), field("238"), "mul"), complement, "add");
  gain = op(gain, blend20c, "mul");
  gain = op(gain, state.group84, "mul");
  gain = op(gain, blend238, "mul");
  if (state.soundGroup80 !== null) gain = op(gain, state.soundGroup80, "mul");
  let obstruction = op(op(one, field("264"), "sub"), op(one, field("254"), "sub"), "mul");
  obstruction = op(obstruction, state.group90, "mul");
  if (state.lowPass === null) gain = op(gain, obstruction, "mul");
  else {
    const low = filter(state.lowPass);
    obstruction = op(obstruction, field("180"), "mul");
    let angleCutoff = fullCutoff;
    if (state.systemFlags & 0x10) {
      let angle = state.backend78;
      const near = op(state.system958c, 0x3f000000, "mul"), far = op(state.system9590, 0x3f000000, "mul");
      if (value(angle) > 180) angle = op(0x43b40000, angle, "sub");
      if (value(angle) > value(near)) {
        if (!below(angle, far)) angleCutoff = state.system9594;
        else {
          const fraction = op(op(angle, near, "sub"), op(far, near, "sub"), "div");
          angleCutoff = op(op(op(one, fraction, "sub"), op(fullCutoff, state.system9594, "sub"), "mul"), state.system9594, "add");
        }
      }
    }
    let depth = 0;
    if ((state.systemFlags & 0x200) && state.highPass !== null) {
      const high = filter(state.highPass);
      if (state.channelFlags & 0x1000) depth = field("290");
      else if (value(field("22c")) > value(field("234"))) depth = one;
      else if (value(field("22c")) > value(field("230"))) depth = op(op(field("22c"), field("230"), "sub"), op(field("234"), field("230"), "sub"), "div");
      if (value(depth) > 0) {
        high.flags = (high.flags & ~4) >>> 0;
        const cutoff = op(op(op(field("294"), minimumCutoff, "sub"), op(depth, depth, "mul"), "mul"), minimumCutoff, "add");
        setNativeSoundSimpleFilterCutoff(high, cutoff);
      } else high.flags = (high.flags | 4) >>> 0;
    }
    const blendedCutoff = op(op(field("288"), angleCutoff, "mul"), op(op(one, field("288"), "sub"), fullCutoff, "mul"), "add");
    if (!below(obstruction, one) && !below(blendedCutoff, fullCutoff) && !(value(depth) > 0)) low.flags = (low.flags | 4) >>> 0;
    else {
      low.flags = (low.flags & ~4) >>> 0;
      const remaining = op(one, depth, "sub");
      const depthCutoff = op(op(op(remaining, remaining, "mul"), op(fullCutoff, field("294"), "sub"), "mul"), field("294"), "add");
      const obstructionCutoff = min(op(op(obstruction, fullCutoff, "mul"), obstruction, "mul"), blendedCutoff);
      setNativeSoundSimpleFilterCutoff(low, min(depthCutoff, obstructionCutoff));
    }
  }
  return setNativeSoundConnectionGain(state.connection, gain);
}
