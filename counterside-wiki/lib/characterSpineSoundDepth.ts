import type { NativePriorityGraphState } from "./characterSpineSoundPriorityGraph";
import type { NativeSoundScratchState } from "./characterSpineSoundScratch";

export interface NativeSoundSampleBuffer { kind: "depth" | "pool" | "heap"; id: number }
export interface NativeSoundDepthState {
  nodes: { id: number; depth: number; buffer: NativeSoundSampleBuffer | null; offset: number }[];
  buffers: number[];
  growth?: { channels: [number, number]; frames: number; allocatorPoolMode: false; live: { depth: number; bytes: string }[] };
}

/** Original16E3ED0. Scratch aliasing decides whether
 * a DSP keeps its private buffer or switches to the shared depth buffer. */
export class CharacterSpineSoundDepth {
  readonly state: NativeSoundDepthState;
  readonly graph: NativePriorityGraphState;
  readonly scratch: NativeSoundScratchState;
  constructor(state: NativeSoundDepthState, graph: NativePriorityGraphState, scratch: NativeSoundScratchState) {
    this.state = state; this.graph = graph; this.scratch = scratch;
  }
  node(id: number) {
    const node = this.state.nodes.find(entry => entry.id === id);
    if (!node) throw new Error("Missing native DSP depth metadata");
    return node;
  }
  private scratchBuffer(id: number): NativeSoundSampleBuffer | null {
    const node = this.scratch.nodes.find(entry => entry.id === id);
    if (!node) throw new Error("Missing native DSP scratch metadata");
    return node.slot !== null ? { kind: "pool", id: node.slot } : node.heapId != null ? { kind: "heap", id: node.heapId } : null;
  }
  usesScratch(id: number): boolean {
    const scratch = this.scratchBuffer(id), buffer = this.node(id).buffer;
    return scratch !== null && buffer !== null && scratch.kind === buffer.kind && scratch.id === buffer.id;
  }
  useDepth(id: number): void {
    const node = this.node(id);
    // Direct connection/removal only reads and aligns the shared pointer.
    // A null pointer stays null; only update() allocates missing storage.
    node.buffer = this.state.buffers.includes(node.depth) ? { kind: "depth", id: node.depth } : null;
  }
  useScratch(id: number): void {
    const node = this.node(id), buffer = this.scratchBuffer(id);
    if (!buffer) throw new Error("Native DSP has no scratch buffer");
    node.buffer = buffer; node.offset = 0;
  }
  private allocateDepth(depth: number): void {
    const growth = this.state.growth;
    if (!growth) throw new Error("Native depth buffer allocation is not configured");
    const length = 4 * Math.max(...growth.channels) * growth.frames + 16;
    if (growth.allocatorPoolMode !== false || !Number.isSafeInteger(length) || length < 16 || length > 0x7fffffff)
      throw new Error("Unsupported native depth allocator configuration");
    // Original16EB2A0 requests zeroing from16EB030 with allocator+10=false.
    this.state.buffers.push(depth); this.state.buffers.sort((a, b) => a - b);
    growth.live.push({ depth, bytes: "00".repeat(length) });
    growth.live.sort((a, b) => a.depth - b.depth);
  }
  update(id: number, requestedDepth: number): number {
    const node = this.node(id), graphNode = this.graph.nodes.find(entry => entry.id === id)!;
    requestedDepth |= 0;
    if (graphNode.outputs.length > 1 && requestedDepth < node.depth) return 0;
    if (requestedDepth >= 128) return 14;
    if (requestedDepth < -1) throw new Error("Native depth below the configured buffer range");
    node.depth = requestedDepth;
    if (!this.usesScratch(id) && !this.state.buffers.includes(requestedDepth)) this.allocateDepth(requestedDepth);
    for (const edgeId of graphNode.inputs) {
      const source = this.graph.edges.find(entry => entry.id === edgeId)!.source;
      // Native re-reads this DSP's depth before each input. Recursive cycles
      // can change it. Child errors are deliberately not propagated.
      this.update(source, node.depth + 1);
    }
    if (!this.usesScratch(id)) this.useDepth(id);
    return 0;
  }
}
