const f = Math.fround;
const storage = new DataView(new ArrayBuffer(4));
function fromBits(bits: number): number { storage.setUint32(0, bits, true); return storage.getFloat32(0, true); }
function toBits(value: number): number { storage.setFloat32(0, value, true); return storage.getUint32(0, true); }

export interface NativeSoundParameterNode {
  id: number;
  dispatchRva: number;
  callbackRva: number | null;
  owner: number | null;
  /** Ten uint32 words at DSP+1E0..204. Words4/9 contain the byte switches. */
  values: number[];
  sizes: number[];
  cursors: number[];
  lengths: number[];
  buffers: (string | null)[];
}
export interface NativeSoundParameterState { rate: number; nodes: NativeSoundParameterNode[] }

/** Original IT Echo1710E20. Writes precede queue-pressure draining; invalid
 * indices still return0 but do not queue. The public wrapper always queues. */
export function setNativeSoundParameter(node: NativeSoundParameterNode, index: number, valueBits: number): boolean {
  if (node.dispatchRva !== 0x1710e20) throw new Error("Native DSP parameter setter is not implemented");
  index |= 0;
  if (index < 0 || index > 4) return false;
  const value = fromBits(valueBits);
  if (index < 2) node.values[index + 5] = toBits(f(value * f(0.01)));
  else if (index < 4) node.values[index + 5] = valueBits >>> 0;
  else node.values[9] = ((node.values[9] & 0xffffff00) | (value >= 0.5 ? 1 : 0)) >>> 0;
  return true;
}

/** Original1710F50 ->1710F70. This callback derives the DSP from the address
 * of its owner slot and neither reads nor overwrites the slot's pointer. */
export function applyNativeSoundParameters(state: NativeSoundParameterState, node: NativeSoundParameterNode): void {
  if (node.callbackRva === null || node.callbackRva === 0x523a0) return;
  if (node.callbackRva !== 0x1710f50) throw new Error("Native DSP parameter callback is not implemented");
  const dirty = [false, false];
  for (let i = 0; i < 4; i++) {
    const pending = fromBits(node.values[i + 5]), active = fromBits(node.values[i]);
    // UCOMISS/JE takes the equal branch for unordered operands as well.
    if (pending === active || Number.isNaN(pending) || Number.isNaN(active)) continue;
    node.values[i] = node.values[i + 5];
    if (i >= 2) dirty[i - 2] = true;
  }
  node.values[4] = ((node.values[4] & 0xffffff00) | (node.values[9] & 255)) >>> 0;
  let allocated = false;
  for (let i = 0; i < 2; i++) {
    if (!dirty[i] && node.buffers[i] !== null) continue;
    const product = f(f(state.rate) * fromBits(node.values[i + 2]));
    const converted = Number.isFinite(product) && product >= -2147483648 && product < 2147483648 ? Math.trunc(product) : -2147483648;
    const length = Math.trunc(converted / 1000), size = length * 4;
    // Actual heap failure and invalid/unbounded allocations require a separate
    // allocator result. Do not silently invent a successful native allocation.
    if (size < 0 || size > 16 * 1024 * 1024) throw new Error("Native IT Echo allocation is outside the verified range");
    node.lengths[i] = length; node.sizes[i] = size;
    node.buffers[i] = "00".repeat(size);
    allocated = true;
  }
  if (allocated) {
    node.cursors.fill(0);
    for (let i = 0; i < 2; i++) if (node.buffers[i] !== null) node.buffers[i] = "00".repeat(node.sizes[i]);
  }
}
