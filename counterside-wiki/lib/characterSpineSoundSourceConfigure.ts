import { initializeNativeSoundSourceContext } from "./characterSpineSoundSourceContext.ts";
import type { NativeSoundSourceContext } from "./characterSpineSoundSourceContext";
import type { NativeSoundWordView } from "./characterSpineSoundChannelAttributes";
import type { NativeSoundAttachSound } from "./characterSpineSoundChannelAttach";
import type { NativeSoundRealInitializeState, NativeSoundRealInitializeDispatch } from "./characterSpineSoundRealInitialize";

export interface NativeSoundConfigureResource {
  id: number;
  /** Includes the original unaligned uint32 at22D. */
  fields: DataView;
  resource1f0: NativeSoundConfigureResource | null;
}
export interface NativeSoundConfigureSound extends NativeSoundAttachSound {
  resource: NativeSoundConfigureResource | null;
  parentC0: NativeSoundConfigureSound | null;
  children: (NativeSoundConfigureSound | null)[];
  /** Each original D0 entry is8 bytes; its first signed int32 selects A8. */
  dataD0: NativeSoundWordView | null;
}
export interface NativeSoundConfigureBuffer { id: number; fields: NativeSoundWordView }
export interface NativeSoundConfigureDecoder {
  id: number;
  fields: NativeSoundWordView;
  buffer: NativeSoundConfigureBuffer | null;
  context: NativeSoundSourceContext | null;
}
export interface NativeSoundConfigureNode {
  id: number;
  fields: NativeSoundWordView;
  decoder: NativeSoundConfigureDecoder;
  group: NativeSoundWordView;
  context: NativeSoundSourceContext;
  childSound: NativeSoundConfigureSound | null;
}
export interface NativeSoundSourceConfigureState extends NativeSoundRealInitializeState { sound: NativeSoundConfigureSound | null }
export interface NativeSoundConfigurePacket { id: number; fields: DataView }
export interface NativeSoundSourceConfigureDispatch {
  node(id: number): NativeSoundConfigureNode;
  /** Calls resourceE0 with resource+38, index, buffer. Return is ignored. */
  readResource(resource: NativeSoundConfigureResource, index: number, buffer: NativeSoundConfigureBuffer): number;
  /** resource180 receives an explicitly zero-initialized pointer output. */
  readFormat(resource: NativeSoundConfigureResource, index: number, output: { value: NativeSoundConfigurePacket | null }, zero: number): number;
  /** Packet field is the1758A80 registry lookup key, not a sample count. */
  configureFormat(decoder: NativeSoundConfigureDecoder, value104: number, value108: number, setupKey: number,
    packet: NativeSoundConfigurePacket, byteOffset: number): number;
  groupFrequencyBits(): number;
  setOutputRate(node: NativeSoundConfigureNode, rate: number): number;
  configureChildren(node: NativeSoundConfigureNode, sound: NativeSoundConfigureSound): number;
}
const read = (view: NativeSoundWordView, offset: number): number => {
  const value = view.words[view.offset + offset / 4];
  if (value === undefined) throw new Error("Missing original source configuration field");
  return value >>> 0;
};
const write = (view: NativeSoundWordView, offset: number, value: number): void => {
  read(view, offset); view.words[view.offset + offset / 4] = value >>> 0;
};
const required = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error("Missing original source configuration pointer");
  return value;
};
const float = (bits: number): number => {
  const data = new DataView(new ArrayBuffer(4)); data.setUint32(0, bits, true); return data.getFloat32(0, true);
};
const cvtt = (bits: number): number => {
  const value = float(bits);
  return !Number.isFinite(value) || value < -2147483648 || value >= 2147483648 ? -2147483648 : Math.trunc(value);
};

/** Original176A150..176A5E7. Saved sound/resource/decoder remain distinct from
 * pointers reloaded after callbacks. Errors retain all earlier partial writes. */
export function configureNativeSoundSource(state: NativeSoundSourceConfigureState, node: NativeSoundConfigureNode,
  dispatch: NativeSoundSourceConfigureDispatch): number {
  let sound = required(state.sound);
  if (sound.dataD0 !== null) sound = required(sound.children[read(sound.dataD0, (state.value74 | 0) * 8) | 0]);
  let resource = sound.resource;
  const decoder = node.decoder;
  if (resource === null) resource = required(sound.parentC0).resource;
  if (resource === null) return 33;
  const resourceWord = (offset: number) => resource.fields.getUint32(offset, true);
  const buffer = decoder.buffer;
  write(decoder.fields, 0x1c0, resourceWord(0x1c0));
  write(decoder.fields, 0x1c4, Math.imul(read(node.fields, 0xdc), resourceWord(0x1c0)) * 2);
  if (buffer === null) return 33;
  dispatch.readResource(resource, read(sound.fields, 0xc8), buffer);
  write(decoder.fields, 0x198, resourceWord(0x198));
  write(node.fields, 0x4b4, 0xffffffff); write(node.group, 0x30, 0xffffffff);
  node.decoder.context = node.context;
  initializeNativeSoundSourceContext(node.context, state.managerId, read(sound.fields, 0x40), 0);
  write(node.fields, 0x4a4, 0);
  write(node.fields, 0x4a8, read(sound.fields, 0x230)); write(node.fields, 0x4ac, read(sound.fields, 0x234));
  const format = read(sound.fields, 0x24);
  if ((format === 0x14 || format === 0x10) && read(sound.fields, 0x28) === 7) {
    write(decoder.fields, 0x228, resourceWord(format === 0x14 ? 0x228 : 0x320));
    write(decoder.fields, 0x1a8, resourceWord(0x1a8));
  } else if (format === 8) {
    const type = read(sound.fields, 0x28);
    if (type === 11) {
      write(decoder.fields, 0x20c, Math.imul(read(required(decoder.buffer).fields, 0x104), 9) << 8);
    } else if (type === 7) {
      write(decoder.fields, 0x228, required(resource.resource1f0).fields.getUint32(0x228, true));
      write(decoder.fields, 0x1a8, Math.imul(read(required(decoder.buffer).fields, 0x104), 9) << 2);
    } else if (type === 15) {
      const output: { value: NativeSoundConfigurePacket | null } = { value: null };
      // Native decides this branch before resource180 can mutate the resource.
      const compact = resourceWord(0x22d) !== 0;
      let result = dispatch.readFormat(resource, read(sound.fields, 0xc8), output, 0); if (result) return result;
      const buffer = required(decoder.buffer), packet = required(output.value);
      result = dispatch.configureFormat(decoder, read(buffer.fields, 0x104), read(buffer.fields, 0x108),
        packet.fields.getUint32(compact ? 0 : 4, true), packet, compact ? 8 : 0x10);
      if (result) return result;
      write(decoder.fields, 0x23c, compact ? 2 : 4); write(decoder.fields, 0x240, compact ? 2 : 0x14);
    }
    dispatch.readResource(resource, read(sound.fields, 0xc8), required(decoder.buffer));
  } else if (read(sound.fields, 0x28) === 11) write(decoder.fields, 0x20c, resourceWord(0x20c));
  if (read(sound.fields, 0x28) === 2) {
    state.minimumBits = (state.maximumBits ^ 0x80000000) >>> 0;
    const doubled = (read(node.fields, 0x5d4) * 2) >>> 0;
    write(node.fields, 0x5e4, doubled); write(node.fields, 0x5dc, Math.imul(read(node.fields, 0x5e0), doubled));
  }
  write(node.fields, 0xdc, read(sound.fields, 0x60));
  let result = dispatch.setOutputRate(node, cvtt(dispatch.groupFrequencyBits())); if (result) return result;
  // Original18A9350 is100.0f (42C80000). comiss/jbe preserves unordered NaN.
  if (float(state.minimumBits) < 100) state.minimumBits = 0;
  const currentSound = required(state.sound);
  state.preferred = node.id; write(node.fields, 0x23c, read(currentSound.fields, 0x3c));
  const preferred = () => dispatch.node(required(state.preferred));
  write(preferred().fields, 0x18c, read(sound.fields, 0x68));
  write(preferred().fields, 0x240, state.value5c);
  for (const offset of [0x4b0, 0x1e4, 0x1e0]) write(preferred().fields, offset, 0);
  write(preferred().group, 0x1c, state.value60); write(preferred().group, 0x20, state.value64);
  write(preferred().group, 0x18, state.mode);
  for (const offset of [4, 0, 0xc, 8, 0x14, 0x10]) write(preferred().group, offset, 0);
  write(preferred().group, 0x28, 0xfffffffe);
  const liveSound = required(state.sound);
  if (liveSound.dataD0 !== null) {
    result = dispatch.configureChildren(preferred(), liveSound); if (result) return result;
    write(preferred().fields, 0x4c4, 0);
    write(preferred().fields, 0x4c8, read(required(state.sound).fields, 0xd8));
  }
  return 0;
}

export function bindNativeSoundSourceConfigure(state: NativeSoundSourceConfigureState, dispatch: NativeSoundSourceConfigureDispatch):
  Pick<NativeSoundRealInitializeDispatch, "configureSource"> {
  return { configureSource: id => configureNativeSoundSource(state, dispatch.node(id), dispatch) };
}

/** Original16E3E20, observed source vB8 in table18A7B80. This sets output rate
 * atA0; it is separate from the playback frequency setter1701E80. */
export function setNativeSoundSourceOutputRate(node: NativeSoundConfigureNode, rate: number): 0 {
  write(node.fields, 0xa0, rate); return 0;
}

/** Original16E3E30 simply binds the child sound pointer at138. */
export function setNativeSoundSourceChildSound(node: NativeSoundConfigureNode, sound: NativeSoundConfigureSound): 0 {
  node.childSound = sound; return 0;
}
