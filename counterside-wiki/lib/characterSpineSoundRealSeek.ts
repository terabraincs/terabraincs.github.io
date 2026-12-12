import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";

export interface NativeSoundRealAdpcmSeekState {
  value18: number;
  mode: number;
  loopStart: number;
  loopLength: number;
  soundFrames: number | null;
  dsp: number;
}

/** Original17687A0's sample-unit2 ADPCM branch, observed with vtable18A7B80,
 * dispatch1701EE0 and callback1759970. It dispatches synchronously into the
 * shared graph position model; it does not replace the backend's cached time.
 * Other decoder branches and units must use their original dispatch paths. */
export function seekNativeSoundRealAdpcmSamples(backend: NativeSoundRealAdpcmSeekState, position: number,
  graph: Pick<CharacterSpineSoundGraphCommands, "setPosition">): number {
  if (backend.value18 > 0) return 0;
  position >>>= 0;
  const maximum = backend.soundFrames === null ? 0xffffffff :
    backend.mode & 1 ? (backend.soundFrames - 1) >>> 0 : (backend.loopStart + backend.loopLength - 1) >>> 0;
  if (position > maximum) return 38;
  return graph.setPosition(backend.dsp, position, false);
}
