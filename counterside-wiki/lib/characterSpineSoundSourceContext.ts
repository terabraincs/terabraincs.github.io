/** Original source298 context. The manager pointer at1B0 is represented by
 * managerId; all other fields, including untouched padding, share these bytes. */
export interface NativeSoundSourceContext {
  bytes: Uint8Array;
  managerId: number | null;
}

/** Original16FB320..16FB3F2. Clears only the original ranges; this is not a
 * whole-context zero-fill. The embedded source view must retain its identity. */
export function initializeNativeSoundSourceContext(context: NativeSoundSourceContext, managerId: number | null,
  value24: number, value17c: number): 0 {
  const bytes = context.bytes;
  if (bytes.byteLength < 0x208) throw new Error("Missing original source context storage");
  const words = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const write = (offset: number, value: number) => words.setUint32(offset, value >>> 0, true);
  const clear64 = (offset: number) => { write(offset, 0); write(offset + 4, 0); };
  context.managerId = managerId;
  write(0x24, 0);
  for (const offset of [0x1a0, 0x38, 0x30, 0x18c, 0x1f8, 0x200, 0x170, 0x184]) clear64(offset);
  for (const offset of [0x180, 0x178, 0x1f0, 0x198]) write(offset, 0);
  clear64(0x168);
  write(0x17c, value17c);
  for (const offset of [0x24, 0x28, 0x2c]) write(offset, value24);
  write(0x1a8, 0); write(0x194, 0);
  bytes[0x44] = 0;
  bytes.fill(0, 0x45, 0x165); // Original memset(45,0,120);165..167 survive.
  for (let offset = 0x1b8; offset <= 0x1e8; offset += 8) clear64(offset);
  return 0;
}
