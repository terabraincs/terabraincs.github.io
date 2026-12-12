import { finishNativeSoundBackendStop } from "./characterSpineSoundChannelStop.ts";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";

export interface NativeSoundSendGroup {
  entries: { connection: number | null }[] | null;
}
export interface NativeSoundDynamicSendGroup extends NativeSoundSendGroup {
  next: NativeSoundDynamicSendGroup;
}
export interface NativeSoundVirtualStopState {
  flags: number;
  owner: { count: number } | null;
  sound: { resource: { stopped: number } | null } | null;
  dsp: { id: number; value: number } | null;
  channel: { sendIndex: number } | null;
  system: {
    sends: NativeSoundSendGroup[];
    master: NativeSoundSendGroup;
    dynamicHead: NativeSoundDynamicSendGroup;
  };
}

/** Original16E4CF0. Signed channel68 indexes a40-byte entry; only its18
 * pointer is cleared. Missing storage returns37, irrespective of index. */
export function clearNativeSoundSend(group: NativeSoundSendGroup, channelIndex: number): number {
  if (!group.entries) return 37;
  const entry = group.entries[channelIndex | 0];
  if (!entry) throw new Error("Native send entry storage is required");
  entry.connection = null;
  return 0;
}

/** Original17665C0 with the existing16E1D80 command queue and1750E50
 * completion. DSP value must alias the graph's flags entry. The sound virtual
 * callback may replace live backend fields; read them again after it returns. */
export function stopNativeSoundVirtualBackend(
  state: NativeSoundVirtualStopState,
  graph: CharacterSpineSoundGraphCommands,
  querySound: (sound: NonNullable<NativeSoundVirtualStopState["sound"]>) => number,
): 0 {
  const sound = state.sound;
  if (sound && (querySound(sound) & 0xff)) {
    if (!state.sound) throw new Error("Native sound query lost its live sound");
    const resource = state.sound.resource;
    if (resource) resource.stopped = 1;
  }
  if (state.dsp) {
    state.dsp.value &= ~2;
    graph.enqueue(state.dsp.id, false, true);
  }
  if (state.channel) {
    for (let index = 0; index < 4; index++) clearNativeSoundSend(state.system.sends[index], state.channel.sendIndex);
    clearNativeSoundSend(state.system.master, state.channel.sendIndex);
    let group = state.system.dynamicHead.next;
    while (group !== state.system.dynamicHead) {
      clearNativeSoundSend(group, state.channel.sendIndex);
      group = group.next;
    }
  }
  return finishNativeSoundBackendStop(state);
}
