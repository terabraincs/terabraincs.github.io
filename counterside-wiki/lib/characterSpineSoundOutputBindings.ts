import { readNativeSoundSendConnection } from "./characterSpineSoundRealStop.ts";
import type { NativeSoundAttachSendEntry } from "./characterSpineSoundChannelAttach";
import type { NativeSoundRealInitializeDispatch } from "./characterSpineSoundRealInitialize";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";

export interface NativeSoundOutputGroup { node: number | null; entries: NativeSoundAttachSendEntry[] | null }
export interface NativeSoundOutputTable { groups: NativeSoundOutputGroup[]; channelCount: number }
export interface NativeSoundOutputDynamic extends NativeSoundOutputTable { next: NativeSoundOutputDynamic }
export interface NativeSoundOutputSystem {
  sends: NativeSoundOutputTable;
  master: NativeSoundOutputTable;
  dynamicHead: NativeSoundOutputDynamic;
}
export interface NativeSoundOutputState { system: NativeSoundOutputSystem; channel: { sendIndex: number } }
export interface NativeSoundOutputDispatch {
  query(table: NativeSoundOutputTable, index: number, channelIndex: number, output: { value: number | null }): number;
  connect(target: number | null, source: number, output: { value: number | null }): number;
  write(table: NativeSoundOutputTable, index: number, channelIndex: number, connection: number | null): number;
  gain(table: NativeSoundOutputTable, index: number, channelIndex: number, gainBits: number): number;
}
const group = (table: NativeSoundOutputTable, index: number): NativeSoundOutputGroup => {
  const value = table.groups[index]; if (!value) throw new Error("Missing original output group"); return value;
};

/** Original16E4DA0 with its record input null, as used by1766940. A null
 * connection does not clear an existing entry. Record words remain untouched. */
export function writeNativeSoundOutputConnection(table: NativeSoundOutputTable, index: number, channelIndex: number, connection: number | null): number {
  index >>>= 0; channelIndex |= 0;
  if (index > 3 || !table.groups[index]?.entries) return 71;
  if (channelIndex < 0 || channelIndex >= (table.channelCount | 0)) return 37;
  if (connection !== null) {
    const entry = table.groups[index].entries![channelIndex];
    if (!entry) throw new Error("Missing original output connection entry");
    entry.connection = connection;
  }
  return 0;
}

/** Original16E4EE0. Unlike16E4DA0, valid indices do not guard null entries. */
export function setNativeSoundOutputGain(table: NativeSoundOutputTable, index: number, channelIndex: number, gainBits: number): number {
  index >>>= 0; channelIndex |= 0;
  if (index > 3) return 71;
  if (channelIndex < 0 || channelIndex >= (table.channelCount | 0)) return 37;
  const entry = table.groups[index]?.entries?.[channelIndex];
  if (!entry) throw new Error("Original output gain requires its entry storage");
  entry.value20 = gainBits >>> 0; return 0;
}

/** Original1766940..1766BA4. scratch is the caller's entry+10 home-space.
 * Query/write/gain results are ignored. Graph failures retain earlier writes. */
export function bindNativeSoundOutput(state: NativeSoundOutputState, source: number | null, scratch: { value: number | null },
  dispatch: NativeSoundOutputDispatch): number {
  if (source === null) return 37;
  for (let index = 0; index < 4; index++) {
    if (group(state.system.sends, index).node === null) continue;
    dispatch.query(state.system.sends, index, state.channel.sendIndex, scratch);
    if (scratch.value !== null) continue;
    const result = dispatch.connect(group(state.system.sends, index).node, source, scratch); if (result) return result;
    dispatch.write(state.system.sends, index, state.channel.sendIndex, scratch.value);
    dispatch.gain(state.system.sends, index, state.channel.sendIndex, 0x3f800000);
  }
  if (group(state.system.master, 0).node !== null) {
    dispatch.query(state.system.master, 0, state.channel.sendIndex, scratch);
    if (scratch.value === null) {
      const result = dispatch.connect(group(state.system.master, 0).node, source, scratch); if (result) return result;
      dispatch.write(state.system.master, 0, state.channel.sendIndex, scratch.value);
      dispatch.gain(state.system.master, 0, state.channel.sendIndex, 0x3f800000);
    }
  }
  let dynamic = state.system.dynamicHead.next;
  while (dynamic !== state.system.dynamicHead) {
    if (group(dynamic, 0).node !== null) {
      const result = dispatch.connect(group(dynamic, 0).node, source, scratch); if (result) return result;
      dispatch.write(dynamic, 0, state.channel.sendIndex, scratch.value);
      dispatch.gain(dynamic, 0, state.channel.sendIndex, 0x3f800000);
    }
    dynamic = dynamic.next;
  }
  return 0;
}

export function bindNativeSoundOutputGraph(graph: CharacterSpineSoundGraphCommands): NativeSoundOutputDispatch {
  return {
    query: (table, index, channel, output) => readNativeSoundSendConnection(table.groups, index, channel, table.channelCount, output),
    connect(target, source, output) {
      if (target === null) throw new Error("Original non-null source connection dereferences its target");
      const result = graph.enqueueConnect(target, source, false);
      if (!result.result) output.value = result.edge;
      return result.result;
    },
    write: writeNativeSoundOutputConnection,
    gain: setNativeSoundOutputGain,
  };
}

export function bindNativeSoundBackendOutput(state: NativeSoundOutputState, scratch: { value: number | null }, dispatch: NativeSoundOutputDispatch):
  Pick<NativeSoundRealInitializeDispatch, "bindOutput"> {
  return { bindOutput: id => bindNativeSoundOutput(state, id, scratch, dispatch) };
}
