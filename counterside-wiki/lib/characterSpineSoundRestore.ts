import type { NativeSoundWordView } from "./characterSpineSoundChannelAttributes";

export interface NativeSoundRestoreMatrix { id: number; words: number[] }
/** Live views of the original64-byte restart packet, including its matrix identity. */
export interface NativeSoundRestoreSnapshot {
  matrix: NativeSoundRestoreMatrix | null;
  position: number;
  loopStart: number;
  loopEnd: number;
  loopCount: number;
  mute: number;
  mode: number;
}
export interface NativeSoundRestoreState {
  firstBackendPresent: boolean;
  firstSoundPresent: boolean;
  backendCount: number;
  volumeBits: number;
  frequencyBits: number;
  routingMode: number;
  panBits: number;
  levels: number[];
  matrix: NativeSoundRestoreMatrix | null;
  outputChannels: number;
  maximumInputChannels: number;
  vector214: NativeSoundWordView;
  vector220: NativeSoundWordView;
  dsp188: number | null;
  callbackPresent: boolean;
  channelId: number;
}
/** Bind channel setters to their verified implementations on the same live
 * channel views. Backend methods retain vtable semantics and callback mutations. */
export interface NativeSoundRestoreDispatch {
  setMode(mode: number): number;
  setVolume(bits: number, force: number): number;
  setFrequency(bits: number): number;
  setPan(bits: number, apply: number): number;
  setLevels(levels: readonly number[], apply: number): number;
  releaseMatrix(matrix: NativeSoundRestoreMatrix): number;
  setMatrixRow(row: number, matrix: NativeSoundRestoreMatrix, offset: number, columns: number, apply: number): number;
  setAttributes(vector214: NativeSoundWordView, vector220: NativeSoundWordView): number;
  restoreBackend(index: number): number;
  setPosition(position: number, unit: number): number;
  setBackendLoopRange(index: number, start: number, length: number): number;
  setLoopCount(count: number): number;
  setMute(mute: number): number;
  /** Six uint32 words, shared by every backend in one query/apply pass. */
  queryBackendFilter(index: number, words: number[]): number;
  setBackendFilter(index: number, words: number[]): number;
  queryFirstDsp(): { result: number; dsp: number };
  insertDsp(target: number, dsp: number | null, index: number, apply: number, extra: number): number;
  /** Output byte is required even when the original query returns an error. */
  queryFirstVirtual(): { result: number; value: number };
  notify(channel: number, type: number, value: number, extra: number): number;
  updateChannel(elapsed: number, option: number): number;
}

/** Original16E8210. The wrapper always returns0. Individual failures do not
 * cancel restoration; only a failed filter query skips that filter's apply pass,
 * and a failed DSP query skips insertion. Do not snapshot callback-visible fields. */
export function restoreNativeSoundChannel(state: NativeSoundRestoreState, snapshot: NativeSoundRestoreSnapshot, dispatch: NativeSoundRestoreDispatch): 0 {
  dispatch.setMode(snapshot.mode >>> 0);
  dispatch.setVolume(state.volumeBits, 0);
  dispatch.setFrequency(state.frequencyBits);
  if (state.routingMode === 0) dispatch.setPan(state.panBits, 1);
  else if (state.routingMode === 1) dispatch.setLevels([...state.levels], 1);
  else if (state.routingMode === 2) {
    if (state.matrix && state.matrix !== snapshot.matrix) dispatch.releaseMatrix(state.matrix);
    state.matrix = snapshot.matrix;
    if (state.matrix) {
      for (let row = 0; row < state.outputChannels; row++) {
        const columns = state.maximumInputChannels, matrix = state.matrix;
        if (!matrix) throw new Error("Native restoration lost saved matrix storage");
        dispatch.setMatrixRow(row, matrix, Math.imul(row, columns), columns, 1);
      }
    }
  }
  dispatch.setAttributes(state.vector214, state.vector220);
  if (state.firstBackendPresent) for (let index = 0; index < state.backendCount; index++) dispatch.restoreBackend(index);
  dispatch.setPosition(snapshot.position >>> 0, 2);
  if (state.firstBackendPresent && state.firstSoundPresent) {
    const end = snapshot.loopEnd >>> 0, start = snapshot.loopStart >>> 0;
    if (start < end) {
      const length = (end - start + 1) >>> 0;
      for (let index = 0; index < state.backendCount; index++) dispatch.setBackendLoopRange(index, start, length);
    }
  }
  dispatch.setLoopCount(snapshot.loopCount | 0);
  dispatch.setMute(snapshot.mute & 0xff);
  for (let filter = 0; filter < 4; filter++) {
    const words = [0, 0, 0x10 << filter, 0, 0, 0];
    if (!state.firstBackendPresent) continue;
    let firstError = 0;
    for (let index = 0; index < state.backendCount; index++) {
      const result = dispatch.queryBackendFilter(index, words);
      if (!firstError) firstError = result;
    }
    if (firstError || !state.firstBackendPresent) continue;
    for (let index = 0; index < state.backendCount; index++) dispatch.setBackendFilter(index, words);
  }
  if (state.dsp188 !== null && state.firstBackendPresent) {
    const query = dispatch.queryFirstDsp();
    if (!query.result) dispatch.insertDsp(query.dsp, state.dsp188, 0, 1, 0);
  }
  if (state.callbackPresent) {
    const value = state.firstBackendPresent ? dispatch.queryFirstVirtual().value & 0xff : 0;
    dispatch.notify(state.channelId, 1, value ? 1 : 0, 0);
  }
  dispatch.updateChannel(0, 0);
  return 0;
}
