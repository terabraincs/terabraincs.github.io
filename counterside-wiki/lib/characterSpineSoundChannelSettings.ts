import { setNativeSoundChannelGroup, pauseNativeSoundChannel } from "./characterSpineSoundChannelLifecycle.ts";
import type { NativeSoundChannelGroupState, NativeSoundChannelPauseState } from "./characterSpineSoundChannelLifecycle";
import { setNativeSoundChannelMute } from "./characterSpineSoundChannelMute.ts";
import { setNativeSoundChannelVolume } from "./characterSpineSoundChannelVolume.ts";
import type { NativeSoundChannelVolumeState } from "./characterSpineSoundChannelVolume";
import { setNativeSoundChannelPan } from "./characterSpineSoundPan.ts";
import type { NativeSoundChannelPanState } from "./characterSpineSoundPan";
import { readNativeSoundChannelMatrixRow, setNativeSoundChannelMatrixRow, setNativeSoundChannelSpeakerLevels } from "./characterSpineSoundChannelRouting.ts";
import type { NativeSoundChannelMatrixState } from "./characterSpineSoundChannelRouting";
import { dispatchNativeSoundChannelFrequency } from "./characterSpineSoundFrequency.ts";
import type { NativeSoundChannelFrequencyView } from "./characterSpineSoundFrequency";
import { initializeNativeSoundChannelDefaults } from "./characterSpineSoundChannelDefaults.ts";
import type { NativeSoundDefaultsState, NativeSoundDefaultsRandom } from "./characterSpineSoundChannelDefaults";

export interface NativeSoundSettingsBackend { id: number; mode: number; minimumBits: number; maximumBits: number }
export interface NativeSoundSettingsGroup { id: number; head: number; count: number; muted: number; paused: number; parentId: number | null }
export interface NativeSoundChannelSettingsState extends Omit<NativeSoundChannelGroupState, "firstBackendMode" | "groups" | "levels"> {
  slots: (NativeSoundSettingsBackend | null)[];
  groups: NativeSoundSettingsGroup[];
  levels: number[];
  matrix: NativeSoundChannelMatrixState["matrix"];
  outputMode: number;
  syncPoints: boolean;
}
export interface NativeSoundChannelSettingsDispatch {
  setBackendGroup(index: number, oldGroup: number | null, newGroup: number, force: number): number;
  refreshPriority(): number;
  updateChannel(elapsed: number, option: number): number;
  pauseBackend(index: number, paused: number): number;
  setBackendVolume(index: number, bits: number): number;
  setBackendPan(index: number, bits: number, extraBits: number): number;
  setBackendLevels(index: number, bits: readonly number[]): number;
  setBackendRow(index: number, row: number, bits: readonly number[], columns: number): number;
  setBackendFrequency(index: number, bits: number): number;
  allocateMatrix(): NativeSoundChannelMatrixState["matrix"];
  updateSyncPoints(reset: number): void;
}
interface GroupFlags { muted: number; paused: number; parent: GroupFlags | null }

/** Bind all channel setting wrappers to one mutable allocation. Backend and
 * priority/point implementations remain explicit; no per-call state copies or
 * success defaults conceal an unsupported callee. */
export class NativeSoundChannelSettings {
  readonly state: NativeSoundChannelSettingsState;
  private readonly dispatch: NativeSoundChannelSettingsDispatch;
  private readonly routing: NativeSoundChannelMatrixState & NativeSoundChannelVolumeState & NativeSoundChannelPanState;
  private readonly groupState: NativeSoundChannelGroupState;
  private readonly pauseState: NativeSoundChannelPauseState;
  private readonly frequencyState: NativeSoundChannelFrequencyView;
  constructor(state: NativeSoundChannelSettingsState, dispatch: NativeSoundChannelSettingsDispatch) {
    this.state = state; this.dispatch = dispatch;
    const shared = () => {
      const view = {};
      for (const key of ["channelId", "groupId", "groupLink", "links", "groups", "system", "backendCount", "channelFlags", "routingMode", "volumeBits", "frequencyBits", "panBits", "levels", "matrix", "outputMode", "syncPoints"] as const)
        Object.defineProperty(view, key, { get: () => state[key], set: value => { Reflect.set(state, key, value); } });
      return view;
    };
    this.routing = Object.defineProperties(shared(), {
      firstBackendPresent: { get: () => state.slots[0] != null },
      firstBackendMode: { get: () => state.slots[0]?.mode ?? 0 },
      maximumInputChannels: { get: () => state.system.columns },
      outputChannels: { get: () => state.system.rows },
    }) as NativeSoundChannelMatrixState & NativeSoundChannelVolumeState & NativeSoundChannelPanState;
    this.groupState = Object.defineProperty(shared(), "firstBackendMode", { get: () => state.slots[0]?.mode ?? null }) as NativeSoundChannelGroupState;
    const flags = (id: number): GroupFlags => {
      const find = () => { const group = state.groups.find(group => group.id === id); if (!group) throw new Error("Missing native group flag view"); return group; };
      return { get muted() { return find().muted; }, get paused() { return find().paused; }, get parent() { const parent = find().parentId; return parent === null ? null : flags(parent); } };
    };
    this.pauseState = Object.defineProperties(shared(), {
      firstBackendMode: { get: () => state.slots[0]?.mode ?? null },
      group: { get: () => state.groupId === null ? null : flags(state.groupId) },
    }) as NativeSoundChannelPauseState;
    this.frequencyState = Object.defineProperty(shared(), "firstBackend", { get: () => state.slots[0] ?? null }) as NativeSoundChannelFrequencyView;
  }
  readRow(row: number, output: number[] | Uint32Array | null, columns: number, offset = 0): number {
    return readNativeSoundChannelMatrixRow(this.routing, row, output, columns, offset);
  }
  mute(value: number): number {
    if (!this.routing.firstBackendPresent) return 36;
    const group = this.pauseState.group as GroupFlags | null;
    if (!group) throw new Error("Native mute requires a channel group");
    return setNativeSoundChannelMute(this.routing, value, group, this.dispatch);
  }
  pause(value: number): number { return pauseNativeSoundChannel(this.pauseState, value, this.dispatch); }
  volume(bits: number, force: number): number { return setNativeSoundChannelVolume(this.routing, bits, force, this.dispatch); }
  pan(bits: number, force: number): number { return setNativeSoundChannelPan(this.routing, bits, force, (...args) => this.dispatch.setBackendPan(...args)); }
  speakerLevels(bits: readonly number[], force: number): number {
    return setNativeSoundChannelSpeakerLevels(this.routing, bits, force, (...args) => this.dispatch.setBackendLevels(...args));
  }
  matrixRow(row: number, words: ArrayLike<number> | null, columns: number, force: number, offset = 0): number {
    return setNativeSoundChannelMatrixRow(this.routing, row, words, columns, force, () => this.dispatch.allocateMatrix(), (...args) => this.dispatch.setBackendRow(...args), offset);
  }
  frequency(bits: number): number { return dispatchNativeSoundChannelFrequency(this.frequencyState, bits, this.dispatch); }
  initializeDefaults(state: NativeSoundDefaultsState, random: NativeSoundDefaultsRandom): number {
    return initializeNativeSoundChannelDefaults(state, random, this);
  }
  setGroup(group: number | null, apply: number, force: number, scratch: Uint32Array): number {
    return setNativeSoundChannelGroup(this.groupState, group, apply, force, scratch, {
      readRow: (row, words, offset, columns) => this.readRow(row, words, columns, offset),
      setBackendGroup: (...args) => this.dispatch.setBackendGroup(...args),
      mute: value => this.mute(value), pause: value => this.pause(value),
      volume: (bits, force) => this.volume(bits, force), pan: (bits, force) => this.pan(bits, force),
      speakerLevels: (bits, force) => this.speakerLevels(bits, force),
      matrixRow: (row, words, offset, columns, force) => this.matrixRow(row, words, columns, force, offset),
      frequency: bits => this.frequency(bits),
    });
  }
}
