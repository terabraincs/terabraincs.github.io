/** Original FMOD DSP readiness fields used at RVA17013E0. These are DSP graph
 * state, not source isPlaying or a guessed delay after returning SoundData.
 * Their names retain offsets until the graph's counter ownership is established. */
export interface NativeSoundCodecDspState {
  readonly parentPresent: boolean;
  readonly parentValue1a4: number;
  readonly groupValue24: number;
  readonly flags: number;
}
export function nativeSoundCodecDspIsIdle(state: NativeSoundCodecDspState): boolean {
  if (!state.parentPresent) return true;
  if ((state.groupValue24 >>> 0) >= (state.parentValue1a4 >>> 0) && !(state.flags & 8)) return false;
  return !(state.flags & 0x100);
}
/** Original1701DF0 with force=false (the path used by backend release176A702).
 * The deadline is the parent's generation plus one, with uint32 wrap; it is not
 * a fixed number of game frames. The disconnect command separately sets0x100.
 * Calling this does not advance the DSP graph or process its command queue. */
export function nativeSoundCodecDspSetDeferredIdle(state: NativeSoundCodecDspState, idle: boolean): NativeSoundCodecDspState {
  if (!idle) return { ...state, groupValue24: 0xffffffff, flags: state.flags & ~8 };
  if (!state.parentPresent) return { ...state };
  return { ...state, groupValue24: (state.parentValue1a4 + 1) >>> 0 };
}
/** Original ADPCM lazy initialization16D/170: zero configuration selects32;
 * pool initialization rejects capacities >=256. The caller supplies the actual
 * client setting, independently of AudioConfiguration.numRealVoices. */
export function nativeSoundAdpcmCodecCapacity(configured: number): number {
  if (!Number.isInteger(configured) || configured < 0 || configured >= 256) throw new Error("Invalid native ADPCM codec capacity");
  return configured === 0 ? 32 : configured;
}
export type NativeSoundCodecAllocation = { readonly result: 0; readonly slot: number } | { readonly result: 10; readonly slot: null };

/** ADPCM DSP pool acquire1703150/check1703200/release176A741.
 * A released reservation can remain unavailable until the original DSP graph
 * reports idle. This class must not substitute source lifetime for that state.
 * The native ADPCM DSP's second predicate at1723F60 is always true. */
export class CharacterSpineSoundCodecPool {
  private readonly reserved: boolean[];
  private readonly readDsp: (slot: number) => NativeSoundCodecDspState;
  constructor(reservations: readonly boolean[], readDsp: (slot: number) => NativeSoundCodecDspState) {
    if (reservations.length >= 256 || reservations.some(value => typeof value !== "boolean")) throw new Error("Invalid native codec reservations");
    this.reserved = [...reservations]; this.readDsp = readDsp;
  }
  get reservations(): readonly boolean[] { return [...this.reserved]; }
  private firstReady(): number {
    for (let slot = 0; slot < this.reserved.length; slot++)
      if (!this.reserved[slot] && nativeSoundCodecDspIsIdle(this.readDsp(slot))) return slot;
    return -1;
  }
  checkAvailable(): 0 | 10 { return this.firstReady() < 0 ? 10 : 0; }
  acquire(): NativeSoundCodecAllocation {
    const slot = this.firstReady();
    if (slot < 0) return { result: 10, slot: null };
    this.reserved[slot] = true;
    return { result: 0, slot };
  }
  release(slot: number): void {
    if (!Number.isInteger(slot) || slot < 0 || slot >= this.reserved.length) throw new Error("Invalid native codec slot");
    this.reserved[slot] = false;
  }
}
