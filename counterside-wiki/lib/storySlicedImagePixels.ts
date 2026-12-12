/** Preserve unassociated atlas RGBA before bilinear sampling. Decoding through
 * an HTML image/canvas loses RGB information at translucent texels. Our source
 * extractor emits only noninterlaced RGBA8 PNGs. No general image decoder. */
export async function decodeStorySlicedPng(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 33 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a) {
    throw new Error("Invalid story slice PNG signature");
  }
  let width = 0, height = 0;
  const parts: ArrayBuffer[] = [];
  for (let at = 8; at + 12 <= bytes.length;) {
    const length = view.getUint32(at), start = at + 8, end = start + length;
    if (end + 4 > bytes.length) throw new Error("Invalid story slice PNG chunk");
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (type === "IHDR") {
      width = view.getUint32(start); height = view.getUint32(start + 4);
      if (length !== 13 || bytes[start + 8] !== 8 || bytes[start + 9] !== 6 ||
          bytes[start + 10] || bytes[start + 11] || bytes[start + 12]) {
        throw new Error("Expected noninterlaced story RGBA8 PNG");
      }
    } else if (type === "IDAT") parts.push(new Uint8Array(bytes.subarray(start, end)).buffer);
    else if (type === "IEND") break;
    at = end + 4;
  }
  if (!width || !height || width > 16384 || height > 16384 || !parts.length) {
    throw new Error("Invalid story slice PNG dimensions");
  }
  const stream = new Blob(parts).stream().pipeThrough(new DecompressionStream("deflate"));
  const raw = new Uint8Array(await new Response(stream).arrayBuffer()), stride = width * 4;
  if (raw.length !== (stride + 1) * height) throw new Error("Invalid story slice PNG stream");
  const rgba = new Uint8ClampedArray(stride * height);
  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  let input = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[input++];
    if (filter > 4) throw new Error("Invalid story slice PNG filter");
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x, a = x >= 4 ? rgba[at - 4] : 0;
      const b = y ? rgba[at - stride] : 0, c = y && x >= 4 ? rgba[at - stride - 4] : 0;
      const prediction = filter === 0 ? 0 : filter === 1 ? a : filter === 2 ? b :
        filter === 3 ? Math.floor((a + b) / 2) : paeth(a, b, c);
      rgba[at] = (raw[input++] + prediction) & 255;
    }
  }
  return { width, height, rgba };
}
