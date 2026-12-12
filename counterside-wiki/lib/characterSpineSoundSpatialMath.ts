const storage = new DataView(new ArrayBuffer(8));
const value = (word: number): number => { storage.setUint32(0, word, true); return storage.getFloat32(0, true); };
const bits = (number: number): number => { storage.setFloat32(0, number, true); return storage.getUint32(0, true); };
const nan = (word: number): boolean => (word & 0x7fffffff) > 0x7f800000;
const one = 0x3f800000;
function op(a: number, b: number, operation: "add" | "sub" | "mul" | "div"): number {
  if (nan(a)) return (a | 0x400000) >>> 0;
  if (nan(b)) return (b | 0x400000) >>> 0;
  const x = value(a), y = value(b), result = operation === "add" ? x + y : operation === "sub" ? x - y : operation === "mul" ? x * y : x / y;
  return Number.isNaN(result) ? 0xffc00000 : bits(result);
}

export interface NativeSoundDistanceGainState {
  minimumBits: number;
  maximumBits: number;
  /** Original system9428; only needed by the inverse-distance branch. */
  rolloffBits: number | null;
}

/** Original16E7980. The original read16D80D0 returns the system9428 word.
 * UCOMISS/JE treats a NaN rolloff as equal to1 and leaves distance unchanged. */
export function nativeSoundAdjustedDistance(state: NativeSoundDistanceGainState, distanceBits: number): number {
  if (state.rolloffBits === null) throw new Error("Missing native distance rolloff setting");
  const minimum = state.minimumBits, rolloff = state.rolloffBits;
  if (value(distanceBits) > value(minimum) && !nan(rolloff) && value(rolloff) !== 1)
    return op(op(op(distanceBits, minimum, "sub"), rolloff, "mul"), minimum, "add");
  return distanceBits >>> 0;
}

/** Original16E6510. Mode200000 is linear,400000 squares the linear result;
 * mode4000000 returns1 here. Other masks use the inverse-distance path. */
export function nativeSoundDistanceGain(state: NativeSoundDistanceGainState, distanceBits: number, mode: number): number {
  const minimum = state.minimumBits, maximum = state.maximumBits;
  if (!(value(distanceBits) > value(minimum))) return one;
  const distance = value(maximum) < value(distanceBits) ? maximum : distanceBits;
  if ((((mode - 0x200000) >>> 0) & 0xffdfffff) === 0) {
    const gain = value(minimum) >= value(maximum) ? one : op(op(maximum, distance, "sub"), op(maximum, minimum, "sub"), "div");
    return (mode >>> 0) === 0x200000 ? gain : op(gain, gain, "mul");
  }
  if ((mode >>> 0) === 0x4000000 || !(value(distance) > 0)) return one;
  return op(op(one, nativeSoundAdjustedDistance(state, distance), "div"), state.minimumBits, "mul");
}

/** Numeric output of original1841C40 acosf, used by16E5F00's cone angle.
 * SSE float operations and the mixed double corrections retain native order.
 * CRT errno/floating exception bookkeeping is outside the viewer numeric API. */
export function nativeSoundAcos(inputBits: number): number {
  const absolute = inputBits & 0x7fffffff, exponent = (inputBits >>> 23) & 0xff;
  if (absolute > 0x7f800000) return (inputBits | 0x400000) >>> 0;
  if (exponent < 0x65) return 0x3fc90fdb;
  if (exponent >= 0x7f) {
    if ((inputBits >>> 0) === one) return 0;
    if ((inputBits >>> 0) === 0xbf800000) return 0x40490fdb;
    return 0xffc00000;
  }
  const upper = exponent >= 0x7e;
  const r = upper ? op(op(one, absolute, "sub"), 0x3f000000, "mul") : op(absolute, absolute, "mul");
  const root = upper ? bits(Math.sqrt(value(r))) : 0;
  const x = upper ? root : absolute;
  let p = op(0xbc5b3fe1, op(r, 0x3b81ce6b, "mul"), "sub");
  p = op(p, r, "mul"); p = op(p, 0x3d678bdd, "sub");
  p = op(p, r, "mul"); p = op(p, 0x3e3c94dc, "add");
  p = op(p, r, "mul"); p = op(p, op(0x3f8d6fa5, op(r, 0x3f561f0d, "mul"), "sub"), "div");
  // Exact binary64 constants18E0C60/68 and1AD7068.
  const correction = 6.123233995736766e-17, halfPi = 1.5707963267948966, pi = 3.141592653589793;
  if (!upper) return bits(halfPi - (value(inputBits) - (correction - value(op(p, inputBits, "mul")))));
  if (inputBits & 0x80000000) {
    let corrected = value(op(p, x, "mul")) - correction;
    corrected += value(root); corrected += corrected;
    return bits(pi - corrected);
  }
  const truncated = (root & 0xffff0000) >>> 0;
  let tail = op(op(r, op(truncated, truncated, "mul"), "sub"), op(truncated, root, "add"), "div");
  tail = op(tail, tail, "add");
  let result = op(op(x, x, "add"), p, "mul");
  result = op(result, tail, "add"); result = op(result, op(truncated, 0x40000000, "mul"), "add");
  return result;
}

export interface NativeSoundSpatialListener {
  position: number[];
  vector18: number[];
  value6c: number;
}
export interface NativeSoundSpatialUpdateState {
  backendCount: number;
  backends: { mode: number; channelId: number }[];
  channelFlags: number;
  /** Raw float32 words keyed by original hexadecimal channel offsets. */
  fields: Record<string, number>;
  curve: { count: number; points: number[][] } | null;
  system: {
    flags: number;
    listenerCount: number;
    listeners: NativeSoundSpatialListener[];
    value9424: number;
    value9428: number;
    value942c: number;
    callback9430Present: boolean;
  };
}
const below = (a: number, b: number): boolean => value(a) < value(b) || nan(a) || nan(b);
const atMost = (a: number, b: number): boolean => value(a) <= value(b) || nan(a) || nan(b);
const maximum = (a: number, b: number): number => value(a) > value(b) ? a : b;
const minimum = (a: number, b: number): number => value(a) < value(b) ? a : b;
const negate = (a: number): number => (a ^ 0x80000000) >>> 0;
const root = (a: number): number => nan(a) ? (a | 0x400000) >>> 0 : value(a) < 0 ? 0xffc00000 : bits(Math.sqrt(value(a)));
const length = (x: number, y: number, z: number): number => root(op(op(op(y, y, "mul"), op(x, x, "mul"), "add"), op(z, z, "mul"), "add"));

/** Original16E5F00. Aggregate values stay in local registers until successful
 * completion; an unchanged listener exits without storing them. Distance22C
 * is stored earlier and remains visible even when a later listener exits. */
export function updateNativeSoundSpatial(state: NativeSoundSpatialUpdateState, callback: (channelId: number, distanceBits: number) => number): number {
  const field = (offset: string): number => { const word = state.fields[offset]; if (word === undefined) throw new Error(`Missing native spatial field ${offset}`); return word; };
  const vector = (words: readonly number[], index: number): number => { const word = words[index]; if (word === undefined) throw new Error("Missing native spatial vector storage"); return word; };
  let distanceGain = one, coneGain = one, dopplerGain = one;
  for (let index = 0; index < state.backendCount; index++) {
    const backend = state.backends[index]; if (!backend) throw new Error("Missing native spatial backend");
    if (backend.mode & 8) continue;
    const count = state.system.listenerCount;
    let closest = 0x7f7fffff;
    for (let listenerIndex = 0; listenerIndex < count; listenerIndex++) {
      if (listenerIndex >= state.system.listenerCount) return 37;
      const listener = state.system.listeners[listenerIndex]; if (!listener) throw new Error("Missing native spatial listener");
      if (!(state.channelFlags & 0x10) && !(listener.value6c & 0xff)) return 0;
      const doppler = op(state.system.value942c, field("28c"), "mul"), speedSetting = state.system.value9424;
      const relative = !!(backend.mode & 0x40000);
      let x = field("214"), y = field("218"), z = field("21c");
      if (!relative) { x = op(x, vector(listener.position, 0), "sub"); y = op(y, vector(listener.position, 1), "sub"); z = op(z, vector(listener.position, 2), "sub"); }
      if (state.system.flags & 2) z = negate(z);
      const distance = length(x, y, z);
      if (!(value(distance) >= value(closest))) {
        state.fields["22c"] = distance; closest = distance;
        if (state.system.callback9430Present) distanceGain = callback(backend.channelId, distance) >>> 0;
        else if (backend.mode & 0x4000000) {
          const curve = state.curve;
          if (!curve || curve.count === 0) distanceGain = one;
          else {
            const point = (i: number): number[] => { const p = curve.points[i]; if (!p) throw new Error("Missing native spatial curve point"); return p; };
            const last = point(curve.count - 1);
            if (!below(distance, vector(last, 0))) distanceGain = vector(last, 1);
            else for (let i = 1; i < curve.count; i++) {
              const previous = point(i - 1), next = point(i);
              if (below(distance, vector(previous, 0)) || !below(distance, vector(next, 0))) continue;
              const t = op(op(distance, vector(previous, 0), "sub"), op(vector(next, 0), vector(previous, 0), "sub"), "div");
              distanceGain = op(op(op(one, t, "sub"), vector(previous, 1), "mul"), op(t, vector(next, 1), "mul"), "add");
              break;
            }
          }
        } else distanceGain = nativeSoundDistanceGain({ minimumBits: field("230"), maximumBits: field("234"), rolloffBits: state.system.value9428 }, distance, backend.mode & 0x4700000);
        distanceGain = minimum(maximum(distanceGain, 0), one);
        const outer = field("240");
        if (below(outer, 0x43b40000) || !atMost(0x43b40000, field("23c"))) {
          let angle = 0;
          const currentDistance = field("22c");
          if (value(currentDistance) > 0) {
            let axisZ = field("250");
            if (state.system.flags & 2) axisZ = negate(axisZ);
            const inverse = op(one, currentDistance, "div");
            x = op(x, inverse, "mul"); y = op(y, inverse, "mul"); z = op(z, inverse, "mul");
            let dot = negate(op(op(op(field("24c"), y, "mul"), op(field("248"), x, "mul"), "add"), op(axisZ, z, "mul"), "add"));
            dot = value(dot) >= -1 ? minimum(dot, one) : 0xbf800000;
            angle = op(op(nativeSoundAcos(dot), 0x3ea2f983, "mul"), 0x43340000, "mul"); angle = op(angle, angle, "add");
          }
          const inner = field("23c");
          if (!(value(angle) >= value(inner))) coneGain = one;
          else if (!(value(angle) >= value(outer))) {
            const t = op(op(angle, inner, "sub"), op(outer, inner, "sub"), "div");
            coneGain = op(op(t, field("244"), "mul"), op(one, t, "sub"), "add");
          } else coneGain = field("244");
        }
      }
      if (value(doppler) > 0 && count === 1) {
        let vx = field("220"), vy = field("224"), vz = field("228");
        let px = field("214"), py = field("218"), pz = field("21c");
        if (!(backend.mode & 0x40000)) {
          vx = op(vx, vector(listener.vector18, 0), "sub"); vy = op(vy, vector(listener.vector18, 1), "sub"); vz = op(vz, vector(listener.vector18, 2), "sub");
          px = op(px, vector(listener.position, 0), "sub"); py = op(py, vector(listener.position, 1), "sub"); pz = op(pz, vector(listener.position, 2), "sub");
        }
        const distance = length(px, py, pz);
        const radial = value(distance) > 0 ? op(op(op(op(py, vy, "mul"), op(px, vx, "mul"), "add"), op(pz, vz, "mul"), "add"), distance, "div") : 0;
        const speed = op(speedSetting, 0x43aa0000, "mul");
        dopplerGain = op(op(speed, op(radial, doppler, "mul"), "sub"), speed, "div");
      }
      dopplerGain = maximum(dopplerGain, 0x358637bd);
    }
  }
  state.fields["20c"] = distanceGain; state.fields["238"] = coneGain; state.fields["210"] = dopplerGain;
  return 0;
}
