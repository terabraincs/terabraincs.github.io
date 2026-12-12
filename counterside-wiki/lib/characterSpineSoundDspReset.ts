import type { NativePriorityGraphNode } from "./characterSpineSoundPriorityGraph";

export interface NativeSoundDspReset {
  id: number;
  resetRva: number;
  callbackRva: number | null;
  owner?: number | null;
  unity?: { userDataPresent: boolean; resetRva: number | null };
  primary?: { value1D0: number };
}

/** Original16E3AC0 and the observed callbacks523A0/BB8B90. BB8B90 resolves
 * node+138 through16CDED0 and dispatches Unity descriptor+D8 when present. */
export function resetNativeSoundDsp(node: NativePriorityGraphNode, config: NativeSoundDspReset): number {
  if (config.resetRva !== 0x16e3ac0 || config.id !== node.id) throw new Error("Unsupported native DSP reset");
  node.generation = 0; node.ordinal = -1; node.gain = 0; node.localGain = 1; node.next = null;
  if (config.callbackRva === null) return 80;
  config.owner = node.id;
  if (config.callbackRva === 0x17750e0) {
    if (!config.primary) throw new Error("Native primary reset storage is required");
    config.primary.value1D0 = 0xffffffff;
    return 0;
  }
  if (config.callbackRva === 0x523a0) return 0;
  if (config.callbackRva !== 0xbb8b90 || !config.unity) throw new Error("Native DSP reset callback is not implemented");
  if (!config.unity.userDataPresent) return 36;
  if (config.unity.resetRva !== null) throw new Error("Unity descriptor reset callback is not implemented");
  return 0;
}
