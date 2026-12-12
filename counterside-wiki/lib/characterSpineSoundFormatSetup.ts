import type { NativeSoundConfigureDecoder, NativeSoundConfigurePacket, NativeSoundSourceConfigureDispatch } from "./characterSpineSoundSourceConfigure";

/** Shared byte-addressed allocations. Addresses may be logical browser heap
 * addresses; their16-byte alignment and alias relationships must be preserved. */
export interface NativeSoundFormatSetupMemory {
  read32(address: number): number;
  write32(address: number, value: number): void;
  readPointer(address: number): number;
  writePointer(address: number, value: number): void;
  zero(address: number, byteLength: number): void;
}
export interface NativeSoundFormatSetupState {
  memory: NativeSoundFormatSetupMemory;
  rootAddress: number;
  registryHead: number;
  lock(manager: number): void;
  unlock(manager: number): void;
}

/** Original177C150. Setup pointer comes from the context's current owner+20. */
export function resetNativeSoundFormatContext(memory: NativeSoundFormatSetupMemory, context: number): number {
  if (!context) return -1;
  const owner = memory.readPointer(context);
  if (!owner) return -1;
  const setup = memory.readPointer(owner + 0x20);
  if (!setup) return -1;
  for (const offset of [0x18, 0x30, 0x38, 0x40]) {
    memory.write32(context + offset, 0xffffffff); memory.write32(context + offset + 4, 0xffffffff);
  }
  memory.write32(context + 0x24, 0);
  memory.write32(context + 0x20, (memory.read32(setup + 4) | 0) >> 1);
  return 0;
}

/** Original1758A80..1758C1E. The fourth argument is a registry lookup key,
 * despite earlier port-only callers naming the packet field "count". */
export function configureNativeSoundFormat(state: NativeSoundFormatSetupState, decoder: number,
  channels: number, rate: number, setupKey: number, packet: number): number {
  const m = state.memory;
  channels |= 0; rate >>>= 0; setupKey >>>= 0;
  m.writePointer(decoder + 0x248, packet);
  m.write32(decoder + 0x228, 0); m.write32(decoder + 0x22c, setupKey);
  m.write32(decoder + 0x1f8, rate); m.write32(decoder + 0x1f0, 0); m.write32(decoder + 0x1f4, channels);
  const manager = m.readPointer(state.rootAddress + 0x48);
  state.lock(manager);
  let entry = m.readPointer(state.registryHead), found = false;
  while (entry !== state.registryHead) {
    if (m.read32(entry + 0x18) === setupKey) { found = true; break; }
    entry = m.readPointer(entry);
  }
  state.unlock(manager);
  if (!found) return 33;
  const setup = m.readPointer(entry + 0x20), context = m.readPointer(decoder + 0x218);
  m.writePointer(decoder + 0x230, setup);
  m.write32(decoder + 0x238, m.read32(entry + 0x30));
  m.writePointer(decoder + 0x210, m.readPointer(entry + 0x20));
  const firstArray = context + 0x48;
  m.writePointer(context + 0x10, firstArray);
  const secondArray = firstArray + channels * 8;
  let data = Math.floor((secondArray + channels * 8 + 15) / 16) * 16;
  m.writePointer(context + 8, secondArray);
  for (let i = 0; i < channels; i++) {
    m.writePointer(m.readPointer(context + 0x10) + i * 8, data); data += 0x800;
    m.writePointer(m.readPointer(context + 8) + i * 8, data); data += 0x1000;
  }
  m.writePointer(decoder + 0x218, context); m.writePointer(context, decoder + 0x1f0);
  resetNativeSoundFormatContext(m, m.readPointer(decoder + 0x218)); // Return ignored by1758A80.
  for (let i = 0; i < channels; i++) {
    const first = m.readPointer(m.readPointer(decoder + 0x218) + 0x10);
    m.zero(m.readPointer(first + i * 8), 0x800);
    const second = m.readPointer(m.readPointer(decoder + 0x218) + 8);
    m.zero(m.readPointer(second + i * 8), 0x1000);
  }
  return 0;
}

/** Bind the verified body to a caller-owned shared heap without making up
 * missing registry entries, setup resources or decoder allocations. */
export function bindNativeSoundFormatSetup(state: NativeSoundFormatSetupState,
  decoderAddress: (decoder: NativeSoundConfigureDecoder) => number,
  packetAddress: (packet: NativeSoundConfigurePacket, byteOffset: number) => number): Pick<NativeSoundSourceConfigureDispatch, "configureFormat"> {
  return { configureFormat(decoder, channels, rate, key, packet, byteOffset) {
    return configureNativeSoundFormat(state, decoderAddress(decoder), channels, rate, key, packetAddress(packet, byteOffset));
  } };
}
