import { finishNativeSoundBackendStop } from "./characterSpineSoundChannelStop.ts";
import { clearNativeSoundSend } from "./characterSpineSoundVirtualStop.ts";
import type { NativeSoundSendGroup } from "./characterSpineSoundVirtualStop";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";

interface Dsp { id: number; value: number }
export interface NativeSoundPrimaryStopState extends Dsp {
  generation: number;
  resource: { generation: number } | null;
}
/** Original1775100, including live resource reread after the optional lock. */
export function setNativeSoundPrimaryStopped(state: NativeSoundPrimaryStopState, stop: boolean, reset: boolean,
  locks?: { lock(): void; unlock(): void }): 0 {
  if (!stop) { state.generation = 0xffffffff; state.value &= ~8; return 0; }
  if (reset) {
    if (!locks) throw new Error("Native primary stop requires its lock");
    locks.lock(); state.generation = 0; locks.unlock();
  }
  if (state.resource) state.generation = (state.resource.generation + 1) >>> 0;
  return 0;
}
export interface NativeSoundRealSendGroup extends NativeSoundSendGroup { node: number | null }
export interface NativeSoundRealDynamicSendGroup extends NativeSoundRealSendGroup { next: NativeSoundRealDynamicSendGroup }
export interface NativeSoundRealStopState {
  flags: number;
  owner: { count: number } | null;
  auxiliary: Dsp | null;
  preferred: (Dsp & { activeStorage: Uint8Array; activeOffset: number }) | null;
  alternate: Dsp | null;
  primary: NativeSoundPrimaryStopState | null;
  dsp: number | null;
  output: number | null;
  value70: number;
  value6c: number;
  channel: { flags: number; sendIndex: number } | null;
  system: { sends: NativeSoundRealSendGroup[]; master: NativeSoundRealSendGroup; dynamicHead: NativeSoundRealDynamicSendGroup; channelCount: number };
}
export interface NativeSoundRealStopCallbacks {
  auxiliaryRelease(node: number): number;
  decoderStop(node: number, stop: number, option: number): number;
  alternateRelease(node: number, stop: number): number;
  primaryReset(node: number): number;
}

/** Original16E4630 with a null record output, as used by real backend stop.
 * The optional connection output is cleared for both71 and37 errors. */
export function readNativeSoundSendConnection(groups: NativeSoundSendGroup[], index: number, channelIndex: number,
  channelCount: number, output: { value: number | null } | null): number {
  index >>>= 0; channelIndex |= 0;
  if (index > 3 || !groups[index]?.entries) { if (output) output.value = null; return 71; }
  if (channelIndex < 0 || channelIndex >= (channelCount | 0)) { if (output) output.value = null; return 37; }
  if (output) {
    const entry = groups[index].entries![channelIndex];
    if (!entry) throw new Error("Native send query requires its entry storage");
    output.value = entry.connection;
  }
  return 0;
}

/** Original176A690. DSP fields share graph flag objects. Source vtable calls
 * remain explicit callbacks; graph queries, disconnects, sends and common
 * completion run through the original-derived implementations. */
export function stopNativeSoundRealBackend(state: NativeSoundRealStopState, graph: CharacterSpineSoundGraphCommands,
  callbacks: NativeSoundRealStopCallbacks): number {
  let clearOutput = true;
  if (state.auxiliary) {
    state.auxiliary.value &= ~2;
    graph.enqueue(state.auxiliary.id, false, true);
    callbacks.auxiliaryRelease(state.auxiliary.id);
    if (state.output === (state.auxiliary?.id ?? null)) clearOutput = false;
  }
  if (state.preferred) {
    callbacks.decoderStop(state.preferred.id, 1, 0);
    const current = state.preferred;
    current.value &= ~2;
    graph.enqueue(current.id, false, true);
    const live = state.preferred;
    if (state.output === live.id) clearOutput = false;
    const offset = (live.activeOffset | 0) + 0x20;
    if (offset < 0 || offset >= live.activeStorage.length) throw new Error("Native decoder active-byte storage is required");
    live.activeStorage[offset] = 0; state.preferred = null;
    state.value70 = 0x42c80000; state.value6c = 0x49742400;
  }
  if (state.alternate) {
    callbacks.decoderStop(state.alternate.id, 1, 0);
    state.alternate.value &= ~2;
    if (state.output === state.alternate.id) clearOutput = false;
    callbacks.alternateRelease(state.alternate.id, 1);
    state.alternate = null;
  }
  if (state.primary) {
    callbacks.primaryReset(state.primary.id);
    setNativeSoundPrimaryStopped(state.primary, true, false);
    state.primary.value &= ~2;
    graph.enqueue(state.primary.id, false, true);
    if (state.output === (state.primary?.id ?? null)) clearOutput = false;
  }
  if (state.dsp !== null) {
    const count = { value: 0 };
    const result = graph.readConnectionCount(state.dsp, "outputs", count, true);
    if (result) return result;
    for (let index = 0; index < count.value; index++) {
      const target = { value: null as number | null };
      if (graph.readConnection(state.dsp!, "outputs", index, target, null, true) === 0) {
        if (target.value === null) throw new Error("Native real stop requires a queried target");
        const result = graph.enqueueConnection(target.value, state.dsp, null);
        if (result) return result;
      }
    }
  }
  if (state.channel && !(state.channel.flags & 0x800) && state.output !== null) {
    for (let index = 0; index < 4; index++) {
      const group = state.system.sends[index];
      if (group.node !== null && clearOutput) {
        const edge = { value: null as number | null };
        readNativeSoundSendConnection(state.system.sends, index, state.channel.sendIndex, state.system.channelCount, edge);
        graph.enqueueConnection(state.system.sends[index].node!, state.output, edge.value);
      }
      clearNativeSoundSend(state.system.sends[index], state.channel.sendIndex);
    }
    if (state.system.master.node !== null) {
      if (clearOutput) graph.enqueueConnection(state.system.master.node, state.output, null);
      clearNativeSoundSend(state.system.master, state.channel.sendIndex);
    }
    let group = state.system.dynamicHead.next;
    while (group !== state.system.dynamicHead) {
      if (group.node !== null) {
        if (clearOutput) graph.enqueueConnection(group.node, state.output, null);
        clearNativeSoundSend(group, state.channel.sendIndex);
      }
      group = group.next;
    }
    state.output = null;
  }
  return finishNativeSoundBackendStop(state);
}
