import { setNativeSoundRealVolume } from "./characterSpineSoundRealVolume.ts";
import { setNativeSoundBackendPan } from "./characterSpineSoundPan.ts";
import { setNativeSoundSpeakerLevels, setNativeSoundBackendSpeakerRow } from "./characterSpineSoundSpeakerLevels.ts";
import type { NativeSoundChannelSettingsState, NativeSoundChannelSettingsDispatch, NativeSoundSettingsBackend } from "./characterSpineSoundChannelSettings";
import type { NativeSoundDirectVolumeFilter } from "./characterSpineSoundDirectVolume";
import type { NativeSoundGroupVolumeState } from "./characterSpineSoundGroupVolume";
import type { NativeSoundRealVolumeState } from "./characterSpineSoundRealVolume";
import type { NativeSoundSpeakerLevelsState } from "./characterSpineSoundSpeakerLevels";

export interface NativeSoundSettingsMixBackend extends NativeSoundSettingsBackend {
  kind: "real" | "virtual";
  value18: number;
  flags: number;
  angleBits: number;
  sound: { format: number; groupGainBits: number | null } | null;
  auxiliaryChannels: number | null;
  directConnectionId: number;
  sourceIds: readonly (number | null)[];
  lowPass: number | null;
  highPass: number | null;
}
export interface NativeSoundSettingsMixSend {
  role: number | null;
  kind: "99e8" | "a138" | "other";
  channelCount: number;
  volumeBits: number;
  slots: {
    active: boolean; entriesPresent: boolean;
    selected: { connectionId: number | null; level: number; userDataPresent: boolean; extraGainBits: number } | null;
  }[];
}
export interface NativeSoundSettingsMixState {
  backends: NativeSoundSettingsMixBackend[];
  connections: NativeSoundSpeakerLevelsState["connections"];
  filters: NativeSoundDirectVolumeFilter[];
  sends: NativeSoundSettingsMixSend[];
  channelIndex: number;
  channelValues: Record<string, number>;
  overrides: readonly number[];
  group: { value84: number; value90: number; value94: number; graphGainBits: number };
  system: { flags: number; angleNearBits: number; angleFarBits: number; outsideGainBits: number; sendSwitch: number };
  getSoundChannels(backendId: number): { result: number; channels: number };
}

/** Backend80/90/A0/A8 use the same caller-owned connections, filters and source
 * identities. The original virtual table routes these four methods to523A0.
 * Current channel/group scalars are read on each dispatch, without storing
 * separate volume and speaker copies of the connection matrices or ramp. */
export function bindNativeSoundSettingsMix(channel: NativeSoundChannelSettingsState, mix: NativeSoundSettingsMixState):
  Pick<NativeSoundChannelSettingsDispatch, "setBackendVolume" | "setBackendPan" | "setBackendLevels" | "setBackendRow"> {
  const backend = (index: number) => {
    const slot = channel.slots[index];
    if (!slot) throw new Error("Missing native mix backend slot");
    const bank = mix.backends.find(item => item.id === slot.id);
    if (!bank) throw new Error("Missing native mix backend");
    return bank;
  };
  const speakers = (bank: NativeSoundSettingsMixBackend): NativeSoundSpeakerLevelsState => ({
    get value18() { return bank.value18; }, get sound() { return bank.sound; },
    get auxiliaryChannels() { return bank.auxiliaryChannels; },
    channel: {
      get id() { return mix.channelIndex; }, get outputMode() { return channel.outputMode; },
      get flags() { return channel.channelFlags; }, get overrides() { return mix.overrides; },
    },
    get outputChannels() { return channel.system.rows; }, get directConnectionId() { return bank.directConnectionId; },
    get sourceIds() { return bank.sourceIds; }, get connections() { return mix.connections; }, get groups() { return mix.sends; },
  });
  const volume = (bank: NativeSoundSettingsMixBackend): NativeSoundRealVolumeState => ({
    get value18() { return bank.value18; }, get flags() { return bank.flags; },
    direct: {
      get channelFlags() { return channel.channelFlags; }, get channelValues() { return mix.channelValues; },
      get group84() { return mix.group.value84; }, get group90() { return mix.group.value90; },
      get soundGroup80() { return bank.sound?.groupGainBits ?? null; }, get backend78() { return bank.angleBits; },
      get systemFlags() { return mix.system.flags; }, get system958c() { return mix.system.angleNearBits; },
      get system9590() { return mix.system.angleFarBits; }, get system9594() { return mix.system.outsideGainBits; },
      get lowPass() { return bank.lowPass; }, get highPass() { return bank.highPass; },
      get filters() { return mix.filters; }, get connectionId() { return bank.directConnectionId; },
    },
    get connections() { return mix.connections; },
    get groups() {
      return mix.sends.map(send => {
        const state: Omit<NativeSoundGroupVolumeState, "connections"> = {
          get channelId() { return mix.channelIndex; }, get channelFlags() { return channel.channelFlags; },
          get channelValues() { return mix.channelValues; }, get backendMode() { return bank.mode; },
          get group84() { return mix.group.value84; }, get group94() { return mix.group.value94; },
          get groupGraphGainBits() { return mix.group.graphGainBits; }, get soundGroup80() { return bank.sound?.groupGainBits ?? null; },
          get systemA4f8() { return mix.system.sendSwitch; },
          target: { ...send, slots: send.slots.map(slot => ({ ...slot, selected: slot.selected ? { ...slot.selected, connection: slot.selected.connectionId } : null })) },
        };
        return { role: send.role, state };
      });
    },
  });
  const levels = (bank: NativeSoundSettingsMixBackend, bits: readonly number[]) =>
    setNativeSoundSpeakerLevels(speakers(bank), bits, () => mix.getSoundChannels(bank.id));
  return {
    setBackendVolume(index, bits) { const bank = backend(index); return bank.kind === "virtual" ? 0 : setNativeSoundRealVolume(volume(bank), bits); },
    setBackendPan(index, bits) {
      const bank = backend(index); if (bank.kind === "virtual") return 0;
      return setNativeSoundBackendPan({ get sound() { return bank.sound; }, get auxiliaryChannels() { return bank.auxiliaryChannels; }, get outputMode() { return channel.outputMode; } }, bits, {
        getSoundChannels: () => mix.getSoundChannels(bank.id), setSpeakerLevels: bits => levels(bank, bits),
      });
    },
    setBackendLevels(index, bits) { const bank = backend(index); return bank.kind === "virtual" ? 0 : levels(bank, bits); },
    setBackendRow(index, row, bits, columns) { const bank = backend(index); return bank.kind === "virtual" ? 0 : setNativeSoundBackendSpeakerRow(speakers(bank), row, bits, columns); },
  };
}
