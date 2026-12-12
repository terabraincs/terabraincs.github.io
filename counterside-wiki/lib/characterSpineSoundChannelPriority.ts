const storage = new DataView(new ArrayBuffer(4));
const value = (bits: number): number => { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); };
const bits = (number: number): number => { storage.setFloat32(0, number, true); return storage.getUint32(0, true); };
const nan = (word: number): boolean => (word & 0x7fffffff) > 0x7f800000;
const one = 0x3f800000;
function op(a: number, b: number, operation: "add" | "sub" | "mul"): number {
  if (nan(a)) return (a | 0x400000) >>> 0;
  if (nan(b)) return (b | 0x400000) >>> 0;
  const x = value(a), y = value(b), result = operation === "add" ? x + y : operation === "sub" ? x - y : x * y;
  return Number.isNaN(result) ? 0xffc00000 : bits(result);
}
const mul = (a: number, b: number): number => op(a, b, "mul");
const sub = (a: number, b: number): number => op(a, b, "sub");
const add = (a: number, b: number): number => op(a, b, "add");
const cvtt = (word: number): number => { const x = value(word); return !Number.isFinite(x) || x < -2147483648 || x >= 2147483648 ? -2147483648 : Math.trunc(x); };

export interface NativeSoundPriorityGroup {
  graphGainBits: number;
  value84: number;
  value90: number;
  value94: number;
}
export interface NativeSoundPriorityVolumeState {
  firstBackendMode: number | null;
  channelFlags: number;
  /** Raw channel float words, retaining original offsets. */
  fields: Record<string, number>;
  group: NativeSoundPriorityGroup;
}

/** Original16E6800 and group getter16DE480. Output may be a live aliased view.
 * Missing output wins over missing backend; errors leave its word untouched. */
export function readNativeSoundPriorityVolume(state: NativeSoundPriorityVolumeState, output: { bits: number } | null, includeAttenuation: number): number {
  if (!output) return 37;
  if (state.firstBackendMode === null) return 36;
  if (state.channelFlags & 2) { output.bits = 0; return 0; }
  output.bits = state.group.graphGainBits;
  const graph = value(output.bits);
  if (!(graph >= 0)) output.bits = 0;
  else if (graph > 1) output.bits = one;
  const fields = state.fields;
  if (state.firstBackendMode & 0x10) {
    const blend = fields['288'], attenuation = includeAttenuation & 0xff ? fields['158'] : one;
    let result: number;
    if (!(value(blend) >= 1)) {
      const rest = sub(one, blend);
      result = mul(add(mul(blend, fields['20c']), rest), fields['194']);
      result = mul(result, add(mul(blend, fields['238']), rest));
      result = mul(result, add(mul(sub(one, fields['254']), blend), rest));
      result = mul(result, add(mul(sub(one, fields['264']), blend), rest));
      result = mul(result, attenuation);
      result = mul(result, add(mul(blend, state.group.value90), rest));
    } else {
      result = mul(fields['20c'], fields['194']);
      result = mul(result, fields['238']);
      result = mul(result, sub(one, fields['254']));
      result = mul(result, sub(one, fields['264']));
      result = mul(result, attenuation);
      result = mul(result, state.group.value90);
    }
    result = mul(result, fields['208']);
    result = mul(result, state.group.value84);
    output.bits = mul(result, output.bits);
  } else {
    const attenuation = includeAttenuation & 0xff ? fields['158'] : one;
    output.bits = mul(mul(mul(state.group.value84, fields['194']), attenuation), output.bits);
  }
  return 0;
}

export interface NativeSoundPriorityLink { id: number; next: number; previous: number; owner: number | null; key: number }
export interface NativeSoundPrioritySound { id: number; listHead: number | null }
export interface NativeSoundChannelPriorityState extends NativeSoundPriorityVolumeState {
  /** Stable identity of the channel allocation, used by intrusive-list owners. */
  channelId: number;
  firstSound: NativeSoundPrioritySound | null;
  firstDspPresent: boolean;
  system: { flags: number; thresholdBits: number; listHead: number } | null;
  priority: number;
  systemKey: number;
  soundKey: number;
  systemLink: number;
  soundLink: number;
  links: NativeSoundPriorityLink[];
}
export interface NativeSoundChannelPriorityDispatch {
  /** Original saved sound's vtable10; only the return byte is tested. */
  querySound(sound: NativeSoundPrioritySound): number;
  /** Original16E65E0, including channel replacement/restoration. Errors ignored. */
  forceVirtual(requested: number): number;
}

/** Original intrusive list stores, including a detached FFFFFFFF-key entry. */
function reposition(state: NativeSoundChannelPriorityState, id: number, key: number, getHead: () => number): void {
  const link = (id: number) => { const result = state.links.find(link => link.id === id); if (!result) throw new Error("Missing native priority list link"); return result; };
  const current = link(id);
  link(current.previous).next = current.next;
  link(current.next).previous = current.previous;
  current.previous = id; current.next = id; current.key = 0xffffffff; current.owner = null;
  const head = getHead();
  let candidate = link(link(head).next);
  for (;;) {
    if ((key >>> 0) < (candidate.key >>> 0)) {
      current.key = key >>> 0; current.previous = candidate.previous; current.next = candidate.id;
      candidate.previous = id; link(current.previous).next = id;
      break;
    }
    candidate = link(candidate.next);
    if (candidate.previous === head) break;
  }
  current.owner = state.channelId;
}

/** Original16EA930. Values kept in original registers remain local across
 * sound/virtual callbacks; priority and old cached keys are read after them. */
export function updateNativeSoundChannelPriority(state: NativeSoundChannelPriorityState, dispatch: NativeSoundChannelPriorityDispatch): number {
  if (state.channelFlags & 0x100) return 0;
  if (!state.system || state.firstBackendMode === null) return 36;
  const sound = state.firstSound, dspPresent = state.firstDspPresent, output = { bits: 0 };
  readNativeSoundPriorityVolume(state, output, 0);
  const fields = state.fields;
  const attenuated = mul(output.bits, fields['158']);
  const direct = mul(mul(sub(one, fields['264']), sub(one, fields['254'])), state.group.value90);
  const reverb = mul(mul(sub(one, fields['268']), sub(one, fields['258'])), state.group.value94);
  let virtual = !(value(attenuated) > value(state.system.thresholdBits)) && !!(state.system.flags & 0x80);
  if ((nan(direct) || value(direct) === 0) && value(reverb) > 0) virtual = false;
  if ((state.priority | 0) === 0) {
    if ((sound && (dispatch.querySound(sound) & 0xff)) || dspPresent) virtual = false;
  }
  dispatch.forceVirtual(virtual ? 1 : 0);
  const oldSystem = state.systemKey, oldSound = state.soundKey;
  const base = (Math.imul(state.priority, 1001) + 0x1000000) | 0;
  state.systemKey = (base - cvtt(mul(attenuated, 0x447a0000)) + 1000) >>> 0;
  state.soundKey = (base - cvtt(mul(output.bits, 0x447a0000)) + 1000) >>> 0;
  if (state.systemKey !== oldSystem) reposition(state, state.systemLink, state.systemKey, () => {
    if (!state.system) throw new Error("Native priority lost its system pointer");
    return state.system.listHead;
  });
  if (sound && sound.listHead !== null && state.soundKey !== oldSound) reposition(state, state.soundLink, state.soundKey, () => sound.listHead!);
  return 0;
}
