import type { NativeSoundWordView } from "./characterSpineSoundChannelAttributes";
import type { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands";
import { startNativeSoundOnChannel } from "./characterSpineSoundChannelStartSound.ts";
import type { NativeSoundStartChannel, NativeSoundStartSound, NativeSoundStartSoundDispatch } from "./characterSpineSoundChannelStartSound";

const read = (view: NativeSoundWordView, byteOffset: number): number => {
  const value = view.words[view.offset + byteOffset / 4];
  if (value === undefined) throw new Error("Missing original attach field storage");
  return value >>> 0;
};
const write = (view: NativeSoundWordView, byteOffset: number, value: number): void => {
  read(view, byteOffset); view.words[view.offset + byteOffset / 4] = value >>> 0;
};
export interface NativeSoundAttachSendEntry {
  /** Words00..14, excluding the pointer at18 and trailing untouched word24. */
  words: number[];
  connection: number | null;
  value20: number;
}
export interface NativeSoundAttachSendGroup {
  /** Group28 and group30 are distinct pointers in the original layout. */
  value28Present: boolean;
  entries: NativeSoundAttachSendEntry[] | null;
}
export interface NativeSoundAttachDynamicSend extends NativeSoundAttachSendGroup { next: NativeSoundAttachDynamicSend }
export interface NativeSoundAttachSound {
  id: number;
  fields: NativeSoundWordView;
  dataD0Present: boolean;
  parentC0: NativeSoundAttachSound | null;
  children: (NativeSoundAttachSound | null)[];
}
export interface NativeSoundAttachBackend {
  id: number;
  flags: number;
  value18: number;
  sound: NativeSoundAttachSound | null;
  dsp: number | null;
  channel: NativeSoundAttachChannel | null;
  mode: number;
  value60: number;
  value64: number;
  value5c: number;
  value68: number;
  value74: number;
  position: number;
  owner: { count: number } | null;
  virtualDsp: number | null;
}
export interface NativeSoundAttachChannel {
  id: number;
  /** Shared scalar field storage. Pointer fields are separate live references. */
  fields: NativeSoundWordView;
  syncCursor: number | null;
  groupId: number | null;
  backendCount: number;
  slots: (NativeSoundAttachBackend | null)[];
  system: {
    defaultGroupId: number;
    outputMode: number;
    clockLow: number;
    clockHigh: number;
    sends: NativeSoundAttachSendGroup[];
    master: NativeSoundAttachSendGroup;
    dynamicHead: NativeSoundAttachDynamicSend;
  } | null;
}

/** Original16E4C50. Initialization also resets the send scalar packet, unlike
 *16E4CF0's pointer-only stop cleanup. Missing storage returns37. */
export function initializeNativeSoundSend(group: NativeSoundAttachSendGroup, slot: number, channelIndex: number, paddingWord: number): number {
  if (!group.entries) return 37;
  const entry = group.entries[channelIndex | 0];
  if (!entry || entry.words.length !== 6) throw new Error("Missing original send initialization entry");
  // The original stack packet leaves byte0C..0F untouched, then copies it.
  for (let index = 0; index < 6; index++) entry.words[index] = index === 2 ? (16 << (slot & 31)) >>> 0 : index === 3 ? paddingWord >>> 0 : 0;
  entry.value20 = 0; entry.connection = null;
  return 0;
}

/** Original174FDC0. Keep the referenced sound and pool owner live. */
export function prepareNativeSoundBackend(backend: NativeSoundAttachBackend): 0 {
  backend.position = 0;
  if (backend.sound) write(backend.sound.fields, 0x50, read(backend.sound.fields, 0x50) & ~0x800);
  if (backend.owner) backend.owner.count = (backend.owner.count + 1) >>> 0;
  return 0;
}

/** Original1766420, composing the shared graph's16E20A0 and16DF540. The
 * source-to-group connection is resolved after queue pressure may drain. */
export function initializeNativeSoundVirtualBackend(backend: NativeSoundAttachBackend,
  graph: CharacterSpineSoundGraphCommands, groupDsp: (groupId: number) => number): number {
  prepareNativeSoundBackend(backend);
  if (backend.virtualDsp !== null) {
    const result = graph.enqueueConnection(backend.virtualDsp, null, null);
    if (result) return result;
    const channel = backend.channel, source = backend.virtualDsp;
    if (!channel || channel.groupId === null) throw new Error("Original virtual source needs its channel group");
    return graph.enqueueConnect(groupDsp(channel.groupId), source, false).result;
  }
  return 0;
}

/** Original1750E40 (virtual table50). */
export function startNativeSoundVirtualBackend(backend: { flags: number }): 0 {
  backend.flags = ((backend.flags & ~0x90) | 0x40) >>> 0;
  return 0;
}

/** Original16EA420. Clear channel400 only after every current backend starts. */
export function startNativeSoundChannel(channel: NativeSoundAttachChannel, startBackend: (index: number) => number): number {
  if (!channel.slots[0]) return 36;
  for (let index = 0; index < channel.backendCount; index++) {
    const result = startBackend(index); if (result) return result;
  }
  write(channel.fields, 0x114, read(channel.fields, 0x114) & ~0x400);
  return 0;
}

/** Original16E5B90. Copy original sound words without converting their meaning
 * into guessed defaults. Caller binds backend48 to the actual initialized type. */
export function attachNativeSoundChannelCore(channel: NativeSoundAttachChannel, sound: NativeSoundAttachSound, reset: number,
  dispatch: { sendPaddingWord: number; querySound(sound: NativeSoundAttachSound): number; initializeBackend(index: number): number }): number {
  if (read(sound.fields, 0xb8) && (!read(sound.fields, 0x3c) || !sound.dataD0Present)) return 75;
  const fields = channel.fields;
  if (reset & 0xff) {
    channel.syncCursor = null;
    const system = channel.system;
    if (system) { channel.groupId = system.defaultGroupId; write(fields, 0x190, system.outputMode); }
    write(fields, 0x114, read(fields, 0x114) & 0xfffffdb4);
    for (let offset = 0x1c0; offset < 0x200; offset += 4) write(fields, offset, 0x3f800000);
    for (const offset of [0x160, 0x170, 0x174, 0x178, 0x17c]) write(fields, offset, 0);
    write(fields, 0x180, 0x3f800000);
    write(fields, 0x16c, system?.clockHigh ?? 0); write(fields, 0x168, system?.clockLow ?? 0);
    write(fields, 0x114, read(fields, 0x114) & ~0x10);
    for (const offset of [0x20c, 0x238, 0x210]) write(fields, offset, 0x3f800000);
    write(fields, 0x254, 0); write(fields, 0x208, 0x3f800000);
    write(fields, 0x230, read(sound.fields, 0x84)); write(fields, 0x234, read(sound.fields, 0x88)); write(fields, 0x22c, 0);
    for (const [target, source] of [[0x23c, 0x8c], [0x240, 0x90], [0x244, 0x94]]) write(fields, target, read(sound.fields, source));
    write(fields, 0x248, 0); write(fields, 0x24c, 0); write(fields, 0x250, 0x3f800000);
    const low = read(sound.fields, 0x98), high = read(sound.fields, 0x9c);
    write(fields, 0x278, low); write(fields, 0x27c, high); write(fields, 0x280, read(sound.fields, 0xa0));
    write(fields, 0x288, 0x3f800000); write(fields, 0x28c, 0x3f800000);
    if (system) {
      for (let index = 0; index < 4; index++) initializeNativeSoundSend(channel.system!.sends[index], index, read(fields, 0x68), dispatch.sendPaddingWord);
      if (channel.system!.master.value28Present) initializeNativeSoundSend(channel.system!.master, 0, read(fields, 0x68), dispatch.sendPaddingWord);
      let group = channel.system!.dynamicHead.next;
      while (group !== channel.system!.dynamicHead) {
        if (group.value28Present) initializeNativeSoundSend(group, 0, read(fields, 0x68), dispatch.sendPaddingWord);
        group = group.next;
      }
    }
  }
  const backend = (index: number) => {
    const value = channel.slots[index]; if (!value) throw new Error("Original backend disappeared during attachment"); return value;
  };
  for (let index = 0; index < channel.backendCount; index++) {
    if (!channel.slots[index]) return 36;
    const selected = dispatch.querySound(sound) & 0xff ? sound : channel.backendCount > 1 ? sound.children[index] : sound;
    if (selected === undefined) throw new Error("Missing original sound child pointer storage");
    backend(index).sound = selected; backend(index).value18 = index; backend(index).dsp = null;
    backend(index).mode = read(sound.fields, 0x2c);
    backend(index).value60 = read(sound.fields, 0x44); backend(index).value64 = read(sound.fields, 0x48);
    backend(index).value5c = read(sound.fields, 0x4c); backend(index).value68 = read(sound.fields, 0x3c);
    backend(index).channel = channel; backend(index).value74 = 0;
    const result = dispatch.initializeBackend(index); if (result) return result;
    write(sound.fields, 0x50, read(sound.fields, 0x50) | 4);
    if (sound.parentC0) write(sound.parentC0.fields, 0x50, read(sound.parentC0.fields, 0x50) | 4);
  }
  return 0;
}

/** Bind the outer16E7640 operation to the existing core16E5B90 and start16EA420
 * on the same mutable channel and backend slots. Other original callees stay
 * required bindings until their complete shared lifecycle is available. */
export function startNativeSoundWithAttachedBackends(channel: NativeSoundAttachChannel, sound: (NativeSoundAttachSound & NativeSoundStartSound) | null,
  options: { paused: number; reset: number; silent: number; modeScratch: { value: number } },
  dispatch: Omit<NativeSoundStartSoundDispatch, "attachCore" | "start"> & {
    sendPaddingWord: number;
    querySound(sound: NativeSoundAttachSound): number;
    initializeBackend(index: number): number;
    startBackend(index: number): number;
    startSystem(): NativeSoundStartChannel["system"];
    links: NativeSoundStartChannel["links"];
  }): number {
  const state: NativeSoundStartChannel = {
    fields: channel.fields,
    get firstBackendPresent() { return channel.slots[0] != null; },
    get system() { return dispatch.startSystem(); },
    get syncCursor() { return channel.syncCursor; }, set syncCursor(value) { channel.syncCursor = value; },
    links: dispatch.links,
  };
  return startNativeSoundOnChannel(state, sound, options.paused, options.reset, options.silent, options.modeScratch, {
    pause: value => dispatch.pause(value), initializeDefaults: () => dispatch.initializeDefaults(),
    seek: (position, unit) => dispatch.seek(position, unit),
    lockResources: () => dispatch.lockResources(), unlockResources: () => dispatch.unlockResources(),
    queryMode: (value, output) => dispatch.queryMode(value, output),
    attributes: (position, velocity) => dispatch.attributes(position, velocity), mute: value => dispatch.mute(value),
    attachCore(value, reset) {
      if (!sound || value !== sound) throw new Error("Original start/attach source identity changed");
      return attachNativeSoundChannelCore(channel, sound, reset, dispatch);
    },
    start: () => startNativeSoundChannel(channel, index => dispatch.startBackend(index)),
  });
}
