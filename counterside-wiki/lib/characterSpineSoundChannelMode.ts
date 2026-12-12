import { setNativeSoundChannelAttributes } from "./characterSpineSoundChannelAttributes.ts";
import { setNativeSoundChannelVolume } from "./characterSpineSoundChannelVolume.ts";
import { setNativeSoundChannelPan } from "./characterSpineSoundPan.ts";
import { setNativeSoundChannelSpeakerLevels, setNativeSoundChannelMatrixRow } from "./characterSpineSoundChannelRouting.ts";
import { setNativeSoundChannelOcclusion } from "./characterSpineSoundOcclusion.ts";
import type { NativeSoundChannelAttributesState } from "./characterSpineSoundChannelAttributes";
import type { NativeSoundChannelVolumeState, NativeSoundChannelVolumeDispatch } from "./characterSpineSoundChannelVolume";
import type { NativeSoundChannelPanState } from "./characterSpineSoundPan";
import type { NativeSoundChannelMatrixState } from "./characterSpineSoundChannelRouting";
import type { NativeSoundChannelOcclusionState, NativeSoundChannelOcclusionDispatch } from "./characterSpineSoundOcclusion";

export interface NativeSoundChannelModeState extends NativeSoundChannelAttributesState, NativeSoundChannelVolumeState, NativeSoundChannelPanState, NativeSoundChannelMatrixState, NativeSoundChannelOcclusionState {
  firstSound: { value74: number; value60: number } | null;
  system9430Present: boolean;
  value264: number;
  value268: number;
}
export interface NativeSoundChannelModeDispatch extends NativeSoundChannelVolumeDispatch, NativeSoundChannelOcclusionDispatch {
  /** Owns each backend's live mode and shared channel fields. The first
   * backend's mutations must be visible through state.firstBackendMode. */
  setBackendMode(index: number, mode: number): number;
  setBackendPan(index: number, panBits: number, extraBits: number): number;
  setBackendLevels(index: number, levels: readonly number[]): number;
  setBackendRow(index: number, row: number, words: readonly number[], columns: number): number;
  notifyBackendAttributes(index: number): number;
  allocateMatrix(): NativeSoundChannelMatrixState["matrix"];
  /** Original16EA7F0; bind updateNativeSoundChannel to the caller's live views. */
  updateChannel(elapsed: number, option: number): number;
}
const storage = new DataView(new ArrayBuffer(4));
function increment(bits: number): number {
  if ((bits & 0x7fffffff) > 0x7f800000) return (bits | 0x400000) >>> 0;
  storage.setUint32(0, bits, true);
  storage.setFloat32(0, storage.getFloat32(0, true) + 1, true);
  return storage.getUint32(0, true);
}

/** Original16E8F90, composing the original channel setters. Re-read mutable
 * state after callbacks; retain matrix pointer identity when replaying rows. */
export function setNativeSoundChannelMode(state: NativeSoundChannelModeState, requestedMode: number, dispatch: NativeSoundChannelModeDispatch): number {
  requestedMode >>>= 0;
  if (!state.firstBackendPresent) return 36;
  const oldMode = state.firstBackendMode;
  for (let index = 0; index < state.backendCount; index++) {
    const result = dispatch.setBackendMode(index, requestedMode);
    if (result) return result;
  }
  const matrixRow = (row: number, words: readonly number[], columns: number, offset = 0) =>
    setNativeSoundChannelMatrixRow(state, row, words, columns, 1, () => dispatch.allocateMatrix(), (...args) => dispatch.setBackendRow(...args), offset);
  if (state.firstBackendMode & 0x40) {
    if (!(oldMode & 8) && (requestedMode & 8)) {
      const result = setNativeSoundChannelVolume(state, state.volumeBits, 0, dispatch);
      if (result) return result;
      const mask = state.firstSound?.value74 ?? 0, columns = (state.firstSound?.value60 ?? 0) | 0;
      if (mask & 0xfffff) {
        let bit = 1, source = 0;
        for (let row = 0; row < state.outputChannels; row++, bit = (bit * 2) >>> 0) {
          if (!(mask & bit)) continue;
          if (source >= 16) throw new Error("Native mode transition exceeds its local matrix storage");
          const words = new Array<number>(16).fill(0); words[source] = 0x3f800000;
          matrixRow(row, words, columns);
          if (++source >= columns) break;
        }
      } else if (state.routingMode === 0) {
        setNativeSoundChannelPan(state, state.panBits, 1, (...args) => dispatch.setBackendPan(...args));
      } else if (state.routingMode === 1) {
        setNativeSoundChannelSpeakerLevels(state, [...state.levels], 1, (...args) => dispatch.setBackendLevels(...args));
      } else if (state.routingMode === 2 && state.matrix) {
        for (let row = 0; row < state.outputChannels; row++) {
          const columns = state.maximumInputChannels, matrix = state.matrix;
          if (!matrix) throw new Error("Native mode transition lost its matrix storage");
          matrixRow(row, matrix.words, columns, Math.imul(row, columns));
        }
      }
    } else if (!(oldMode & 0x10) && (requestedMode & 0x10)) {
      const vector = state.vector214, saved = vector.words.slice(vector.offset, vector.offset + 3);
      if (saved.length !== 3 || saved.some(word => word === undefined)) throw new Error("Missing native mode vector storage");
      vector.words[vector.offset] = increment(saved[0]);
      const result = setNativeSoundChannelAttributes(state, { words: saved, offset: 0 }, state.vector220, index => dispatch.notifyBackendAttributes(index));
      if (result) return result;
    }
  } else if ((requestedMode & 0x10) && ((requestedMode & 0x4700000) || state.system9430Present)) {
    let result = setNativeSoundChannelAttributes(state, state.vector214, state.vector220, index => dispatch.notifyBackendAttributes(index));
    if (result) return result;
    state.channelFlags = (state.channelFlags | 0x10) >>> 0;
    result = dispatch.updateChannel(0, 0);
    if (result) return result;
    result = setNativeSoundChannelVolume(state, state.volumeBits, 0, dispatch);
    if (result) return result;
  }
  if ((requestedMode & 0x40000000) !== (oldMode & 0x40000000)) {
    if (requestedMode & 0x40000000) setNativeSoundChannelOcclusion(state, state.value264, state.value268, 1, dispatch);
    else state.channelFlags = (state.channelFlags | 0x10) >>> 0;
  }
  return 0;
}
