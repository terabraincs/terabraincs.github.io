export interface NativeSoundMatrixBuffer { id: number; words: number[] }
export interface NativeSoundMatrixPool {
  capacity: number;
  bytesPerEntry: number;
  records: { active: number; buffer: NativeSoundMatrixBuffer | null }[] | null;
}
export interface NativeSoundMatrixPoolAllocation {
  /** Original16EB2A0 request: capacity*16 bytes, line77, flags200000. */
  allocateRecords(bytes: number): NativeSoundMatrixPool["records"];
  /** Original16EB2A0 request: bytesPerEntry, line120, flags200000. Returned
   * storage belongs to the allocator. Only the reuse path explicitly zeroes. */
  allocateBuffer(bytes: number): NativeSoundMatrixBuffer | null;
}

/** Original1727770. A reusable populated slot takes precedence over an earlier
 * empty slot. Failed allocation leaves the caller's output pointer unchanged. */
export function acquireNativeSoundMatrix(pool: NativeSoundMatrixPool, output: { value: NativeSoundMatrixBuffer | null }, allocator: NativeSoundMatrixPoolAllocation): number {
  let empty = pool.capacity;
  if (pool.records === null) {
    pool.records = allocator.allocateRecords((pool.capacity << 4) >>> 0);
    if (pool.records === null) return 43;
  }
  const slot = (index: number) => { const record = pool.records![index]; if (!record) throw new Error("Missing native matrix pool record"); return record; };
  for (let i = 0; i < pool.capacity; i++) {
    const record = slot(i);
    if (!(record.active & 0xff) && record.buffer !== null) {
      if (pool.bytesPerEntry < 0 || pool.bytesPerEntry % 4 || record.buffer.words.length * 4 < pool.bytesPerEntry) throw new Error("Native matrix pool storage is unavailable");
      record.buffer.words.fill(0, 0, pool.bytesPerEntry / 4);
      record.active = 1; output.value = record.buffer; return 0;
    }
    if (record.buffer === null && i < empty) empty = i;
  }
  if (empty >= pool.capacity) return 33;
  const record = slot(empty);
  record.buffer = allocator.allocateBuffer(pool.bytesPerEntry >>> 0);
  if (record.buffer === null) return 43;
  record.active = 1; output.value = record.buffer; return 0;
}

/** Original17278B0. Release only the first matching pointer, including null.
 * The buffer remains attached to its slot for later clearing and reuse. */
export function releaseNativeSoundMatrix(pool: NativeSoundMatrixPool, buffer: NativeSoundMatrixBuffer | null): 0 {
  if (pool.records !== null) for (let i = 0; i < pool.capacity; i++) {
    const record = pool.records[i]; if (!record) throw new Error("Missing native matrix pool record");
    if (record.buffer === buffer || record.buffer?.id === buffer?.id) { record.active = 0; break; }
  }
  return 0;
}
