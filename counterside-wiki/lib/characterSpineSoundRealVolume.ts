import { setNativeSoundDirectVolume } from "./characterSpineSoundDirectVolume.ts";
import { setNativeSoundGroupVolume } from "./characterSpineSoundGroupVolume.ts";
import type { NativeSoundDirectVolumeState } from "./characterSpineSoundDirectVolume";
import type { NativeSoundGroupVolumeState } from "./characterSpineSoundGroupVolume";

export interface NativeSoundRealVolumeState {
  value18: number;
  flags: number;
  direct: (Omit<NativeSoundDirectVolumeState, "connection"> & { connectionId: number }) | null;
  /** First two entries are system99E8 andA138. Remaining entries preserve the
   * original systemA318 list order, including entries whose role is not1. */
  groups: { role: number | null; state: Omit<NativeSoundGroupVolumeState, "connections"> | null }[];
  connections: NativeSoundGroupVolumeState["connections"];
}

/** Original176A050. All component calls share one connection store: direct
 * gain can change a matrix that a later send overwrites again in this call. */
export function setNativeSoundRealVolume(state: NativeSoundRealVolumeState, volume: number): number {
  if (state.value18 > 0) return 0;
  const direct = state.direct;
  if (!direct) throw new Error("Missing native real-volume source metadata");
  const connection = state.connections.find(entry => entry.id === direct.connectionId);
  if (!connection) throw new Error("Missing native real-volume direct connection");
  const directResult = setNativeSoundDirectVolume({ ...direct, connection: connection.settings }, volume);
  if (directResult) return directResult;
  if (state.flags & 0x800) return 0;
  if (state.groups.length < 2) throw new Error("Native real volume requires the two system groups");
  for (let index = 0; index < state.groups.length; index++) {
    const group = state.groups[index];
    if (index >= 2 && group.role !== 1) continue;
    if (!group.state) throw new Error("Missing native real-volume group metadata");
    const result = setNativeSoundGroupVolume({ ...group.state, connections: state.connections }, volume);
    if (result) return result;
  }
  return 0;
}

/** Original1768130. These channel maps are views of one physical channel.
 * Occlusion writes both values before direct volume, then visits only role1
 * entries in systemA318. The two fixed system groups and flags800 are unused. */
export function setNativeSoundRealOcclusion(state: NativeSoundRealVolumeState, firstBits: number, secondBits: number, volumeBits: number): number {
  if (state.value18 > 0) return 0;
  const direct = state.direct;
  if (!direct) throw new Error("Missing native real-occlusion channel metadata");
  for (const group of state.groups) if (group.state) group.state.channelValues["258"] = secondBits >>> 0;
  direct.channelValues["254"] = firstBits >>> 0;
  const connection = state.connections.find(entry => entry.id === direct.connectionId);
  if (!connection) throw new Error("Missing native real-occlusion direct connection");
  const result = setNativeSoundDirectVolume({ ...direct, connection: connection.settings }, volumeBits);
  if (result) return result;
  for (let index = 2; index < state.groups.length; index++) {
    const group = state.groups[index];
    if (group.role !== 1) continue;
    if (!group.state) throw new Error("Missing native real-occlusion group metadata");
    const groupResult = setNativeSoundGroupVolume({ ...group.state, connections: state.connections }, volumeBits);
    if (groupResult) return groupResult;
  }
  return 0;
}
