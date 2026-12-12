/** Mutable fields used by the original virtual-backend setters. Channel values
 * are float bit patterns so that unrelated NaN payloads are preserved. */
export interface NativeSoundVirtualSettings {
  mode: number;
  flags: number;
  loopCount: number;
  loopStart: number;
  loopLength: number;
  clipFrames: number | null;
  channel: { value208: number; value20c: number; value210: number; value238: number; value254: number } | null;
}

/** Original17502E0, shared base setter used by the virtual backend. Optional
 * mode groups preserve the previous group when no corresponding bit is given;
 * within each group the first original branch wins. */
export function setNativeSoundVirtualMode(state: NativeSoundVirtualSettings, mode: number): 0 {
  if (mode & 7) state.mode = (state.mode & ~7) | (mode & 1 ? 1 : mode & 2 ? 2 : 4);
  if (mode & 0x40000) state.mode = (state.mode & ~0x80000) | 0x40000;
  else if (mode & 0x80000) state.mode = (state.mode & ~0x40000) | 0x80000;
  if (mode & 0x100000) state.mode = (state.mode & 0xfb9fffff) | 0x100000;
  else if (mode & 0x200000) state.mode = (state.mode & 0xfbafffff) | 0x200000;
  else if (mode & 0x400000) state.mode = (state.mode & 0xfbcfffff) | 0x400000;
  else if (mode & 0x4000000) state.mode = (state.mode & 0xff8fffff) | 0x4000000;
  state.mode = (state.mode & 0x3fffffff) | (mode & 0xc0000000);
  if (mode & 8) {
    if (state.channel) {
      state.mode = (state.mode & ~0x10) | 8;
      state.channel.value20c = 0x3f800000;
      state.channel.value254 = 0;
      state.channel.value208 = 0x3f800000;
      state.channel.value238 = 0x3f800000;
      state.channel.value210 = 0x3f800000;
    }
  } else if (mode & 0x10) state.mode = (state.mode & ~8) | 0x10;
  state.mode >>>= 0;
  return 0;
}

/** Original17502B0 accepts a zero-length range, and adds start/length with
 * uint32 wrap before comparing against the original sound length. */
export function setNativeSoundVirtualLoopRange(state: Pick<NativeSoundVirtualSettings, "clipFrames" | "loopStart" | "loopLength">, start: number, length: number): 0 | 37 {
  start >>>= 0; length >>>= 0;
  if (state.clipFrames === null || start >= state.clipFrames || ((start + length) >>> 0) > state.clipFrames) return 37;
  state.loopStart = start; state.loopLength = length;
  return 0;
}

/** Original17502A0. The channel wrapper validates counts separately. */
export function setNativeSoundVirtualLoopCount(state: NativeSoundVirtualSettings, count: number): 0 {
  state.loopCount = count >>> 0;
  return 0;
}

/** Original1750420 tests the low byte of its argument. */
export function setNativeSoundVirtualPaused(state: Pick<NativeSoundVirtualSettings, "flags">, value: number): 0 {
  state.flags = (value & 0xff ? state.flags | 0x20 : state.flags & ~0x20) >>> 0;
  return 0;
}

/** Fields on the shared ADPCM group, not copies on an individual backend. */
export interface NativeSoundAdpcmLoopGroup {
  value18: number;
  value1C: number;
  value20: number;
  value28: number;
  value2C: number;
}

/** Original17684C0 updates the group only after the base setter succeeds. */
export function setNativeSoundRealMode(state: NativeSoundVirtualSettings, group: NativeSoundAdpcmLoopGroup | null, mode: number): 0 {
  setNativeSoundVirtualMode(state, mode);
  if (group) group.value18 = state.mode;
  return 0;
}

/** Original1768400 increments the shared generation on every successful call,
 * including a repeated count. Signed validation belongs to the channel wrapper. */
export function setNativeSoundRealLoopCount(state: NativeSoundVirtualSettings, group: NativeSoundAdpcmLoopGroup | null, count: number): 0 {
  setNativeSoundVirtualLoopCount(state, count);
  if (group) { group.value28 = state.loopCount; group.value2C = (group.value2C + 1) >>> 0; }
  return 0;
}

/** Original1768450 leaves both backend and shared group unchanged on error. */
export function setNativeSoundRealLoopRange(state: NativeSoundVirtualSettings, group: NativeSoundAdpcmLoopGroup | null, start: number, length: number): 0 | 37 {
  const result = setNativeSoundVirtualLoopRange(state, start, length);
  if (result) return result;
  if (group) { group.value1C = state.loopStart; group.value20 = state.loopLength; }
  return 0;
}
