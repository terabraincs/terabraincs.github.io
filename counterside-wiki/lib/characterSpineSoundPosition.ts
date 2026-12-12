import type { NativeSoundDspReset } from "./characterSpineSoundDspReset";

export interface NativeSoundPositionNode {
  id: number;
  dispatchRva: number;
  callbackRva: number | null;
  unity?: { userDataPresent: boolean; positionRva: number | null };
  groupId?: number;
  source?: { value1E0: number; value1E4: number; value1F8: string; value21C: number; value220: number; value22C: number };
}
export interface NativeSoundPositionState {
  nodes: NativeSoundPositionNode[];
  groups: { id: number; value30: number; value34: number }[];
}

/** Original callbacks at DSP+100. The owner at+38 is shared with base reset. */
export function invokeNativeSoundPosition(state: NativeSoundPositionState, id: number, position: number, owner: NativeSoundDspReset): number {
  const node = state.nodes.find(entry => entry.id === id);
  if (!node || owner.id !== id) throw new Error("Missing native DSP position metadata");
  if (node.callbackRva === null) return 0;
  owner.owner = id;
  if (node.callbackRva === 0x523a0) return 0;
  if (node.callbackRva === 0xbb8d50) {
    if (!node.unity) throw new Error("Missing Unity DSP position metadata");
    if (!node.unity.userDataPresent) return 36;
    if (node.unity.positionRva !== null) throw new Error("Unity descriptor position callback is not implemented");
    return 0;
  }
  if (node.callbackRva === 0x1759970) {
    const group = state.groups.find(entry => entry.id === node.groupId);
    if (!group) throw new Error("Missing native ADPCM position group");
    group.value30 = position >>> 0; group.value34 = (group.value34 + 1) >>> 0;
    return 0;
  }
  throw new Error("Native DSP position callback is not implemented");
}

/** Original1701EE0 updates these source fields only after16E3BE0 succeeds. */
export function updateNativeSoundPositionSource(node: NativeSoundPositionNode, position: number): void {
  if (node.dispatchRva === 0x16e3be0) return;
  if (node.dispatchRva !== 0x1701ee0 || !node.source) throw new Error("Native DSP position dispatch is not implemented");
  node.source.value220 = 0xffffffff; node.source.value21C = 0; node.source.value1F8 = "0000000000000000";
  node.source.value1E0 = 0; node.source.value22C = 2; node.source.value1E4 = position >>> 0;
}
