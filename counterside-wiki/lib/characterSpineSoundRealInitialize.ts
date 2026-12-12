import { prepareNativeSoundBackend } from "./characterSpineSoundChannelAttach.ts";
import { setNativeSoundPrimaryStopped } from "./characterSpineSoundRealStop.ts";
import type { NativeSoundAttachBackend, NativeSoundAttachSound } from "./characterSpineSoundChannelAttach";
import type { NativeSoundWordView } from "./characterSpineSoundChannelAttributes";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";

export interface NativeSoundInitializeNode {
  id: number;
  fields: NativeSoundWordView;
  backendId: number | null;
  sound: NativeSoundAttachSound | null;
}
export interface NativeSoundRealInitializeState extends NativeSoundAttachBackend {
  value78: number;
  managerId: number;
  auxiliary: number | null;
  primary: number | null;
  filter4a0: number | null;
  filter4a8: number | null;
  preferred: number | null;
  output: number | null;
  directConnection: number | null;
  minimumBits: number;
  maximumBits: number;
}
export interface NativeSoundRealInitializeDispatch {
  node(id: number): NativeSoundInitializeNode;
  groupDsp(): number;
  disconnect(id: number): number;
  connect(target: number, source: number | null, output: { value: number | null } | null): number;
  querySource(managerId: number, type: number, output: { value: number | null }): number;
  configureSource(id: number): number;
  bindOutput(id: number | null): number;
  setRange(start: number, end: number): number;
  resetSource(id: number, stop: number, reset: number): number;
}
const read = (view: NativeSoundWordView, offset: number): number => {
  const value = view.words[view.offset + offset / 4];
  if (value === undefined) throw new Error("Missing original real-initialization fields");
  return value >>> 0;
};
const write = (view: NativeSoundWordView, offset: number, value: number): void => {
  read(view, offset); view.words[view.offset + offset / 4] = value >>> 0;
};
const required = (id: number | null): number => {
  if (id === null) throw new Error("Original real initialization requires its referenced DSP");
  return id;
};

/** Original177C4A0 tail-calls174FDC0 after clearing backend78. */
export function prepareNativeSoundRealBackend(state: NativeSoundRealInitializeState): 0 {
  state.value78 = 0; return prepareNativeSoundBackend(state);
}

/** Original1766E80..176736C. The initial .pdata entry is only a fragment.
 * sourceScratch represents original caller home-space entry+10; the source
 * allocator must populate it before successful use. Its identity stays live. */
export function initializeNativeSoundRealBackend(state: NativeSoundRealInitializeState, sourceScratch: { value: number | null },
  dispatch: NativeSoundRealInitializeDispatch): number {
  prepareNativeSoundRealBackend(state);
  const allocatedSource = !!(state.mode & 0x200);
  const savedPrimary = !allocatedSource ? state.primary : null;
  if (!allocatedSource && savedPrimary === null) return 33;
  if (!allocatedSource) state.preferred = null;
  let result = dispatch.disconnect(required(state.auxiliary)); if (result) return result;
  if (state.filter4a0 !== null) { result = dispatch.disconnect(state.filter4a0); if (result) return result; }
  if (state.filter4a8 !== null) { result = dispatch.disconnect(state.filter4a8); if (result) return result; }
  if (!allocatedSource || state.primary !== null) { result = dispatch.disconnect(required(state.primary)); if (result) return result; }
  const clearFlag2 = (id: number | null) => {
    const node = dispatch.node(required(id)); write(node.fields, 0x1a8, read(node.fields, 0x1a8) & ~2);
  };
  const connectPath = (source: () => number | null): number => {
    const group = dispatch.groupDsp(), auxiliary = state.auxiliary, hasFilter = state.filter4a0 !== null;
    const output = { get value() { return state.directConnection; }, set value(value) { state.directConnection = value; } };
    let code = dispatch.connect(group, auxiliary, output); if (code) return code;
    if (hasFilter) {
      code = dispatch.connect(required(state.auxiliary), state.filter4a0, null); if (code) return code;
      const target = required(state.filter4a0), next = state.filter4a8;
      if (next !== null) {
        code = dispatch.connect(target, next, null); if (code) return code;
        return dispatch.connect(required(state.filter4a8), source(), null);
      }
      return dispatch.connect(target, source(), null);
    }
    return dispatch.connect(required(state.auxiliary), source(), null);
  };
  if (!allocatedSource) {
    result = connectPath(() => state.primary); if (result) return result;
    if (!(state.flags & 0x800)) {
      state.output = state.primary; result = dispatch.bindOutput(state.primary); if (result) return result;
    }
    const sound = state.sound;
    if (!sound) throw new Error("Original PCM initialization requires its sound");
    result = dispatch.setRange(read(sound.fields, 0x44), read(sound.fields, 0x48)); if (result) return result;
    state.minimumBits = (state.maximumBits ^ 0x80000000) >>> 0;
    // RSI retains the original primary pointer across all preceding callbacks.
    const primary = dispatch.node(required(savedPrimary));
    for (const offset of [0x1d8, 0x1dc, 0x1c8, 0x1cc, 0x1f8, 0x1fc, 0x200, 0x204, 0x208, 0x20c]) write(primary.fields, offset, 0);
    primary.backendId = state.id; primary.sound = state.sound; write(primary.fields, 0x1e0, 0);
    clearFlag2(state.auxiliary);
    if (state.filter4a0 !== null) clearFlag2(state.filter4a0);
    if (state.filter4a8 !== null) clearFlag2(state.filter4a8);
    const livePrimary = dispatch.node(required(state.primary));
    setNativeSoundPrimaryStopped({ id: livePrimary.id,
      get value() { return read(livePrimary.fields, 0x1a8); }, set value(value) { write(livePrimary.fields, 0x1a8, value); },
      get generation() { return read(livePrimary.fields, 0x210); }, set generation(value) { write(livePrimary.fields, 0x210, value); },
      resource: null, // stop=false never reads its resource pointer.
    }, false, false);
    clearFlag2(state.primary); return 0;
  }
  const sound = state.sound;
  if (!sound) throw new Error("Original source allocation requires its sound");
  result = dispatch.querySource(state.managerId, read(sound.fields, 0x28), sourceScratch); if (result) return result;
  result = dispatch.configureSource(required(sourceScratch.value)); if (result) return result;
  clearFlag2(state.auxiliary);
  dispatch.resetSource(required(sourceScratch.value), 0, 0); // Native vE0 return is ignored.
  clearFlag2(sourceScratch.value);
  result = connectPath(() => sourceScratch.value); if (result) return result;
  if (!(state.flags & 0x800)) {
    state.output = sourceScratch.value; result = dispatch.bindOutput(sourceScratch.value); if (result) return result;
  }
  return 0;
}

/** Actual graph queue/pool binding. Failed connects preserve backend4C0. */
export function bindNativeSoundRealInitializeGraph(graph: CharacterSpineSoundGraphCommands): Pick<NativeSoundRealInitializeDispatch, "disconnect" | "connect"> {
  return {
    disconnect: id => graph.enqueueConnection(id, null, null),
    connect(target, source, output) {
      const result = graph.enqueueConnect(target, source, false);
      if (!result.result && output) output.value = result.edge;
      return result.result;
    },
  };
}
