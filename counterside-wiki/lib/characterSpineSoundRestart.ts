export interface NativeSoundRestartBackend {
  kind: "real" | "virtual";
  mode: number;
  flags: number;
  position: number;
  loopCount: number;
  loopStart: number;
  loopLength: number;
  sound: { resource: string } | null;
  dsp: { address: string; flags: number } | null;
  primaryFlags: number;
  pcm: { flags: number; pendingPosition: number; position: number } | null;
  auxiliaryFlags: number | null;
  adpcm: { flags: number; position: number; loopCount: number; generation: number; groupLoopCount: number; groupGeneration: number } | null;
}
export interface NativeSoundRestartChannel {
  matrix: string;
  flags: number;
  backend: NativeSoundRestartBackend | null;
}

/** Sample-unit2 branch of virtual174FE70 / real17675F0. A real getter can
 * update backend+54 while reading the decoder; a failed getter writes nothing. */
export function readNativeSoundRestartPosition(backend: NativeSoundRestartBackend): number | null {
  if (backend.kind === "virtual") return backend.sound ? backend.position : null;
  if (backend.adpcm) backend.position = backend.adpcm.position;
  else if (backend.sound && backend.pcm)
    backend.position = backend.pcm.pendingPosition === 0xffffffff ? backend.pcm.position : backend.pcm.pendingPosition;
  else if (backend.auxiliaryFlags === null) return null;
  return backend.position;
}

function paused(backend: NativeSoundRestartBackend): boolean {
  if (backend.kind === "real") {
    if (!(backend.primaryFlags & 2)) return true;
    if (backend.sound && backend.pcm && !(backend.pcm.flags & 2)) return true;
    if (backend.auxiliaryFlags !== null && !(backend.auxiliaryFlags & 2)) return true;
    if (backend.adpcm && !(backend.adpcm.flags & 2)) return true;
    if (backend.dsp && !(backend.dsp.flags & 2)) return true;
  }
  return !!(backend.flags & 0x20);
}

/** Original16E6A50's64-byte restart packet. Preserve untouched fields/padding,
 * including values left by absent backends or failed position reads. The caller
 * owns this packet and applies16E8210 plus the separate pause/group operations. */
export function saveNativeSoundRestart(channel: NativeSoundRestartChannel, packet: Uint8Array): 0 {
  if (packet.length !== 64) throw new Error("Native sound restart packet must have64 bytes");
  const view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength);
  const pointer = (offset: number, value: string) => view.setBigUint64(offset, BigInt(`0x${value}`), true);
  pointer(0, channel.matrix); pointer(0x18, "0"); pointer(0x20, "0");
  const backend = channel.backend;
  if (backend) {
    view.setUint32(0x38, backend.mode, true);
    const position = readNativeSoundRestartPosition(backend);
    if (position !== null) view.setUint32(8, position, true);
    if (backend.sound) {
      view.setUint32(0xc, backend.loopStart, true);
      view.setUint32(0x10, (backend.loopStart + backend.loopLength - 1) >>> 0, true);
      pointer(0x18, backend.sound.resource);
    }
    if (view.getBigUint64(0x18, true) === BigInt(0)) pointer(0x20, backend.dsp?.address ?? "0");
    const adpcm = backend.kind === "real" ? backend.adpcm : null;
    const loopCount = adpcm ? (adpcm.groupGeneration > adpcm.generation ? adpcm.groupLoopCount : adpcm.loopCount) : backend.loopCount;
    view.setUint32(0x28, loopCount, true);
  }
  packet[0x2c] = (channel.flags >>> 1) & 1;
  if (backend) packet[0x2d] = (channel.flags & 1) || ((channel.flags & 0x200) && paused(backend) ? 1 : 0);
  return 0;
}
