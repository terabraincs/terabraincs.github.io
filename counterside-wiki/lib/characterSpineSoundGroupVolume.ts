import { setNativeSoundConnectionGain } from "./characterSpineSoundConnectionSettings.ts";
import type { NativeSoundConnectionSettings } from "./characterSpineSoundConnectionSettings";

const storage = new DataView(new ArrayBuffer(4));
const number = (bits: number): number => { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); };
const bits = (value: number): number => { storage.setFloat32(0, value, true); return storage.getUint32(0, true); };
const nan = (value: number): boolean => (value & 0x7fffffff) > 0x7f800000;
function op(left: number, right: number, operation: "add" | "sub" | "mul"): number {
  if (nan(left)) return (left | 0x400000) >>> 0;
  if (nan(right)) return (right | 0x400000) >>> 0;
  const a = number(left), b = number(right), value = operation === "add" ? a + b : operation === "sub" ? a - b : a * b;
  return Number.isNaN(value) ? 0xffc00000 : bits(value);
}

/** Original176AECA: signed int32 ->float32, multiply float32 .0005,
 * pow(double10,double exponent), round tofloat32. This is separate from the
 * audio mixer's approximate power routine. */
export function nativeSoundGroupSendLevel(level: number): number {
  return bits(Math.pow(10, number(op(bits(level | 0), 0x3a03126f, "mul"))));
}
export interface NativeSoundGroupVolumeSlot {
  active: boolean;
  entriesPresent: boolean;
  /** The slot's40-byte record selected by the current channelId. Other
   * channels' records are outside this call's inputs and remain untouched. */
  selected: { level: number; userDataPresent: boolean; connection: number | null; extraGainBits: number } | null;
}
export interface NativeSoundGroupVolumeState {
  channelId: number;
  channelFlags: number;
  channelValues: Record<string, number>;
  backendMode: number;
  group84: number;
  group94: number;
  groupGraphGainBits: number;
  soundGroup80: number | null;
  systemA4f8: number;
  target: { kind: "99e8" | "a138" | "other"; channelCount: number; volumeBits: number; slots: NativeSoundGroupVolumeSlot[] } | null;
  connections: { id: number; settings: NativeSoundConnectionSettings }[];
}

/** Original176AD70,16E4630 and16E4780 on the current channel's slot records.
 * Keep connection identity across slots. A missing connection ends the whole
 * call successfully; a missing record table or invalid channel returns early. */
export function setNativeSoundGroupVolume(state: NativeSoundGroupVolumeState, volume: number): number {
  const target = state.target;
  if (target === null) return 37;
  const field = (offset: string): number => {
    const value = state.channelValues[offset]; if (value === undefined) throw new Error(`Missing native channel field ${offset}`); return value;
  };
  volume = (state.channelFlags & 8) ? 0 : volume >>> 0;
  for (let index = 0; index < 4; index++) {
    const slot = target.slots[index]; if (!slot) throw new Error("Missing native group slot");
    if (!slot.active) continue;
    if (!slot.entriesPresent) return 71;
    if (state.channelId < 0 || state.channelId >= target.channelCount) return 37;
    const selected = slot.selected; if (!selected) throw new Error("Missing native group channel record");
    if (selected.connection === null) return 0;
    const connection = state.connections.find(entry => entry.id === selected.connection);
    if (!connection) throw new Error("Missing native group connection");
    const scale = nativeSoundGroupSendLevel(selected.level);
    let gain = 0;
    const reverbPath = target.kind === "a138" || (target.kind === "99e8" && !!(state.backendMode & 0x10));
    if (target.kind === "99e8" && !(state.backendMode & 0x10)) {
      gain = scale;
      if (!selected.userDataPresent) gain = op(op(gain, state.group84, "mul"), volume, "mul");
    } else if (reverbPath) {
      if ((state.backendMode & 0x10) && !(target.kind === "99e8" && state.systemA4f8 !== 0)) {
        gain = scale;
        if (!selected.userDataPresent) {
          const attenuation = op(op(op(0x3f800000, field("268"), "sub"), op(0x3f800000, field("258"), "sub"), "mul"), state.group94, "mul");
          gain = op(attenuation, gain, "mul");
          gain = op(gain, field("158"), "mul"); gain = op(gain, field("20c"), "mul"); gain = op(gain, state.group84, "mul");
          if (state.soundGroup80 !== null) gain = op(gain, state.soundGroup80, "mul");
          gain = op(gain, volume, "mul");
        }
      }
    } else if (!(state.backendMode & 8)) {
      const zero = target.slots[0];
      if (!zero.entriesPresent || !zero.selected) throw new Error("Original custom send requires the channel's slot0 record");
      const maximum = number(target.volumeBits) > number(zero.selected.extraGainBits) ? target.volumeBits : zero.selected.extraGainBits;
      gain = op(scale, maximum, "mul");
      if (!selected.userDataPresent) {
        const attenuation = op(op(op(0x3f800000, field("268"), "sub"), op(0x3f800000, field("258"), "sub"), "mul"), state.group94, "mul");
        gain = op(attenuation, gain, "mul"); gain = op(gain, field("158"), "mul"); gain = op(gain, field("20c"), "mul"); gain = op(gain, state.group84, "mul");
        if (state.soundGroup80 !== null) gain = op(gain, state.soundGroup80, "mul");
        gain = op(gain, volume, "mul");
      }
    }
    let base = op(field("158"), state.group84, "mul");
    if (state.soundGroup80 !== null) base = op(base, state.soundGroup80, "mul");
    base = op(base, volume, "mul");
    const desired = op(scale, base, "mul");
    gain = op(gain, op(op(desired, gain, "sub"), op(0x3f800000, field("288"), "sub"), "mul"), "add");
    gain = op(gain, state.groupGraphGainBits, "mul");
    const result = setNativeSoundConnectionGain(connection.settings, gain);
    if (result) return result;
  }
  return 0;
}
