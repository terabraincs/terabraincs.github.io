/** State consumed by original virtual-backend update17666E0. Flags/mode retain
 * their native values; clocks are uint64 decimal strings for lossless transport.
 * Delta is the original scheduler's integer milliseconds, not DSP sample count. */
export interface NativeSoundVirtualVoiceState {
  flags: number;
  mode: number;
  position: number;
  reverse: number;
  loopCount: number;
  loopStart: number;
  loopLength: number;
  clipFrames: number | null;
  channelFlags: number;
  /** Original channel scalar at+210 (observed1), multiplied by+198. */
  value210: number;
  /** Original channel scalar at+198 (observed clip sample rate); its sign also
   * chooses the loop crossing direction. Keep offsets until all setters agree. */
  value198: number;
  dspClock: string;
  startClock: string;
}
const cvttss2si = (value: number): number => !Number.isFinite(value) || value < -2147483648 || value >= 2147483648 ? -2147483648 : Math.trunc(value);

/** Original16DD178..184, using successive WINMM.timeGetTime uint32 values.
 * A wrapped current value is used directly; this is not modular subtraction. */
export function nativeSoundVirtualUpdateDelta(previous: number, current: number): number {
  if ([previous, current].some(value => !Number.isInteger(value) || value < 0 || value > 0xffffffff)) throw new Error("Invalid native virtual scheduler tick");
  return current >= previous ? current - previous : current;
}

/** No PCM is emitted by a virtual backend. This transition deliberately does
 * not decide when a real channel becomes virtual or when a codec is available. */
export function nativeSoundVirtualVoiceUpdate(input: NativeSoundVirtualVoiceState, deltaMs: number): NativeSoundVirtualVoiceState {
  if (!Number.isInteger(deltaMs) || deltaMs < 0 || deltaMs > 0xffffffff) throw new Error("Invalid native virtual voice delta");
  const state = { ...input };
  if ((state.flags & 0x20) || !(state.flags & 0x40) || (state.channelFlags & 0x44) === 4 || state.mode < 0 ||
    BigInt(state.dspClock) < BigInt(state.startClock)) return state;
  const value210 = cvttss2si(Math.fround(Math.fround(state.value210) * Math.fround(state.value198)));
  const distance = Math.trunc(Math.imul(value210, deltaMs) / 1000);
  const step = state.reverse === 1 ? (-distance | 0) : distance;
  state.position = Math.max(0, (state.position + step) | 0);
  if (state.clipFrames === null) return state;
  const looping = state.mode & 2;
  if (!looping && (!(state.mode & 4) || state.loopCount === 0)) {
    if ((state.position >>> 0) >= (state.clipFrames >>> 0)) {
      state.position = state.clipFrames | 0; state.flags &= ~0x40;
    }
    return state;
  }
  // Valid native clips have a non-empty loop. Do not silently substitute a loop
  // length for malformed input, which can leave the native loop non-terminating.
  if (!Number.isInteger(state.loopLength) || state.loopLength <= 0) throw new Error("Invalid native virtual voice loop length");
  for (;;) {
    const value198 = Math.fround(state.value198);
    const loopEnd = (state.loopStart + state.loopLength) | 0;
    if (value198 > 0) {
      if ((state.position >>> 0) < (loopEnd >>> 0)) return state;
    } else if (value198 >= 0 || (state.position >>> 0) > (state.loopStart >>> 0)) return state;
    if (state.loopCount === 0) {
      state.position = state.reverse === 0 && value198 > 0 ? loopEnd : state.loopStart;
      state.flags &= ~0x40;
      return state;
    }
    if (looping) state.position = (state.position + (value198 > 0 ? -state.loopLength : state.loopLength)) | 0;
    else if (state.mode & 4) {
      state.reverse = state.reverse === 0 ? 1 : 0;
      state.position = (state.position - step) | 0;
    }
    if (state.loopCount > 0) state.loopCount = (state.loopCount - 1) | 0;
  }
}
