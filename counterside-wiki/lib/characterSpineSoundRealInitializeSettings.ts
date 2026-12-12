import { setNativeSoundVirtualLoopRange } from "./characterSpineSoundVirtualSettings.ts";
import { setNativeSoundDecoderStopped } from "./characterSpineSoundStopBindings.ts";
import type { NativeSoundRealInitializeState, NativeSoundRealInitializeDispatch } from "./characterSpineSoundRealInitialize";
import type { NativeSoundConfigureNode } from "./characterSpineSoundSourceConfigure";
import type { NativeSoundWordView } from "./characterSpineSoundChannelAttributes";
const read = (view: NativeSoundWordView, offset: number): number => {
  const value = view.words[view.offset + offset / 4];
  if (value === undefined) throw new Error("Missing original initialization setting field"); return value >>> 0;
};
const write = (view: NativeSoundWordView, offset: number, value: number) => {
  read(view, offset); view.words[view.offset + offset / 4] = value >>> 0;
};

/** Original real vD8=1768450 and observed ADPCM vE0=1701DF0. The reset
 * binding is the (stop0,reset0) initialization call; other lifecycle calls use
 * bindNativeSoundRealStopCallbacks with their actual resource/lock state. */
export function bindNativeSoundRealInitializeSettings(state: NativeSoundRealInitializeState, node: (id: number) => NativeSoundConfigureNode):
  Pick<NativeSoundRealInitializeDispatch, "setRange" | "resetSource"> {
  return {
    setRange(start, length) {
      const result = setNativeSoundVirtualLoopRange({
        get clipFrames() { return state.sound === null ? null : read(state.sound.fields, 0x3c); },
        get loopStart() { return state.value60; }, set loopStart(value) { state.value60 = value; },
        get loopLength() { return state.value64; }, set loopLength(value) { state.value64 = value; },
      }, start, length);
      if (result) return result;
      if (state.preferred !== null) {
        write(node(state.preferred).group, 0x1c, state.value60);
        write(node(state.preferred).group, 0x20, state.value64);
      }
      return 0;
    },
    resetSource(id, stop, reset) {
      if ((stop & 255) || (reset & 255)) throw new Error("Initialization reset requires stop0/reset0");
      const source = node(id);
      return setNativeSoundDecoderStopped({
        get value() { return read(source.fields, 0x1a8); }, set value(value) { write(source.fields, 0x1a8, value); },
        // Generation24 is distinct from the position/reset field30 set by176A150.
        group: { get generation() { return read(source.group, 0x24); }, set generation(value) { write(source.group, 0x24, value); } },
        resource: null, // The original stop0 branch never reads the resource.
      }, false, false);
    },
  };
}
