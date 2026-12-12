import { buildNativeSoundSpeakerMatrix } from "./characterSpineSoundSpeakerMatrix.ts";
import { setNativeSoundConnectionMatrix, setNativeSoundConnectionRow } from "./characterSpineSoundConnectionMatrix.ts";
import type { NativeSoundConnectionSettings } from "./characterSpineSoundConnectionSettings";

export interface NativeSoundSpeakerSlot {
  active: boolean;
  entriesPresent: boolean;
  selected: { connectionId: number | null; userDataPresent: boolean } | null;
}
export interface NativeSoundSpeakerLevelsState {
  value18: number;
  sound: { format: number } | null;
  auxiliaryChannels: number | null;
  channel: {
    id: number; outputMode: number; flags: number; overrides: readonly number[];
  } | null;
  outputChannels: number;
  directConnectionId: number;
  /** backend4B8/270/498; null is an actual null native pointer identity. */
  sourceIds: readonly (number | null)[];
  connections: { id: number; sourceId: number | null; settings: NativeSoundConnectionSettings }[];
  /** 99E8, A138, then A318 list order. Only slot0 of A138 and role1 list
   * entries is visited; all four 99E8 slots are visited. */
  groups: { role: number | null; channelCount: number; slots: NativeSoundSpeakerSlot[] }[];
}
const storage = new DataView(new ArrayBuffer(4));
const value = (bits: number): number => { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); };
const nan = (bits: number): boolean => (bits & 0x7fffffff) > 0x7f800000;
function multiply(a: number, b: number): number {
  if (nan(a)) return (a | 0x400000) >>> 0;
  if (nan(b)) return (b | 0x400000) >>> 0;
  const result = value(a) * value(b); if (Number.isNaN(result)) return 0xffc00000;
  storage.setFloat32(0, result, true); return storage.getUint32(0, true);
}

/** Original1769C20 with unchanged16DFDE0/16EF0D0 arithmetic and16E4630
 * selection semantics. Shared direct/send connections retain identity and
 * mutation order. The codec channel query remains a required external port. */
export function setNativeSoundSpeakerLevels(state: NativeSoundSpeakerLevelsState, levels: readonly number[], getSoundChannels: () => { result: number; channels: number }): number {
  if (state.value18 > 0) return 0;
  let channels: number, format = 0;
  if (state.sound) {
    const source = getSoundChannels(); if (source.result) return source.result;
    channels = source.channels;
    const flags = state.sound.format;
    if (flags & 0x10000000) format = 1;
    else if (flags & 0x20000000) format = 2;
    else if (flags & 0x40000000) format = 3;
    else if (flags === 0x33) channels = 4;
  } else {
    if (state.auxiliaryChannels === null) return 36;
    channels = state.auxiliaryChannels;
  }
  const channel = state.channel; if (!channel) throw new Error("Missing native speaker channel");
  // Native local matrix is1024 bytes. Holes deliberately stay undefined: a
  // configuration that reads uninitialized native stack is not invented here.
  const matrix = new Array<number>(256);
  const built = buildNativeSoundSpeakerMatrix(levels, channel.outputMode, channels, format, matrix);
  if (built.result) return built.result;
  const columns = built.columns;
  if (channel.flags & 0x80) {
    for (let row = 0; row < state.outputChannels; row++) for (let column = 0; column < columns; column++) {
      const index = row * columns + column, gain = channel.overrides[column];
      if (matrix[index] === undefined || gain === undefined) throw new Error("Native speaker override reads unavailable storage");
      matrix[index] = multiply(matrix[index], gain);
    }
  }
  const rows = channel.outputMode === 2 || channel.outputMode === 1000 ? 2 : state.outputChannels;
  return applySpeakerConnections(state, settings => setNativeSoundConnectionMatrix(settings, matrix, rows, columns));
}

/** Original1769060. Unlike1769C20, channel overrides are unconditional. Its
 * four-at-a-time loop multiplies input*override, but the tail reverses operands;
 * preserve that distinction for NaN payloads. */
export function setNativeSoundBackendSpeakerRow(state: NativeSoundSpeakerLevelsState, row: number, input: ArrayLike<number>, requestedColumns: number): number {
  if (state.value18 > 0) return 0;
  const channel = state.channel; if (!channel) throw new Error("Missing native speaker row channel");
  if (requestedColumns > 16) throw new Error("Native speaker row exceeds local storage");
  const matrix = new Array<number>(Math.max(0, requestedColumns));
  const grouped = requestedColumns >= 4 ? Math.floor(requestedColumns / 4) * 4 : 0;
  for (let i = 0; i < requestedColumns; i++) {
    const gain = channel.overrides[i], word = input[i];
    if (gain === undefined || word === undefined) throw new Error("Missing native speaker row input");
    matrix[i] = i < grouped ? multiply(word, gain) : multiply(gain, word);
  }
  return applySpeakerConnections(state, settings => setNativeSoundConnectionRow(settings, row, matrix, requestedColumns));
}

/** The direct/send traversal is identical in1769C20 and1769060. */
function applySpeakerConnections(state: NativeSoundSpeakerLevelsState, apply: (settings: NativeSoundConnectionSettings) => number): number {
  const channel = state.channel; if (!channel) throw new Error("Missing native speaker channel");
  const connection = (id: number) => {
    const result = state.connections.find(entry => entry.id === id);
    if (!result) throw new Error("Missing native speaker connection"); return result;
  };
  const direct = connection(state.directConnectionId);
  const result = apply(direct.settings); if (result) return result;
  if (state.sourceIds.length !== 3 || state.groups.length < 2) throw new Error("Missing native speaker send metadata");
  for (let groupIndex = 0; groupIndex < state.groups.length; groupIndex++) {
    const group = state.groups[groupIndex]; if (groupIndex >= 2 && group.role !== 1) continue;
    for (let slotIndex = 0; slotIndex < (groupIndex === 0 ? 4 : 1); slotIndex++) {
      const slot = group.slots[slotIndex]; if (!slot) throw new Error("Missing native speaker slot");
      if (!slot.active) continue;
      // 16E4630 writes a null connection for71/37. This wrapper intentionally
      // ignores its return value and proceeds to the next slot.
      if (!slot.entriesPresent || channel.id < 0 || channel.id >= group.channelCount) continue;
      if (!slot.selected) throw new Error("Missing native speaker channel record");
      if (slot.selected.connectionId === null) continue;
      const edge = connection(slot.selected.connectionId);
      if (!state.sourceIds.includes(edge.sourceId) || slot.selected.userDataPresent) continue;
      const result = apply(edge.settings); if (result) return result;
    }
  }
  return 0;
}
