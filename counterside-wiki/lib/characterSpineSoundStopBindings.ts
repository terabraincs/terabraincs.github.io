import { resetNativeSoundDsp } from "./characterSpineSoundDspReset.ts";
import type { NativeSoundDspReset } from "./characterSpineSoundDspReset";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";
import type { NativeSoundRealStopCallbacks } from "./characterSpineSoundRealStop";
import { bindNativeSoundDecoderRelease } from "./characterSpineSoundDecoderRelease.ts";
import type { NativeSoundAlternateDecoderReleaseState, NativeSoundDecoderReleaseDispatch } from "./characterSpineSoundDecoderRelease";
import type { createNativeSoundDspLifecycle } from "./characterSpineSoundDspLifecycle";

export interface NativeSoundDecoderStopState {
  value: number;
  group: { generation: number };
  resource: { generation: number } | null;
}
/** Original1701DF0. Unlike1775100, reset=true returns after clearing the
 * shared decoder group; it does not then copy resource generation+1. */
export function setNativeSoundDecoderStopped(state: NativeSoundDecoderStopState, stop: boolean, reset: boolean,
  locks?: { lock(): void; unlock(): void }): 0 {
  if (!stop) { state.group.generation = 0xffffffff; state.value &= ~8; return 0; }
  if (reset) {
    if (!locks) throw new Error("Native decoder stop requires its lock");
    locks.lock(); state.group.generation = 0; locks.unlock(); return 0;
  }
  if (state.resource) state.group.generation = (state.resource.generation + 1) >>> 0;
  return 0;
}
export interface NativeSoundStopBinding {
  id: number;
  tableRva: number;
  auxiliaryBufferPresent: boolean;
  decoder?: NativeSoundDecoderStopState;
  reset?: NativeSoundDspReset;
}
export interface NativeSoundStopDecoderLifecycle {
  lifecycle: Pick<ReturnType<typeof createNativeSoundDspLifecycle>, "graph" | "release">;
  /** Return the owner's live decoder200/child600 storage, not a copied state. */
  state(id: number): NativeSoundAlternateDecoderReleaseState;
  storage: Pick<NativeSoundDecoderReleaseDispatch, "releaseChild" | "freeStorage">;
}
/** Live capture: auxiliary18A4A30, compressed decoder18A7B80 and primary
 *18A8000. These bindings replace callback test ports for the observed path.
 * Alternate release requires the actual source owner's existing lifecycle. */
export function bindNativeSoundRealStopCallbacks(graph: CharacterSpineSoundGraphCommands,
  bindings: NativeSoundStopBinding[], locks?: { lock(): void; unlock(): void },
  decoderLifecycle?: NativeSoundStopDecoderLifecycle): NativeSoundRealStopCallbacks {
  if (decoderLifecycle && decoderLifecycle.lifecycle.graph !== graph) throw new Error("Native decoder stop requires the same DSP graph");
  const decoderRelease = decoderLifecycle ? bindNativeSoundDecoderRelease(decoderLifecycle.lifecycle, decoderLifecycle.storage) : null;
  const binding = (id: number) => {
    const node = bindings.find(node => node.id === id);
    if (!node) throw new Error("Native source stop binding is required");
    return node;
  };
  return {
    auxiliaryRelease(id) {
      const node = binding(id);
      if (![0x18a4a30, 0x18a59e8, 0x18a7b80].includes(node.tableRva)) throw new Error("Unverified native auxiliary release dispatch");
      if (node.auxiliaryBufferPresent) throw new Error("Native auxiliary buffer pool release is not implemented");
      return 0; // Original1700FF0 skips all work when node1D0 is null.
    },
    decoderStop(id, stop, reset) {
      const node = binding(id);
      if (![0x18a59e8, 0x18a7b80].includes(node.tableRva) || !node.decoder) throw new Error("Unverified native decoder stop dispatch");
      return setNativeSoundDecoderStopped(node.decoder, !!(stop & 0xff), !!(reset & 0xff), locks);
    },
    primaryReset(id) {
      const node = binding(id), dsp = graph.state.graph.nodes.find(node => node.id === id);
      if (node.tableRva !== 0x18a8000 || !node.reset || !dsp) throw new Error("Unverified native primary reset dispatch");
      return resetNativeSoundDsp(dsp, node.reset);
    },
    alternateRelease(id, free) {
      const node = binding(id);
      // Original176A7C4 dispatches backend498 through vtable40 with free=1.
      // Verified DLL slots:18A59E8->1701D70,18A7B80->17598F0.
      if (![0x18a59e8, 0x18a7b80].includes(node.tableRva)) throw new Error("Unverified native alternate release dispatch");
      if (!decoderLifecycle || !decoderRelease) throw new Error("Native alternate decoder release requires its source lifecycle");
      const state = decoderLifecycle.state(id);
      if (state.id !== id) throw new Error("Native decoder release state owner mismatch");
      return node.tableRva === 0x18a59e8 ? decoderRelease.releaseDecoder(state, free) : decoderRelease.releaseAlternate(state, free);
    },
  };
}
