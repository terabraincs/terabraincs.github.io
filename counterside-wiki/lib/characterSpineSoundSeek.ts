export interface NativeSoundVirtualSeekState {
  position: number;
  sound: { frames: number; resourceFrames: number; format: number; channels: number; sampleRateBits: number } | null;
}
const floatBits = (bits: number): number => {
  const buffer = new ArrayBuffer(4), view = new DataView(buffer);
  view.setUint32(0, bits, true); return view.getFloat32(0, true);
};
const truncatedLow32 = (value: number): number =>
  !Number.isFinite(value) || value < -9223372036854775808 || value >= 9223372036854775808 ? 0 : Math.trunc(value) >>> 0;

/** Original1750440, with the observed original sound length getter16F08A0.
 * Unit1 is milliseconds,2 samples,4 encoded bytes. No graph/DSP work is done
 * by this virtual setter. A missing sound succeeds without changing position. */
export function seekNativeSoundVirtual(state: NativeSoundVirtualSeekState, position: number, unit: number): 0 | 25 {
  position >>>= 0; unit >>>= 0;
  if (unit !== 1 && unit !== 2 && unit !== 4) return 25;
  const sound = state.sound;
  if (!sound) return 0;
  let frames = 0;
  if (unit === 2) frames = position;
  else if (unit === 1) frames = truncatedLow32(Math.fround(Math.fround(Math.fround(position) * Math.fround(0.001)) * floatBits(sound.sampleRateBits)));
  else if (sound.channels !== 0 && (sound.format >>> 0) <= 15) {
    const format = sound.format;
    if (format >= 1 && format <= 5) {
      const bits = format === 1 ? 8 : format === 2 ? 16 : format === 3 ? 24 : 32;
      frames = Math.trunc((Math.trunc(position * 8 / bits) >>> 0) / sound.channels);
    } else if (format === 6) frames = Math.trunc((Math.imul(position, 14) >>> 3) / sound.channels);
    else if (format === 7) frames = Math.trunc(Math.trunc((position << 6 >>> 0) / 36) / sound.channels);
    else if (format === 8 || format === 9) frames = Math.trunc((Math.imul(position, 28) >>> 4) / sound.channels);
    else if ((format >= 10 && format <= 13) || format === 15) frames = position;
  }
  state.position = Math.min(frames, sound.frames) >>> 0;
  return 0;
}

/** Sample-unit2 path of16E9650 for flat sound resources with virtual backends
 * and no sync points. The resource length gate precedes every backend call;
 * each backend then clamps against its own sound length. Subsound conversion,
 * sync point updates, real backends and other channel units require their
 * original paths and must not be routed through this bounded implementation. */
export function seekNativeSoundFlatVirtualChannelSamples(backends: NativeSoundVirtualSeekState[], position: number): 0 | 36 | 38 {
  position >>>= 0;
  const first = backends[0];
  if (!first) return 36;
  if (first.sound && position >= first.sound.resourceFrames) return 38;
  for (const backend of backends) seekNativeSoundVirtual(backend, position, 2);
  return 0;
}
