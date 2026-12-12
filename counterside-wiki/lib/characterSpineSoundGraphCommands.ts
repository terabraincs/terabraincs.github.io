import { updateNativeSoundPriorityGraph } from "./characterSpineSoundPriorityGraph.ts";
import { CharacterSpineSoundEdgePool } from "./characterSpineSoundEdgePool.ts";
import { CharacterSpineSoundScratch } from "./characterSpineSoundScratch.ts";
import { CharacterSpineSoundDepth } from "./characterSpineSoundDepth.ts";
import { applyNativeSoundParameters, setNativeSoundParameter } from "./characterSpineSoundParameters.ts";
import type { NativeSoundParameterState } from "./characterSpineSoundParameters";
import type { NativeSoundDepthState } from "./characterSpineSoundDepth";
import { invokeNativeSoundPosition, updateNativeSoundPositionSource } from "./characterSpineSoundPosition.ts";
import type { NativeSoundPositionState } from "./characterSpineSoundPosition";
import { resetNativeSoundDsp } from "./characterSpineSoundDspReset.ts";
import type { NativeSoundDspReset } from "./characterSpineSoundDspReset";
import { copyNativeSoundConnectionSettings, createNativeSoundConnectionSettings, nativeSoundConnectionGraphGain, resetNativeSoundConnectionSettings } from "./characterSpineSoundConnectionSettings.ts";
import type { NativeSoundConnectionSettings } from "./characterSpineSoundConnectionSettings";
import type { NativeSoundScratchState } from "./characterSpineSoundScratch";
import type { NativeSoundEdgePoolGrowth } from "./characterSpineSoundEdgePool";
import type { NativePriorityGraphState } from "./characterSpineSoundPriorityGraph";
import { releaseNativeSoundDsp } from "./characterSpineSoundDspRelease.ts";
import type { NativeSoundDspReleaseNode } from "./characterSpineSoundDspRelease";

export interface NativeSoundDisconnectState {
  graph: NativePriorityGraphState;
  flags: { id: number; value: number }[];
  freeCommands: number[];
  /** Parameter/position enqueue preserves raw slot+20; drain clears it before
   * reuse. Required for related-node queries of a different queued8/11 target. */
  commandArguments?: { slot: number; source: number | null }[];
  queued: ({ slot: number; kind: 3 | 4 | 5; node: number } | { slot: number; kind: 2; node: number; source: number | null; edge: number | null }
    | { slot: number; kind: 0 | 1; node: number; source: number; edge: number }
    | { slot: number; kind: 6 | 7; node: number; source: number; edge: number; inputIndex: number }
    | { slot: number; kind: 9; node: number; source: number; outputIndex: number }
    | { slot: number; kind: 11; node: number; position: number }
    | { slot: number; kind: 8 | 10; node: number })[];
  freeEdges: number[];
  connections?: {
    nodeTypes: { id: number; value: number }[];
    activeEdges: number[];
    /** Raw edge1D0/1D8 pointers exist independently of intrusive graph links,
     * including reserved or standalone send connections. Pool release clears
     * both pointers; reservation/copy leaves them unchanged until attachment. */
    endpoints?: { id: number; source: number | null; target: number | null }[];
    edgeGrowth?: NativeSoundEdgePoolGrowth;
    scratch: NativeSoundScratchState;
    settings?: { rows: number; columns: number; edges: { id: number; value: NativeSoundConnectionSettings }[] };
    resetCallbacks?: NativeSoundDspReset[];
    depth?: NativeSoundDepthState;
    position?: NativeSoundPositionState;
    parameters?: NativeSoundParameterState;
  };
}

export interface NativeSoundGraphCommandDispatch {
  releaseDsp(id: number, freeStorage: boolean, flush: boolean): number;
}

/** Original graph commands0..11 with default or copied connection settings, including
 * original16E1E80/16E2190 link removal. The graph is shared with priority gain
 * propagation; draining commands does not advance its generation. Supplied
 * edge/scratch pools are reused in native order; configured edge blocks grow
 * through the original allocation order. Scratch storage uses the observed
 * allocator mode. Command8 supports verified IT Echo parameters; other custom
 * DSP callbacks and the command10 release binding come from the caller. */
export class CharacterSpineSoundGraphCommands {
  readonly state: NativeSoundDisconnectState;
  private draining = false;
  private readonly dispatch: NativeSoundGraphCommandDispatch | undefined;
  constructor(state: NativeSoundDisconnectState, dispatch?: NativeSoundGraphCommandDispatch) { this.state = state; this.dispatch = dispatch; }
  /** Original16E3598..16E3638 queue portion. The caller must first perform
   *16E3530's channel/registration cleanup; this method only owns the queue. */
  enqueueRelease(id: number): 0 {
    if (!this.state.freeCommands.length) this.drain();
    const slot = this.state.freeCommands.shift();
    if (slot === undefined) throw new Error("Native command pool is exhausted during DSP release");
    this.queue({ slot, kind: 10, node: id });
    return 0;
  }
  setParameter(id: number, index: number, valueBits: number, enqueue = true): 0 {
    const node = this.state.connections?.parameters?.nodes.find(entry => entry.id === id);
    if (!node) throw new Error("Native DSP parameter metadata is required");
    const valid = setNativeSoundParameter(node, index, valueBits);
    if (valid && enqueue) {
      if (!this.state.freeCommands.length) this.drain();
      const slot = this.state.freeCommands.shift();
      if (slot === undefined) throw new Error("Native command pool is exhausted during parameter dispatch");
      this.queue({ slot, kind: 8, node: id });
    }
    return 0;
  }
  private depthModel(): CharacterSpineSoundDepth | null {
    const connections = this.state.connections;
    return connections?.depth ? new CharacterSpineSoundDepth(connections.depth, this.state.graph, connections.scratch) : null;
  }
  updateDepth(id: number, depth: number): number {
    const model = this.depthModel();
    if (!model) throw new Error("Native depth metadata is required");
    return model.update(id, depth);
  }
  private positionCallback(id: number, position: number): number {
    const state = this.state.connections?.position, owner = this.state.connections?.resetCallbacks?.find(entry => entry.id === id);
    if (!state || !owner) throw new Error("Native DSP position and owner metadata is required");
    return invokeNativeSoundPosition(state, id, position, owner);
  }
  /** Original vtable+30:16E3BE0, or source override1701EE0. Enqueued calls
   * return before their callback runs, including when dispatched from the queue. */
  setPosition(id: number, position: number, enqueue = true): number {
    const node = this.state.connections?.position?.nodes.find(entry => entry.id === id);
    if (!node || ![0x16e3be0, 0x1701ee0].includes(node.dispatchRva)) throw new Error("Native DSP position dispatch is not implemented");
    position >>>= 0;
    let result = 0;
    if (enqueue) {
      if (!this.state.freeCommands.length) this.drain();
      const slot = this.state.freeCommands.shift();
      if (slot === undefined) throw new Error("Native command pool is exhausted during reentrant position dispatch");
      this.queue({ slot, kind: 11, node: id, position });
    } else result = this.positionCallback(id, position);
    if (!result) updateNativeSoundPositionSource(node, position);
    return result;
  }
  private canConnect(node: number, source: number | null): number {
    if (source === null) return 0x25;
    const metadata = this.state.connections;
    if (!metadata) throw new Error("Native connection pool metadata is required");
    const targetType = metadata.nodeTypes.find(entry => entry.id === node), sourceType = metadata.nodeTypes.find(entry => entry.id === source);
    const sourceNode = this.state.graph.nodes.find(entry => entry.id === source);
    if (!targetType || !sourceType || !sourceNode) throw new Error("Unknown native DSP");
    return targetType.value === 11 && sourceNode.outputs.length > 0 || sourceType.value === 9 ? 0x0e : 0;
  }
  /** Original16DF540 with default or copied settings. Allocation/reset/copy precedes
   * the command-slot pressure flush. Cycle validation is deferred to command1. */
  enqueueConnect(node: number, source: number | null, checkCycle: boolean, copyFrom: number | null = null): { result: number; edge: number | null } {
    const result = this.canConnect(node, source);
    if (result) return { result, edge: null };
    const allocation = this.allocateEdge(copyFrom);
    if (allocation.result) return allocation;
    const edge = allocation.edge;
    if (!this.state.freeCommands.length) this.drain();
    const slot = this.state.freeCommands.shift();
    if (slot === undefined) throw new Error("Native command pool has no allocated slots");
    this.queue({ slot, kind: checkCycle ? 1 : 0, node, source: source!, edge });
    return { result: 0, edge };
  }
  private allocateEdge(copyFrom?: number | null): { result: 0; edge: number } | { result: 43; edge: null } {
    const metadata = this.state.connections;
    if (!metadata) throw new Error("Native connection pool metadata is required");
    const allocation = new CharacterSpineSoundEdgePool({ free: this.state.freeEdges, active: metadata.activeEdges, growth: metadata.edgeGrowth }).acquire();
    if (allocation.result) return allocation;
    const edge = allocation.edge;
    const settings = metadata.settings;
    if (settings) {
      // Native heap expansion constructs every edge in the new block, including
      // entries still free. Their scalar/tail/matrix storage starts zeroed.
      for (const id of [...this.state.freeEdges, ...metadata.activeEdges]) if (!settings.edges.some(entry => entry.id === id))
        settings.edges.push({ id, value: createNativeSoundConnectionSettings(settings.rows, settings.columns) });
      settings.edges.sort((a, b) => a.id - b.id);
    }
    if (metadata.endpoints) {
      for (const id of [...this.state.freeEdges, ...metadata.activeEdges]) if (!metadata.endpoints.some(entry => entry.id === id))
        metadata.endpoints.push({ id, source: null, target: null });
      metadata.endpoints.sort((a, b) => a.id - b.id);
    }
    if (copyFrom !== undefined) this.setEdgeSettings(edge, copyFrom);
    return { result: 0, edge };
  }
  private setEdgeSettings(edge: number, copyFrom: number | null): void {
    const settings = this.state.connections?.settings;
    if (!settings) {
      if (copyFrom !== null) throw new Error("Native connection settings metadata is required for copy");
      return;
    }
    const target = settings.edges.find(entry => entry.id === edge)!.value;
    if (copyFrom === null) resetNativeSoundConnectionSettings(target);
    else {
      const source = settings.edges.find(entry => entry.id === copyFrom)?.value;
      if (!source) throw new Error("Unknown native connection copy source");
      copyNativeSoundConnectionSettings(target, source);
    }
  }
  /** Original16E3110 reserves/resets an edge before pressure flush, then queues
   * insertion and marks the new DSP as a chain node. Negative index selects first. */
  enqueueInsert(node: number, source: number, inputIndex: number, traverseChain: boolean): { result: number; edge: number | null } {
    if (!this.state.graph.nodes.some(entry => entry.id === node) || !this.state.graph.nodes.some(entry => entry.id === source))
      throw new Error("Unknown native insert DSP");
    const allocation = this.allocateEdge(null);
    if (allocation.result) return allocation;
    if (!this.state.freeCommands.length) this.drain();
    const slot = this.state.freeCommands.shift();
    if (slot === undefined) throw new Error("Native command pool has no allocated slots");
    this.queue({ slot, kind: traverseChain ? 7 : 6, node, source, edge: allocation.edge, inputIndex: inputIndex | 0 });
    this.state.flags.find(entry => entry.id === source)!.value |= 0x20;
    return allocation;
  }
  /** Original16E2F10 queues an output-path insertion without reserving an edge
   * or changing DSP flags. Pool pressure runs pending commands before enqueue. */
  enqueueReroute(node: number, source: number, outputIndex: number): 0 {
    if (!this.state.graph.nodes.some(entry => entry.id === node) || !this.state.graph.nodes.some(entry => entry.id === source))
      throw new Error("Unknown native reroute DSP");
    if (!this.state.freeCommands.length) this.drain();
    const slot = this.state.freeCommands.shift();
    if (slot === undefined) throw new Error("Native command pool has no allocated slots");
    this.queue({ slot, kind: 9, node, source, outputIndex: outputIndex | 0 });
    return 0;
  }
  private rerouteNow(nodeId: number, insertedId: number, outputIndex: number): number {
    const node = this.state.graph.nodes.find(entry => entry.id === nodeId)!;
    if (outputIndex >= node.outputs.length) return 37;
    if (!node.outputs.length) return 33;
    const selected = this.state.graph.edges.find(entry => entry.id === node.outputs[Math.max(0, outputIndex)])!;
    const target = this.state.graph.nodes.find(entry => entry.id === selected.target)!;
    // Original16E2FE0 passes a null edge to16E2190. With parallel connections,
    // it removes the first matching input, even if another output was selected.
    const removed = target.inputs.find(id => this.state.graph.edges.find(entry => entry.id === id)!.source === nodeId);
    if (removed === undefined) return 16;
    this.removeEdge(removed);
    const result = this.connectNow(target.id, insertedId, null);
    return result || this.connectNow(insertedId, nodeId, null);
  }
  private connectNow(nodeId: number, sourceId: number, suppliedEdge: number | null, checkCycle = false): number {
    const result = this.canConnect(nodeId, sourceId);
    if (result) return result;
    if (checkCycle && this.reaches(sourceId, nodeId)) return 0x0e;
    let edge = suppliedEdge;
    if (edge === null) {
      const allocation = this.allocateEdge();
      if (allocation.result) return allocation.result;
      edge = allocation.edge;
    }
    const node = this.state.graph.nodes.find(node => node.id === nodeId)!;
    const source = this.state.graph.nodes.find(node => node.id === sourceId)!;
    node.inputs.push(edge); source.outputs.push(edge);
    if (suppliedEdge === null) this.setEdgeSettings(edge, null);
    const settings = this.state.connections?.settings?.edges.find(entry => entry.id === edge)?.value;
    this.state.graph.edges.push({ id: edge, source: sourceId, target: nodeId, gain: settings ? nativeSoundConnectionGraphGain(settings) : 1 });
    this.state.graph.edges.sort((a, b) => a.id - b.id);
    const endpoint = this.state.connections?.endpoints?.find(entry => entry.id === edge);
    if (this.state.connections?.endpoints && !endpoint) throw new Error("Missing native connection endpoint storage");
    if (endpoint) { endpoint.source = sourceId; endpoint.target = nodeId; }
    const depth = this.depthModel();
    if (depth && depth.node(nodeId).depth >= 0) {
      const result = depth.update(sourceId, depth.node(nodeId).depth + 1);
      if (result) return result;
    }
    if (depth && !new CharacterSpineSoundScratch(this.state.connections!.scratch).has(nodeId)) depth.useDepth(nodeId);
    if (source.outputs.length > 1) { this.ensureScratch(sourceId); depth?.useScratch(sourceId); }
    return 0;
  }
  private chainTail(start: number): number {
    let id = start;
    const seen = new Set<number>();
    for (;;) {
      if (seen.has(id)) throw new Error("Native insert chain contains a cycle");
      seen.add(id);
      const node = this.state.graph.nodes.find(node => node.id === id)!;
      if (!node.inputs.length) return id;
      const upstream = this.state.graph.edges.find(edge => edge.id === node.inputs[0])!.source;
      if (!(this.state.flags.find(entry => entry.id === upstream)!.value & 0x20)) return id;
      id = upstream;
    }
  }
  private insertNow(nodeId: number, sourceId: number, inputIndex: number, traverseChain: boolean, edge: number): number {
    const source = this.state.graph.nodes.find(node => node.id === sourceId)!;
    if (this.state.flags.find(entry => entry.id === sourceId)!.value & 0x20) {
      for (const id of [...source.outputs]) this.removeEdge(id);
      const tail = this.state.graph.nodes.find(node => node.id === this.chainTail(sourceId))!;
      for (const id of [...tail.inputs]) this.removeEdge(id);
    } else {
      for (const id of [...source.inputs]) this.removeEdge(id);
      for (const id of [...source.outputs]) this.removeEdge(id);
    }
    const node = this.state.graph.nodes.find(node => node.id === nodeId)!;
    const priorEdge = inputIndex < node.inputs.length ? this.state.graph.edges.find(edge => edge.id === node.inputs[Math.max(0, inputIndex)]) : undefined;
    const previousSource = priorEdge?.source;
    if (priorEdge) this.removeEdge(priorEdge.id);
    const result = this.connectNow(nodeId, sourceId, edge);
    if (result) return result;
    const tail = traverseChain ? this.chainTail(sourceId) : sourceId;
    return previousSource === undefined ? 0 : this.connectNow(tail, previousSource, null);
  }
  private resetInsertedNode(id: number): void {
    const callback = this.state.connections?.resetCallbacks?.find(entry => entry.id === id);
    if (!callback)
      throw new Error("Native insert reset callback is not implemented");
    const node = this.state.graph.nodes.find(node => node.id === id)!;
    // Queue6/7 retains the insert result even if base/Unity reset returns80/36.
    resetNativeSoundDsp(node, callback);
  }
  /** Original16E2190 with null source/edge. Counts are reread after each
   * removal; synchronized indexed reads can drain unrelated commands too. */
  private disconnectAllNow(id: number, flush: boolean): number {
    for (const direction of ["inputs", "outputs"] as const) {
      const count = { value: 0 };
      this.readConnectionCount(id, direction, count, flush);
      while (count.value !== 0) {
        const edge = { value: null as number | null };
        const result = this.readConnection(id, direction, 0, null, edge, flush);
        if (result) return result;
        this.removeEdge(edge.value!);
        this.readConnectionCount(id, direction, count, flush);
      }
    }
    return 0;
  }
  /** Original16E3810 (16E3800 forces flush=true). Only a chain node with
   * exactly one input and one output reconnects its neighbors. An isolated
   * chain node retains bit20. A failed reconnect retains bit20 after clearing
   * bit2 and removing both links; its original edge settings are not copied. */
  removeFromChain(id: number, flush = true): number {
    const flags = this.state.flags.find(entry => entry.id === id);
    if (!flags) throw new Error("Unknown native DSP removal target");
    if (!(flags.value & 0x20)) return this.disconnectAllNow(id, flush);
    const inputs = { value: 0 }, outputs = { value: 0 };
    this.readConnectionCount(id, "inputs", inputs, flush);
    this.readConnectionCount(id, "outputs", outputs, flush);
    if (inputs.value === 0 && outputs.value === 0) return 0;
    if (inputs.value !== 1 || outputs.value !== 1) {
      flags.value &= ~0x20;
      return this.disconnectAllNow(id, flush);
    }
    flags.value &= ~2;
    const source = { value: null as number | null }, target = { value: null as number | null };
    let result = this.readConnection(id, "inputs", 0, source, null, flush);
    if (result) return result;
    result = this.readConnection(id, "outputs", 0, target, null, flush);
    if (result) return result;
    result = this.disconnectAllNow(id, flush);
    if (result) return result;
    result = this.connectNow(target.value!, source.value!, null);
    if (!result) flags.value &= ~0x20;
    return result;
  }
  /** Original16E3680 using this graph's chain, edge and scratch storage.
   * The caller supplies the actual node38/E8 storage and allocator binding. */
  releaseDsp(node: NativeSoundDspReleaseNode, freeStorage: boolean, flush: boolean, free: (id: number) => void): number {
    return releaseNativeSoundDsp(node, freeStorage, flush, {
      removeFromChain: (id, synchronized) => this.removeFromChain(id, synchronized !== 0),
      disconnectAll: (id, synchronized) => this.disconnectAllNow(id, synchronized !== 0),
      releaseScratch: id => {
        const scratch = this.state.connections?.scratch;
        if (!scratch) throw new Error("Native scratch storage is required for DSP release");
        return new CharacterSpineSoundScratch(scratch).release(id);
      },
      freeStorage: free,
    });
  }
  private releaseScratch(id: number): void {
    const scratch = this.state.connections?.scratch;
    if (scratch) new CharacterSpineSoundScratch(scratch).release(id);
  }
  private ensureScratch(id: number): void {
    const scratch = new CharacterSpineSoundScratch(this.state.connections!.scratch);
    if (!scratch.has(id)) scratch.acquire(id);
  }
  private reaches(source: number, target: number, path = new Set<number>()): boolean {
    if (source === target) return true;
    if (path.has(source)) throw new Error("Cycle-check input graph already contains a cycle");
    path.add(source);
    const node = this.state.graph.nodes.find(node => node.id === source)!;
    const result = node.inputs.some(id => this.reaches(this.state.graph.edges.find(edge => edge.id === id)!.source, target, path));
    path.delete(source); return result;
  }
  enqueue(node: number, inputs: boolean, outputs: boolean): 0 {
    if (!inputs && !outputs) return 0;
    const flags = this.state.flags.find(entry => entry.id === node);
    if (!flags || !this.state.graph.nodes.some(entry => entry.id === node)) throw new Error("Unknown native DSP");
    // Original queue pressure flushes before obtaining a reusable command slot.
    if (!this.state.freeCommands.length) this.drain();
    const slot = this.state.freeCommands.shift();
    if (slot === undefined) throw new Error("Native command pool has no allocated slots");
    this.queue({ slot, kind: inputs ? outputs ? 5 : 3 : 4, node });
    if (outputs) flags.value |= 0x100;
    return 0;
  }
  /** Original16E20A0: null source disconnects both sides of node; null edge
   * selects the first matching input connection. A supplied detached edge is
   * already finished. Pending flags belong to source when it is present. */
  enqueueConnection(node: number, source: number | null, edge: number | null): 0 {
    const flags = this.state.flags.find(entry => entry.id === (source ?? node));
    if (!flags || !this.state.graph.nodes.some(entry => entry.id === node)) throw new Error("Unknown native DSP");
    if (!this.state.freeCommands.length) this.drain();
    const slot = this.state.freeCommands.shift();
    if (slot === undefined) throw new Error("Native command pool has no allocated slots");
    this.queue({ slot, kind: 2, node, source, edge }); flags.value |= 0x100;
    return 0;
  }
  private removeEdge(id: number): void {
    const graph = this.state.graph, edge = graph.edges.find(entry => entry.id === id);
    if (!edge) throw new Error("Missing native graph connection");
    const source = graph.nodes.find(node => node.id === edge.source)!;
    const target = graph.nodes.find(node => node.id === edge.target)!;
    target.inputs.splice(target.inputs.indexOf(id), 1);
    const scratch = this.state.connections ? new CharacterSpineSoundScratch(this.state.connections.scratch) : null;
    const depth = this.depthModel();
    // Original16E2190 releases target scratch before unlinking source output.
    // This order also matters when source and target are the same DSP.
    if (scratch?.has(target.id) && target.outputs.length <= 1) {
      if (depth?.usesScratch(target.id)) depth.useDepth(target.id);
      this.releaseScratch(target.id);
    }
    source.outputs.splice(source.outputs.indexOf(id), 1);
    if (scratch?.has(source.id) && source.outputs.length <= 1) {
      this.releaseScratch(source.id);
      if (depth) depth.update(source.id, depth.node(source.id).depth);
    }
    graph.edges.splice(graph.edges.indexOf(edge), 1);
    if (this.state.connections) {
      const active = this.state.connections.activeEdges; active.splice(active.indexOf(id), 1);
    }
    // Original1727000 returns the detached edge to the front of its free list.
    this.state.freeEdges.unshift(id);
    const endpoint = this.state.connections?.endpoints?.find(entry => entry.id === id);
    if (this.state.connections?.endpoints && !endpoint) throw new Error("Missing native released connection endpoint storage");
    if (endpoint) { endpoint.source = null; endpoint.target = null; }
  }
  private queue(command: NativeSoundDisconnectState["queued"][number]): void {
    if (this.state.commandArguments) {
      const storage = this.state.commandArguments.find(entry => entry.slot === command.slot);
      if (!storage) throw new Error("Native command slot storage is required");
      if ("source" in command) storage.source = command.source;
      else if (command.kind >= 3 && command.kind <= 5 || command.kind === 10) storage.source = null;
      // Original1710E20 and16E3BE0 leave slot20 unchanged for commands8/11.
    }
    this.state.queued.push(command);
  }
  private releaseCommand(slot: number): void {
    // Original16D7F95 clears slot20 before appending the slot to its free list.
    if (this.state.commandArguments) {
      const storage = this.state.commandArguments.find(entry => entry.slot === slot);
      if (!storage) throw new Error("Native command slot storage is required");
      storage.source = null;
    }
    const index = this.state.queued.findIndex(command => command.slot === slot);
    if (index < 0) throw new Error("Native executing command is missing from the queue");
    this.state.queued.splice(index, 1);
    this.state.freeCommands.push(slot);
  }
  /** Original16D7CB3..16D7DDD. A match enables draining the entire queue,
   * including unrelated commands. Inspect current connections before dispatch. */
  private hasRelatedCommand(id: number): boolean {
    return this.state.queued.some(command => {
      if (command.kind === 10) return true;
      if (command.node === id) return true;
      let source: number | null = null;
      if ("source" in command) source = command.source;
      else if (command.kind === 8 || command.kind === 11) {
        const storage = this.state.commandArguments?.find(entry => entry.slot === command.slot);
        if (!storage) throw new Error("Related DSP query requires retained command slot20");
        source = storage.source;
      }
      if (source === id) return true;
      const node = this.state.graph.nodes.find(node => node.id === command.node);
      if (!node) throw new Error("Unknown native DSP command target");
      const edges = this.state.graph.edges;
      if ((command.kind === 4 || command.kind === 5) && node.outputs.some(edge => edges.find(entry => entry.id === edge)?.target === id)) return true;
      return (command.kind === 3 || command.kind === 5) && node.inputs.some(edge => edges.find(entry => entry.id === edge)?.source === id);
    });
  }
  /** Original16E2AD0/16E2B60. Null output returns37 before draining. */
  readConnectionCount(id: number, direction: "inputs" | "outputs", output: { value: number } | null, flush = true): number {
    if (!output) return 37;
    if (flush) this.drain(id);
    const node = this.state.graph.nodes.find(node => node.id === id);
    if (!node) throw new Error("Unknown native DSP query target");
    output.value = node[direction].length;
    return 0;
  }
  /** Original16E2910/16E2C10. Indexed queries flush unconditionally, even
   * for invalid indexes/null outputs. Negative indexes select the first link.
   * The edge output is written before reading and writing the neighbor. */
  readConnection(id: number, direction: "inputs" | "outputs", index: number,
    neighbor: { value: number | null } | null, connection: { value: number | null } | null, flush = true): number {
    if (flush) this.drain();
    const node = this.state.graph.nodes.find(node => node.id === id);
    if (!node) throw new Error("Unknown native DSP query target");
    index |= 0;
    const links = node[direction];
    if (index >= links.length) return 37;
    if (!links.length) return 33;
    const edge = this.state.graph.edges.find(edge => edge.id === links[Math.max(0, index)]);
    if (!edge) throw new Error("Missing native query connection");
    if (connection) connection.value = edge.id;
    if (neighbor) neighbor.value = direction === "inputs" ? edge.source : edge.target;
    return 0;
  }
  drain(relatedNode: number | null = null): number {
    if (this.draining) return 0;
    this.draining = true;
    try { return relatedNode !== null && !this.hasRelatedCommand(relatedNode) ? 0 : this.drainCommands(); }
    finally { this.draining = false; }
  }
  private drainCommands(): number {
    let result = 0;
    // Original keeps the current slot linked until the dispatched callback
    // returns. Reentrant callbacks can inspect it and append more commands.
    for (let command = this.state.queued[0]; command; command = this.state.queued[0]) {
      const node = this.state.graph.nodes.find(node => node.id === command.node);
      if (!node) throw new Error("Unknown native DSP command target");
      if (command.kind === 8) {
        const parameters = this.state.connections?.parameters;
        const target = parameters?.nodes.find(entry => entry.id === command.node);
        if (!parameters || !target) throw new Error("Native DSP parameter metadata is required");
        applyNativeSoundParameters(parameters, target);
        // Original16D7F37 ignores the callback result and retains r12d.
        this.releaseCommand(command.slot);
        continue;
      }
      result = 0;
      if (command.kind === 10) {
        if (!this.dispatch) throw new Error("Native DSP release dispatch is required for command10");
        result = this.dispatch.releaseDsp(command.node, true, false);
        this.releaseCommand(command.slot);
        if (result === 43) break;
        continue;
      }
      if (command.kind === 11) {
        for (const id of node.inputs) {
          const source = this.state.graph.edges.find(entry => entry.id === id)!.source;
          this.setPosition(source, command.position, true);
        }
        result = this.positionCallback(command.node, command.position);
        this.releaseCommand(command.slot);
        if (result === 43) break;
        continue;
      }
      if (command.kind === 9) {
        result = this.rerouteNow(command.node, command.source, command.outputIndex);
        this.releaseCommand(command.slot);
        if (result === 43) break;
        continue;
      }
      if (command.kind === 6 || command.kind === 7) {
        result = this.insertNow(command.node, command.source, command.inputIndex, command.kind === 7, command.edge);
        const flags = this.state.flags.find(entry => entry.id === command.source)!;
        flags.value |= 0x20; this.resetInsertedNode(command.source); flags.value |= 2;
        this.releaseCommand(command.slot);
        if (result === 43) break;
        continue;
      }
      if (command.kind === 0 || command.kind === 1) {
        result = this.connectNow(command.node, command.source, command.edge, command.kind === 1);
        this.releaseCommand(command.slot); continue;
      }
      if (command.kind === 2) {
        if (command.source === null) {
          for (const id of [...node.inputs]) this.removeEdge(id);
          for (const id of [...node.outputs]) this.removeEdge(id);
        } else if (command.edge !== null) {
          if (!this.state.freeEdges.includes(command.edge)) {
            const edge = this.state.graph.edges.find(edge => edge.id === command.edge);
            if (!edge || edge.target !== command.node || edge.source !== command.source) throw new Error("Inconsistent native connection");
            this.removeEdge(command.edge);
          }
        } else {
          const edge = node.inputs.find(id => this.state.graph.edges.find(edge => edge.id === id)?.source === command.source);
          if (edge === undefined) result = 0x10;
          else this.removeEdge(edge);
        }
        this.state.flags.find(entry => entry.id === (command.source ?? command.node))!.value &= ~0x100;
        this.releaseCommand(command.slot);
        continue;
      }
      if (command.kind === 3 || command.kind === 5) for (const id of [...node.inputs]) this.removeEdge(id);
      if (command.kind === 4 || command.kind === 5) for (const id of [...node.outputs]) this.removeEdge(id);
      if (command.kind !== 3) this.state.flags.find(entry => entry.id === command.node)!.value &= ~0x100;
      this.releaseCommand(command.slot);
    }
    // Native drain retains the last dispatched result; a later successful
    // command replaces an earlier error. Graph update ignores this result.
    return result;
  }
  updatePriorityGraph(): number { this.drain(); return updateNativeSoundPriorityGraph(this.state.graph); }
}
