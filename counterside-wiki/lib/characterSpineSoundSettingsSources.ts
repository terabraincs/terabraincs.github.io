import { pauseNativeSoundRealBackend } from "./characterSpineSoundChannelLifecycle.ts";
import { setNativeSoundVirtualPaused } from "./characterSpineSoundVirtualSettings.ts";
import { setNativeSoundBackendFrequency } from "./characterSpineSoundFrequency.ts";
import type { NativeSoundFrequencyDecoder } from "./characterSpineSoundFrequency";
import type { NativeSoundChannelSettingsState, NativeSoundChannelSettingsDispatch, NativeSoundSettingsBackend } from "./characterSpineSoundChannelSettings";

export interface NativeSoundSettingsSourceBackend extends NativeSoundSettingsBackend {
  kind: "real" | "virtual";
  flags: number;
  soundPresent: boolean;
  auxiliaryId: number | null;
  primaryId: number | null;
  alternateId: number | null;
  postA0Id: number | null;
  postA8Id: number | null;
  preferredId: number | null;
  dspId: number | null;
}
export interface NativeSoundSettingsSourceNode {
  id: number;
  value: number;
  frequency: NativeSoundFrequencyDecoder | null;
}
export interface NativeSoundSettingsSourceState {
  backends: NativeSoundSettingsSourceBackend[];
  nodes: NativeSoundSettingsSourceNode[];
  value210Bits: number;
  value288Bits: number;
  group9CBits: number;
}

/** Resolve the current channel slot on every dispatch. DSP flags and frequency
 * metadata belong to the caller's shared node registry; getters for channel
 * factors and current group gain must likewise refer to the live allocation. */
export function bindNativeSoundSettingsSources(channel: NativeSoundChannelSettingsState, sources: NativeSoundSettingsSourceState):
  Pick<NativeSoundChannelSettingsDispatch, "pauseBackend" | "setBackendFrequency"> {
  const backend = (index: number) => {
    const slot = channel.slots[index];
    if (!slot) throw new Error("Missing native settings backend slot");
    const bank = sources.backends.find(item => item.id === slot.id);
    if (!bank) throw new Error("Missing native settings source backend");
    return bank;
  };
  const node = (id: number | null) => {
    if (id === null) return null;
    const value = sources.nodes.find(item => item.id === id);
    if (!value) throw new Error("Missing native settings source node");
    return value;
  };
  return {
    pauseBackend(index, paused) {
      const bank = backend(index);
      if (bank.kind === "virtual") return setNativeSoundVirtualPaused(bank, paused);
      const auxiliary = node(bank.auxiliaryId);
      if (!auxiliary) throw new Error("Native real pause requires its auxiliary node");
      return pauseNativeSoundRealBackend({
        get flags() { return bank.flags; }, set flags(value) { bank.flags = value; },
        auxiliary, soundPresent: bank.soundPresent, primary: bank.soundPresent ? node(bank.primaryId) : null, alternate: node(bank.alternateId),
        postA0: node(bank.postA0Id), postA8: node(bank.postA8Id), preferred: node(bank.preferredId), dsp: node(bank.dspId),
      }, paused);
    },
    setBackendFrequency(index, bits) {
      const bank = backend(index);
      return setNativeSoundBackendFrequency({
        get value210Bits() { return sources.value210Bits; }, get value288Bits() { return sources.value288Bits; },
        get group9CBits() { return sources.group9CBits; },
        get decoders() { return sources.nodes.flatMap(item => item.frequency ? [item.frequency] : []); },
      }, {
        kind: bank.kind, minimumBits: bank.minimumBits, maximumBits: bank.maximumBits,
        adpcm: bank.preferredId, auxiliary: bank.alternateId, pcm: bank.primaryId,
      }, bits);
    },
  };
}
