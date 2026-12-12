export interface NativeSoundChannelRoutingState {
  firstBackendPresent: boolean;
  firstBackendMode: number;
  backendCount: number;
  routingMode: number;
  levels: number[];
}
export interface NativeSoundChannelMatrixState extends NativeSoundChannelRoutingState {
  outputMode: number;
  maximumInputChannels: number;
  outputChannels: number;
  matrix: { id: number; words: number[] } | null;
}
const storage = new DataView(new ArrayBuffer(4));
function value(bits: number): number { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); }

/** Original16E6F40. Argument errors precede the missing-backend error. A negative
 * signed column count succeeds without writing. Copies raw words forwards, so
 * overlapping source/output ranges must not be replaced with a snapshot copy. */
export function readNativeSoundChannelMatrixRow(state: Pick<NativeSoundChannelMatrixState,
  "firstBackendPresent" | "outputChannels" | "maximumInputChannels" | "matrix">,
  row: number, output: number[] | Uint32Array | null, requestedColumns: number, outputOffset = 0): number {
  row |= 0; requestedColumns |= 0;
  if (output === null || requestedColumns === 0 || row < 0 || row >= state.outputChannels) return 37;
  if (!state.firstBackendPresent) return 36;
  if (requestedColumns < 0) return 0;
  if (outputOffset < 0 || outputOffset + requestedColumns > output.length) throw new Error("Native matrix output exceeds supplied storage");
  if (state.matrix === null) {
    for (let column = 0; column < requestedColumns; column++) output[outputOffset + column] = 0;
  } else {
    for (let column = 0; column < requestedColumns; column++) {
      const index = (Math.imul(row, state.maximumInputChannels) + column) | 0;
      const word = state.matrix?.words[index];
      if (word === undefined) throw new Error("Native matrix read exceeds supplied storage");
      output[outputOffset + column] = word >>> 0;
    }
  }
  return 0;
}

/** Original16EA130. COMISS allows negative zero through the lower bound;
 * unordered values become positive zero. The final argument uses its low byte. */
export function setNativeSoundChannelSpeakerLevels(state: NativeSoundChannelRoutingState, levels: readonly number[], apply: number, setBackendLevels: (index: number, levels: readonly number[]) => number): number {
  if (!state.firstBackendPresent) return 36;
  if (levels.length !== 8 || state.levels.length !== 8) throw new Error("Native channel requires eight speaker levels");
  for (let i = 0; i < 8; i++) {
    const v = value(levels[i]); state.levels[i] = !(v >= 0) ? 0 : v < 5 ? levels[i] >>> 0 : 0x40a00000;
  }
  state.routingMode = 1;
  if ((state.firstBackendMode & 0x10) || !(apply & 0xff)) return 0;
  let firstError = 0;
  for (let i = 0; i < state.backendCount; i++) {
    const result = setBackendLevels(i, state.levels); if (!firstError) firstError = result;
  }
  return firstError;
}

/** Original16E9D90. Caller owns matrix/pool identity. inputOffset preserves
 * aliased saved-matrix rows used by16E8210 without taking a premature copy.
 * allocateMatrix must implement the native pool boundary, including failure. */
export function setNativeSoundChannelMatrixRow(state: NativeSoundChannelMatrixState, row: number, input: ArrayLike<number> | null, requestedColumns: number, apply: number, allocateMatrix: () => NativeSoundChannelMatrixState["matrix"], setBackendRow: (index: number, row: number, input: readonly number[], columns: number) => number, inputOffset = 0): number {
  row |= 0; requestedColumns |= 0;
  if (!state.firstBackendPresent) return 36;
  if (input === null) return 37;
  if (requestedColumns > state.maximumInputChannels) return 77;
  if (row < 0 || row >= state.outputChannels) return 37;
  switch (state.outputMode) {
    case 1: if (row !== 0) return 39; break;
    case 2: if (row > 1) return 39; break;
    case 3:
      if (row & 0xfffffffa) return 39;
      if (row === 4) row = 2; else if (row === 5) row = 3;
      break;
    case 4:
      if (row === 3 || row >= 6) return 39;
      if (row === 4) row = 3; else if (row === 5) row = 4;
      break;
    case 5: case 7: case 8: if (row > 5) return 39; break;
    case 6: case 9: if (row > 7) return 39; break;
  }
  if (state.matrix === null) state.matrix = allocateMatrix();
  if (state.matrix === null) return 43;
  if (requestedColumns > 16) throw new Error("Native channel matrix row exceeds local storage");
  const temporary = new Array<number>(16).fill(0);
  for (let i = 0; i < requestedColumns; i++) {
    const word = input[inputOffset + i]; if (word === undefined) throw new Error("Missing native channel matrix input");
    const v = value(word), bounded = v > 0 ? v < 1000 ? word >>> 0 : 0x447a0000 : 0;
    const index = Math.imul(row, state.maximumInputChannels) + i;
    if (index < 0 || index >= state.matrix.words.length) throw new Error("Native channel matrix storage is too small");
    state.matrix.words[index] = bounded; temporary[i] = bounded;
  }
  state.routingMode = 2;
  if ((state.firstBackendMode & 0x10) || !(apply & 0xff)) return 0;
  let firstError = 0;
  for (let i = 0; i < state.backendCount; i++) {
    const result = setBackendRow(i, row, temporary, requestedColumns); if (!firstError) firstError = result;
  }
  return firstError;
}
