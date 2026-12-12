const f = Math.fround;
const bits = new Uint32Array(1);
const floats = new Float32Array(bits.buffer);
/** Original SSE power approximation shared by mixer gain and energy smoothing.
 * Positive normal float32 bases only; these are the original mixer callers' domain. */
export function nativeSoundMixerPower(base: number, power: number): number {
  const value = f(base);
  if (!Number.isFinite(value) || value < 2 ** -126 || !Number.isFinite(f(power)))
    throw new Error("Invalid native mixer power input");
  floats[0] = value;
  const binary = bits[0];
  bits[0] = (binary & 0x807fffff) | 0x3f800000;
  const mantissa = f(floats[0] - 1);
  const logarithm = f(f(f(mantissa * mantissa) * f(f(0.19438113272190094 * mantissa) - 0.6322882175445557))
    + f((binary >> 23) - 127 + f(1.437907099723816 * mantissa)));
  const exponent = Math.max(-127, f(logarithm * f(power)));
  const integer = exponent >= 2147483648 ? -2147483648 : Math.floor(exponent);
  bits[0] = ((integer + 127) << 23) >>> 0;
  const fraction = f(exponent - f(integer));
  const polynomial = f(f(f(0.6822701096534729 * fraction) + 1)
    + f(f(fraction * fraction) * 0.3177299201488495));
  return f(polynomial * floats[0]);
}

/** Original mixer group dB conversion at RVA BE775C..782A. This differs from
 * the compressor's pow() parameter conversion and must not use that helper. */
export function nativeSoundGroupGain(decibels: number): number {
  const db = f(decibels);
  if (!Number.isFinite(db)) throw new Error("Group dB must be a finite float32");
  if (db <= -80) return 0;
  return nativeSoundMixerPower(10, f(db * f(0.05)));
}

/** BE49CE skips multiplication when a steady gain differs from one by less than .001. */
export function nativeSoundSteadyGroupMultiplier(gain: number): number {
  const value = f(gain);
  if (!Number.isFinite(value)) throw new Error("Invalid steady group gain");
  return Math.abs(f(value - 1)) < f(.001) ? 1 : value;
}

/** Initial group attenuation. Original runtime changes interpolate through the
 * mixer; the later transport must schedule those changes with the native policy. */
export function createCharacterSpineSoundGroupGain(context: BaseAudioContext, decibels: number): GainNode {
  const gain = context.createGain();
  gain.gain.value = nativeSoundSteadyGroupMultiplier(nativeSoundGroupGain(decibels));
  return gain;
}
