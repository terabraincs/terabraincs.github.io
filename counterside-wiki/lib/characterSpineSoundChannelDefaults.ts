import type { NativeSoundWordView } from "./characterSpineSoundChannelAttributes";
import type { NativeSoundChannelSettings } from "./characterSpineSoundChannelSettings";

export interface NativeSoundDefaultsState {
  firstBackend: { sound: NativeSoundWordView | null; dsp: NativeSoundWordView | null } | null;
  priority: number;
  /** Eight live words at channel254..270, shared with spatial state. */
  region254: NativeSoundWordView;
}
/** Original FMOD root+A8. This generator is separate from the combat RNG. */
export interface NativeSoundDefaultsRandom { value: number }
export type NativeSoundDefaultsSettings = Pick<NativeSoundChannelSettings, "frequency" | "volume" | "speakerLevels" | "pan">;
const buffer = new DataView(new ArrayBuffer(4));
const number = (bits: number): number => { buffer.setUint32(0, bits, true); return buffer.getFloat32(0, true); };
const bits = (value: number): number => { buffer.setFloat32(0, value, true); return buffer.getUint32(0, true); };
const nan = (value: number): boolean => (value & 0x7fffffff) > 0x7f800000;
function arithmetic(left: number, right: number, operation: "add" | "sub" | "mul"): number {
  if (nan(left)) return (left | 0x400000) >>> 0;
  if (nan(right)) return (right | 0x400000) >>> 0;
  const a = number(left), b = number(right), result = operation === "add" ? a + b : operation === "sub" ? a - b : a * b;
  return Number.isNaN(result) ? 0xffc00000 : bits(result);
}
const read = (view: NativeSoundWordView, byteOffset: number): number => {
  const value = view.words[view.offset + byteOffset / 4];
  if (value === undefined) throw new Error("Missing original sound default fields");
  return value >>> 0;
};

/** Original16E8610, including the exact three optional RNG draws and ignoring
 * setter return codes. All source values are loaded before calling any setter. */
export function initializeNativeSoundChannelDefaults(state: NativeSoundDefaultsState, random: NativeSoundDefaultsRandom,
  settings: NativeSoundDefaultsSettings): number {
  const backend = state.firstBackend;
  if (!backend) return 36;
  let frequency: number, volume: number, pan: number, priority: number, mask: number;
  let frequencyVariation = 0, volumeVariation = 0, panVariation = 0;
  if (backend.sound) {
    const sound = backend.sound;
    priority = read(sound, 0x70); frequency = read(sound, 0x68); volume = read(sound, 0x64); pan = read(sound, 0x6c);
    frequencyVariation = read(sound, 0x78); volumeVariation = read(sound, 0x7c); panVariation = read(sound, 0x80); mask = read(sound, 0x74);
  } else if (backend.dsp) {
    const dsp = backend.dsp;
    priority = read(dsp, 0x194); frequency = read(dsp, 0x18c); volume = read(dsp, 0x188); pan = read(dsp, 0x190); mask = 0;
  } else return 33;
  state.priority = priority;
  for (let index = 0; index < 8; index++) {
    const offset = state.region254.offset + index;
    if (state.region254.words[offset] === undefined) throw new Error("Missing original channel default reset storage");
    state.region254.words[offset] = 0;
  }
  const vary = (base: number, variation: number, scale: number, center: number): number => {
    // COMISS/JBE also skips unordered values. Zero and negative variation do
    // not consume the generator, regardless of the base value.
    if (!(number(variation) > 0)) return base;
    random.value = (Math.imul(random.value, 0x343fd) + 0x269ec3) >>> 0;
    const value = bits((random.value >>> 16) & 0x7fff);
    return arithmetic(arithmetic(arithmetic(arithmetic(value, scale, "mul"), center, "sub"), variation, "mul"), base, "add");
  };
  frequency = vary(frequency, frequencyVariation, 0x38800000, 0x3f800000);
  volume = vary(volume, volumeVariation, 0x38800000, 0x3f800000);
  pan = vary(pan, panVariation, 0x39000000, 0x40000000);
  settings.frequency(frequency);
  settings.volume(volume, 0);
  if (mask & 0xfffff) settings.speakerLevels([0, 1, 2, 3, 4, 5, 9, 10].map(bit => mask & (1 << bit) ? 0x3f800000 : 0), 1);
  else settings.pan(pan, 1);
  return 0;
}
