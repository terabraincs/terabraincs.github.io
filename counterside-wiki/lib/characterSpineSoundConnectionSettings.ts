export interface NativeSoundConnectionSettings {
  rows: number;
  columns: number;
  /** Three matrix banks at edge+50/D0/150; cells preserve raw float32 bits. */
  matrices: number[][][];
  pendingFrames: number;
  flags: [number, number];
  scalarBits: number;
  graphGainBits: number;
  reservedBits: number;
  userData: string;
}

/** Native allocator zeroes the storage before16EC1A0 constructs matrix rows. */
export function createNativeSoundConnectionSettings(rows: number, columns: number): NativeSoundConnectionSettings {
  if (!Number.isInteger(rows) || rows < 0 || rows > 16 || !Number.isInteger(columns) || columns < 0)
    throw new Error("Unsupported native connection matrix dimensions");
  return { rows, columns, matrices: Array.from({ length: 3 }, () => Array.from({ length: rows }, () => new Array<number>(columns).fill(0))),
    pendingFrames: 0, flags: [0, 0], scalarBits: 0, graphGainBits: 0, reservedBits: 0, userData: "0" };
}

/** Original16EF020 resets gain, matrix banks and selected tail fields. */
export function resetNativeSoundConnectionSettings(target: NativeSoundConnectionSettings): 0 {
  target.scalarBits = 0x3f800000; target.userData = "0"; target.pendingFrames = 0;
  for (const bank of target.matrices) for (let row = 0; row < target.rows; row++)
    for (let column = 0; column < target.columns; column++) bank[row][column] = 0;
  target.flags[0] = 0; target.flags[1] = 0; target.graphGainBits = 0x3f800000;
  return 0;
}

/** Original16EC060 copies destination-sized matrix regions and1E0..1E7.
 * Cached graph gain1E8, reserved1EC and user data1F0 remain target-owned. */
export function copyNativeSoundConnectionSettings(target: NativeSoundConnectionSettings, source: NativeSoundConnectionSettings): 0 {
  target.scalarBits = source.scalarBits;
  for (let row = 0; row < target.rows; row++) for (let column = 0; column < target.columns; column++)
    for (let bank = 0; bank < 3; bank++) {
      const value = source.matrices[bank]?.[row]?.[column];
      if (value === undefined) throw new Error("Native copy source matrix storage is too small");
      target.matrices[bank][row][column] = value;
    }
  target.pendingFrames = source.pendingFrames; target.flags[0] = source.flags[0]; target.flags[1] = source.flags[1];
  return 0;
}

export function nativeSoundConnectionGraphGain(settings: NativeSoundConnectionSettings): number {
  const bytes = new ArrayBuffer(4), view = new DataView(bytes);
  view.setUint32(0, settings.graphGainBits, true); return view.getFloat32(0, true);
}

const floatStorage = new DataView(new ArrayBuffer(4));
const floatValue = (bits: number): number => { floatStorage.setUint32(0, bits, true); return floatStorage.getFloat32(0, true); };
const floatBits = (value: number): number => { floatStorage.setFloat32(0, value, true); return floatStorage.getUint32(0, true); };
const floatNaN = (value: number): boolean => (value & 0x7fffffff) > 0x7f800000;
function floatOperation(left: number, right: number, operation: "add" | "sub" | "mul"): number {
  if (floatNaN(left)) return (left | 0x400000) >>> 0;
  if (floatNaN(right)) return (right | 0x400000) >>> 0;
  const a = floatValue(left), b = floatValue(right);
  const result = operation === "add" ? a + b : operation === "sub" ? a - b : a * b;
  return Number.isNaN(result) ? 0xffc00000 : floatBits(result);
}

/** Original16EEBC0. Recalculate matrix bank2 from target bank0 and current
 * bank1. The specialized 2/6/8-column loops sum each row before the total;
 * other shapes accumulate each cell. A small/unordered total retains the
 * previous pending count, including when recalculating an existing ramp. */
export function updateNativeSoundConnectionRamp(settings: NativeSoundConnectionSettings): 0 {
  let total = 0;
  const specialized = [2, 6, 8].includes(settings.columns);
  for (let row = 0; row < settings.rows; row++) {
    const magnitudes: number[] = [];
    for (let column = 0; column < settings.columns; column++) {
      const target = settings.matrices[0][row][column], current = settings.matrices[1][row][column];
      const product = specialized ? floatOperation(settings.scalarBits, target, "mul") : floatOperation(target, settings.scalarBits, "mul");
      const step = floatOperation(floatOperation(product, current, "sub"), 0x3c800000, "mul");
      settings.matrices[2][row][column] = step;
      const magnitude = step & 0x7fffffff;
      if (specialized) magnitudes.push(magnitude);
      else total = floatOperation(total, magnitude, "add");
    }
    if (specialized) {
      let sum = settings.columns === 2 ? floatOperation(magnitudes[0], magnitudes[1], "add") : floatOperation(magnitudes[1], magnitudes[0], "add");
      for (let column = 2; column < settings.columns; column++) sum = floatOperation(sum, magnitudes[column], "add");
      total = floatOperation(total, sum, "add");
    }
  }
  if (floatValue(total) >= floatValue(0x3727c5ac)) settings.pendingFrames = 64;
  return 0;
}

/** Original16EF450. MAXSS(-1), MINSS(1000), then UCOMISS against the
 * cached scalar. Equal and unordered comparisons leave every field intact. */
export function setNativeSoundConnectionGain(settings: NativeSoundConnectionSettings, gainBits: number): 0 {
  gainBits >>>= 0;
  if (!(floatValue(gainBits) > -1)) gainBits = 0xbf800000;
  if (!(floatValue(gainBits) < 1000)) gainBits = 0x447a0000;
  if (floatValue(gainBits) === floatValue(settings.scalarBits) || floatNaN(settings.scalarBits)) return 0;
  settings.scalarBits = gainBits;
  return updateNativeSoundConnectionRamp(settings);
}
