import type { NativeSoundConfigureResource, NativeSoundSourceConfigureDispatch } from "./characterSpineSoundSourceConfigure";

/** Byte-addressed resource250 entry. Offsets may be unaligned in the original. */
export interface NativeSoundResourceHeader { id: number; bytes: DataView }
export interface NativeSoundResourceMetadataPointer { header: NativeSoundResourceHeader; offset: number }
export interface NativeSoundResourceMetadataTable {
  /** The native signed index is relative to this pointer, not necessarily0. */
  headers: NativeSoundResourceHeader[];
  baseIndex: number;
}

export interface NativeSoundResourceMetadata extends NativeSoundResourceMetadataTable {
  fields: DataView;
  lastHeader: NativeSoundResourceHeader | null;
  /** Raw resource278 name-offset table and strings, if present. */
  names: { bytes: DataView; baseOffset: number } | null;
  nameIndices: { values: number[]; baseIndex: number } | null;
  has208: boolean;
}

/** Both inline resource callbacks used by176A150. The caller's decoder buffer
 * must include the original full130-byte metadata record, even on failure33. */
export function bindNativeSoundResourceMetadata(resolveResource: (resource: NativeSoundConfigureResource) => NativeSoundResourceMetadata):
  Pick<NativeSoundSourceConfigureDispatch, "readResource" | "readFormat"> {
  return { ...bindNativeSoundResourceFormat(resolveResource), readResource(resource, index, buffer) {
    const { words, offset } = buffer.fields;
    if (words.length < offset + 0x130 / 4) throw new Error("Original resource metadata requires a130-byte decoder buffer");
    const output = new DataView(new ArrayBuffer(0x130));
    const result = readNativeSoundResourceMetadata(resolveResource(resource), index, output, 0);
    for (let i = 0; i < 0x130 / 4; i++) words[offset + i] = output.getUint32(i * 4, true);
    return result;
  } };
}

/** Original172A4F0 ->172A510..172ABC6, including16F8A60 bounded byte copy.
 * The complete output is130 bytes. The fourth direct-body argument suppresses
 * compressed byte-length calculation; resourceE0 always passes0. */
export function readNativeSoundResourceMetadata(resource: NativeSoundResourceMetadata, index: number, output: DataView, skipDataLength = 0): number {
  index |= 0;
  const header = resource.headers[resource.baseIndex + index];
  if (!header) throw new Error("Missing original resource250 entry");
  const low = header.bytes.getUint32(0, true), high = header.bytes.getUint32(4, true), frequencyIndex = (low >>> 1) & 15;
  const channelsIndex = (low >>> 5) & 3, frames = high >>> 2;
  const currentOffset = (((low >>> 7) | ((high & 3) << 25)) * 32 + resource.fields.getUint32(0x188, true)) >>> 0;
  new Uint8Array(output.buffer, output.byteOffset, 0x130).fill(0);
  const put = (offset: number, value: number) => output.setUint32(offset, value >>> 0, true);
  const get = (offset: number) => output.getUint32(offset, true);
  const field = (offset: number) => resource.fields.getUint32(offset, true);
  put(0x120, 0x40);
  if ((field(0x1d0) & 0x8000000) === 0 && resource.names !== null && field(0x221) !== 0) {
    const nameIndex = resource.nameIndices === null ? index : resource.nameIndices.values[resource.nameIndices.baseIndex + index];
    if (nameIndex === undefined) throw new Error("Missing original resource290 name index");
    const start = resource.names.baseOffset + resource.names.bytes.getUint32(resource.names.baseOffset + (nameIndex | 0) * 4, true);
    for (let i = 0; i < 0x100; i++) {
      const byte = resource.names.bytes.getUint8(start + i); output.setUint8(i, byte);
      if (byte === 0) break;
    }
  }
  put(0x104, [1, 2, 6, 8][channelsIndex]);
  if (frequencyIndex > 10) return 33;
  put(0x108, [4000, 8000, 11000, 12000, 16000, 22050, 24000, 32000, 44100, 48000, 96000][frequencyIndex]);
  let cursor = 0;
  if ((low & 1) !== 0) {
    cursor = 8;
    for (;;) {
      const word = header.bytes.getUint32(cursor, true), type = word >>> 25, size = (word >>> 1) & 0xffffff;
      if (type === 0) put(0x110, header.bytes.getUint32(cursor + 4, true));
      else if (type === 1) put(0x104, header.bytes.getUint8(cursor + 4));
      else if (type === 2) put(0x108, header.bytes.getUint32(cursor + 4, true));
      else if (type === 3) {
        const start = header.bytes.getInt32(cursor + 4, true);
        put(0x118, start); put(0x11c, header.bytes.getUint32(cursor + 8, true));
        if ((field(0x28c) & 0x200) !== 0 && field(0x229) === 11) put(0x118, Math.trunc(start / 576) * 576);
      } else if (type === 8) {
        const mode = header.bytes.getInt8(cursor + 4);
        put(0x124, mode === 0 ? 0x10000000 : mode === 1 ? 0x20000000 : mode === 2 ? 0x40000000 : 0);
      }
      cursor = (cursor + 4 + size) | 0;
      if ((word & 1) === 0) break;
    }
  }
  // Original overwrites even a type0 metadata frame count with the base header.
  put(0x110, frames);
  if ((skipDataLength & 255) === 0) {
    const currentHeader = resource.headers[resource.baseIndex + index];
    const nextHeaderOffset = cursor === 0 ? 8 : cursor;
    const nextOffset = currentHeader === resource.lastHeader ? field(0x225)
      : ((currentHeader.bytes.getUint32(nextHeaderOffset, true) >>> 7) | ((currentHeader.bytes.getUint32(nextHeaderOffset + 4, true) & 3) << 25)) * 32;
    put(0x10c, nextOffset - currentOffset + field(0x188));
  }
  const codec = field(0x229), flags = field(0x28c), channels = get(0x104);
  let format = codec;
  switch (codec) {
    case 7: format = resource.fields.getUint8(0x1f8) !== 0 ? 7 : 2; break;
    case 8:
      if (resource.has208) { format = 2; put(0x114, Math.imul(channels, 56)); }
      break;
    case 10:
      if ((flags & 0x80) !== 0 || (((get(0x120) & 0x40) !== 0 || (flags & 0x40) !== 0) && (flags & 0x200) === 0)) format = 2;
      else { format = 10; put(0x120, get(0x120) | 0x200); }
      break;
    case 11: case 15:
      if ((flags & 0x280) === 0x200) put(0x120, get(0x120) | 0x200);
      else format = 2;
      break;
    case 12:
      if ((flags & 0x280) === 0x200) put(0x120, get(0x120) | 0x200);
      else format = 5;
      break;
    case 13: case 14: format = 2; break;
  }
  put(0x100, format);
  if (get(0x114) === 0) {
    if (format === 8 || format === 9) {
      const stride = (channels << 4) >>> 0;
      let size = 0;
      do { size = (size + stride) >>> 0; } while (size <= 0x4000);
      put(0x114, size - stride);
    } else if (format === 11) put(0x114, Math.imul(channels, 9) << 8);
    else if (format <= 15) {
      if (format >= 1 && format <= 5) put(0x114, Math.imul(channels, [0, 1, 2, 3, 4, 4][format]));
      else if (format === 6) put(0x114, Math.imul(channels, 8));
      else if (format === 7) put(0x114, Math.imul(channels, 36));
      else if ([10, 12, 13, 15].includes(format)) put(0x114, 1);
    }
  }
  if ((get(0x118) | 0) >= (get(0x11c) | 0)) { put(0x118, 0); put(0x11c, frames - 1); }
  if (get(0x124) === 0) {
    if (channels === 4) put(0x124, 0x33);
    else if (channels === 6) put(0x124, 0x3f);
  }
  return 0;
}

/** Bind the actual packet parser to176A150's resource180 call. This caller
 * supplies a null length output; other callers use the parser directly. */
export function bindNativeSoundResourceFormat(resolveTable: (resource: NativeSoundConfigureResource) => NativeSoundResourceMetadataTable):
  Pick<NativeSoundSourceConfigureDispatch, "readFormat"> {
  return { readFormat(resource, index, output, zero) {
    if (zero !== 0) throw new Error("Source configuration requires the original null length output");
    const pointer: { value: NativeSoundResourceMetadataPointer | null } = { value: null };
    const result = findNativeSoundResourceFormat(resolveTable(resource), index, pointer, null);
    if (result === 0 && pointer.value !== null) {
      const { header, offset } = pointer.value;
      output.value = { id: header.id, fields: new DataView(header.bytes.buffer, header.bytes.byteOffset + offset, header.bytes.byteLength - offset) };
    }
    return result;
  } };
}

/** Original resource180 callback1729E90 ->1729EB0..1729F71.
 * Input is the resource's embedded+38 interface; table resolves resource250.
 * Failure25 preserves both caller outputs. No codec or packet data is invented. */
export function findNativeSoundResourceFormat(table: NativeSoundResourceMetadataTable, index: number,
  output: { value: NativeSoundResourceMetadataPointer | null }, length: { value: number } | null): number {
  const header = table.headers[table.baseIndex + (index | 0)];
  if (!header) throw new Error("Missing original resource250 entry");
  if ((header.bytes.getUint8(0) & 1) === 0) return 25;
  let offset = 8;
  for (;;) {
    const word = header.bytes.getUint32(offset, true), type = word >>> 25, size = (word >>> 1) & 0xffffff;
    if (type === 6 || type === 7 || type === 9 || type === 10 || type === 11) {
      output.value = { header, offset: offset + 4 };
      if (length !== null) length.value = size;
      return 0;
    }
    if ((word & 1) === 0) return 25;
    offset = (offset + 4 + size) | 0;
  }
}
