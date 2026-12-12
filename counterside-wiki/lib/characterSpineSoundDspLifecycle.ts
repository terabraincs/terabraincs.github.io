import type { NativeSoundPriorityLink } from "./characterSpineSoundChannelPriority";
import { CharacterSpineSoundGraphCommands } from "./characterSpineSoundGraphCommands.ts";
import type { NativeSoundDisconnectState } from "./characterSpineSoundGraphCommands";
import type { NativeSoundDspReleaseNode } from "./characterSpineSoundDspRelease";

export interface NativeSoundDspChannel {
  id: number;
  /** Intrusive channel08 link; its owner field is not used by16DCB40. */
  link: number;
  firstBackend: { dsp: number | null } | null;
  dsp188: number | null;
}
export interface NativeSoundDspChannelRegistry {
  head: number;
  links: NativeSoundPriorityLink[];
  channels: NativeSoundDspChannel[];
}
export interface NativeSoundDspChannelRemovalDispatch {
  stopChannel(channel: NativeSoundDspChannel): number;
  readFirstInput(node: number, output: { value: number | null }): number;
  detach(node: number): number;
}

/** Original16E6BE0. A missing backend writes null before returning36. */
export function readNativeSoundChannelDsp(channel: NativeSoundDspChannel, output: { value: number | null } | null): number {
  if (!output) return 37;
  const backend = channel.firstBackend;
  output.value = backend?.dsp ?? null;
  return backend ? 0 : 36;
}

/** Original16DCB40. Save the next channel before stopping the current one.
 * Read the next DSP before comparing the current DSP with the release target;
 * even the matching target's failed input query is observed. Stop/detach errors
 * are ignored. The channel head is read again after the detach callback. */
export function removeNativeSoundDspFromChannels(state: NativeSoundDspChannelRegistry, id: number,
  dispatch: NativeSoundDspChannelRemovalDispatch): 0 {
  const link = (id: number) => {
    const entry = state.links.find(entry => entry.id === id);
    if (!entry) throw new Error("Missing native DSP channel registry link");
    return entry;
  };
  for (let current = link(state.head).next; current !== state.head;) {
    const channel = state.channels.find(channel => channel.link === current);
    if (!channel) throw new Error("Missing native DSP registry channel");
    const next = link(current).next;
    const output = { value: null as number | null };
    readNativeSoundChannelDsp(channel, output);
    if (output.value === id) dispatch.stopChannel(channel);
    for (let node = channel.dsp188; node !== null;) {
      const input = { value: null as number | null };
      if (dispatch.readFirstInput(node, input)) input.value = null;
      if (node === id) {
        dispatch.detach(id);
        if (channel.dsp188 === id) channel.dsp188 = input.value;
        break;
      }
      node = input.value;
    }
    current = next;
  }
  return 0;
}

export interface NativeSoundDspRegistration {
  id: number;
  link: number;
  links: NativeSoundPriorityLink[];
  systemPresent: boolean;
}
export interface NativeSoundDspRegistrationDispatch {
  removeChannels(id: number): number;
  enqueueRelease(id: number): number;
  drain(related: number): number;
  release(id: number, free: boolean, flush: boolean): number;
}
export interface NativeSoundDspLifecycleNode extends NativeSoundDspReleaseNode {
  /** Actual node vtable58 target, verified before binding the base detach. */
  detachRva: number;
}

/** Original16E3530. Unlink node08 and clear its owner/key before queue pressure
 * can drain. Immediate release ignores the related drain result, retains DSP
 * storage, and calls16E3680 with flush=true. Only the low enqueue byte matters. */
export function releaseNativeSoundDspRegistration(node: NativeSoundDspRegistration, enqueue: number | boolean,
  dispatch: NativeSoundDspRegistrationDispatch): number {
  if (node.systemPresent) {
    const result = dispatch.removeChannels(node.id);
    if (result) return result;
  }
  const link = (id: number) => {
    const entry = node.links.find(entry => entry.id === id);
    if (!entry) throw new Error("Missing native DSP registration link");
    return entry;
  };
  const current = link(node.link);
  link(current.previous).next = current.next;
  link(current.next).previous = current.previous;
  current.previous = current.id; current.next = current.id;
  current.key = 0xffffffff; current.owner = null;
  if (Number(enqueue) & 0xff) {
    dispatch.enqueueRelease(node.id);
    return 0;
  }
  dispatch.drain(node.id);
  return dispatch.release(node.id, false, true);
}

/** Bind registration release to the existing shared graph. Channel stop and
 * the actual E8/allocator storage must be supplied by the channel owner. */
export function bindNativeSoundDspRegistration(graph: CharacterSpineSoundGraphCommands,
  registry: NativeSoundDspChannelRegistry, stopChannel: NativeSoundDspChannelRemovalDispatch["stopChannel"],
  node: (id: number) => NativeSoundDspLifecycleNode, freeStorage: (id: number) => void): NativeSoundDspRegistrationDispatch {
  return {
    removeChannels: id => removeNativeSoundDspFromChannels(registry, id, {
      stopChannel,
      readFirstInput: (id, output) => graph.readConnection(id, "inputs", 0, output, null, true),
      detach: id => {
        if (node(id).detachRva !== 0x16e3800) throw new Error("Unverified native DSP detach dispatch");
        return graph.removeFromChain(id, true);
      },
    }),
    enqueueRelease: id => graph.enqueueRelease(id),
    drain: id => graph.drain(id),
    release: (id, free, flush) => graph.releaseDsp(node(id), free, flush, freeStorage),
  };
}

export interface NativeSoundDspLifecycleStorage {
  registration(id: number): NativeSoundDspRegistration;
  node(id: number): NativeSoundDspLifecycleNode;
  stopChannel(channel: NativeSoundDspChannel): number;
  /** Release the current allocation only after its graph, scratch and E8
   * callback have finished. Storage ownership belongs to the source manager. */
  freeStorage(id: number): void;
}

/** One graph and one release binding for synchronous16E3530 and command10.
 * In particular, queued release reuses the executing graph's drain guard and
 * retained command slot; creating another graph here changes reentrant calls. */
export function createNativeSoundDspLifecycle(state: NativeSoundDisconnectState, registry: NativeSoundDspChannelRegistry,
  storage: NativeSoundDspLifecycleStorage) {
  const graph = new CharacterSpineSoundGraphCommands(state, {
    releaseDsp: (id, free, flush): number => binding.release(id, free, flush),
  });
  const binding: NativeSoundDspRegistrationDispatch = bindNativeSoundDspRegistration(graph, registry, channel => storage.stopChannel(channel),
    id => storage.node(id), id => storage.freeStorage(id));
  return {
    graph,
    release: (id: number, enqueue: number | boolean) => releaseNativeSoundDspRegistration(storage.registration(id), enqueue, binding),
  };
}
