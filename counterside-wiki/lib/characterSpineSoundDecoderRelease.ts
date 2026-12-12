import type { createNativeSoundDspLifecycle } from "./characterSpineSoundDspLifecycle";

export interface NativeSoundDecoderReleaseState {
  id: number;
  /** Decoder200, loaded after synchronous DSP registration release returns. */
  buffer: number | null;
}

export interface NativeSoundAlternateDecoderReleaseState extends NativeSoundDecoderReleaseState {
  /** Alternate decoder600. Its B0 is a direct callback, not a vtable slot. */
  child: number | null;
}

export type NativeSoundDecoderFreeSite = "decoder-buffer" | "decoder" | "alternate";

export interface NativeSoundDecoderReleaseDispatch {
  releaseDsp(id: number, enqueue: false): number;
  /** Invoke the current child B0 callback with child38 as its context. */
  releaseChild(id: number): number;
  /** Resolve the current allocator separately for every call. Native source
   * locations are decoder-buffer:4A, decoder:51 and alternate:8F. */
  freeStorage(id: number, site: NativeSoundDecoderFreeSite): void;
}

/** Original1701D70..1701DEC. DSP release errors are deliberately ignored.
 * A buffer changed by release is read afterwards. A buffer changed by its own
 * free callback is still overwritten with null before optional node release. */
export function releaseNativeSoundDecoder(state: NativeSoundDecoderReleaseState, free: boolean | number,
  dispatch: NativeSoundDecoderReleaseDispatch): 0 {
  const id = state.id;
  dispatch.releaseDsp(id, false);
  const buffer = state.buffer;
  if (buffer !== null) {
    dispatch.freeStorage(buffer, "decoder-buffer");
    state.buffer = null;
  }
  if (Number(free) & 0xff) dispatch.freeStorage(id, "decoder");
  return 0;
}

/** Original17598F0..175996A. A failed child callback prevents all base cleanup.
 * Successful cleanup uses the same decoder release and retains decoder storage
 * until the alternate destructor's own optional free. Child600 is not cleared. */
export function releaseNativeSoundAlternateDecoder(state: NativeSoundAlternateDecoderReleaseState, free: boolean | number,
  dispatch: NativeSoundDecoderReleaseDispatch): number {
  const id = state.id, child = state.child;
  if (child !== null) {
    const result = dispatch.releaseChild(child);
    if (result) return result;
  }
  const result = releaseNativeSoundDecoder(state, false, dispatch);
  if (Number(free) & 0xff) dispatch.freeStorage(id, "alternate");
  return result;
}

/** Reuse the caller's existing graph, registration list, command queue and
 * storage owner; decoder destruction must not create a separate lifecycle. */
export function bindNativeSoundDecoderRelease(lifecycle: Pick<ReturnType<typeof createNativeSoundDspLifecycle>, "release">,
  storage: Pick<NativeSoundDecoderReleaseDispatch, "releaseChild" | "freeStorage">) {
  const dispatch: NativeSoundDecoderReleaseDispatch = {
    releaseDsp: (id, enqueue) => lifecycle.release(id, enqueue),
    releaseChild: id => storage.releaseChild(id),
    freeStorage: (id, site) => storage.freeStorage(id, site),
  };
  return {
    releaseDecoder: (state: NativeSoundDecoderReleaseState, free: boolean | number) => releaseNativeSoundDecoder(state, free, dispatch),
    releaseAlternate: (state: NativeSoundAlternateDecoderReleaseState, free: boolean | number) => releaseNativeSoundAlternateDecoder(state, free, dispatch),
  };
}
