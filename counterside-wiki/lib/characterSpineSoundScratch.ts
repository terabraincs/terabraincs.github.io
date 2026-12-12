export interface NativeSoundScratchState {
  free: number[];
  nodes: { id: number; slot: number | null; heapId?: number | null }[];
  buffers: number[][];
  growth?: {
    channels: [number, number];
    frames: number;
    allocatorPoolMode: false;
    nextId: number;
    live: { id: number; bytes: number[] }[];
  };
}

/** Original16DF820/16E3720. Pool entries return to the tail; independent heap
 * buffers are freed instead. The original16EB2A0 allocator requests zeroing
 * from16EB030 when allocator+10 is false, as observed in the copied client. */
export class CharacterSpineSoundScratch {
  readonly state: NativeSoundScratchState;
  constructor(state: NativeSoundScratchState) { this.state = state; }
  private node(id: number) {
    const node = this.state.nodes.find(node => node.id === id);
    if (!node) throw new Error("Unknown native scratch owner");
    return node;
  }
  has(id: number): boolean {
    const node = this.node(id);
    return node.slot !== null || node.heapId != null;
  }
  release(id: number): 0 {
    const node = this.node(id);
    if (node.slot !== null) { this.state.free.push(node.slot); node.slot = null; }
    else if (node.heapId != null) {
      const live = this.state.growth?.live;
      const index = live?.findIndex(entry => entry.id === node.heapId) ?? -1;
      if (!live || index < 0) throw new Error("Missing native heap scratch buffer");
      live.splice(index, 1); node.heapId = null;
    }
    return 0;
  }
  /** Explicit allocation replaces any buffer already owned by this DSP. Graph
   * connection callers separately guard on has() before invoking this path. */
  acquire(id: number): 0 {
    const node = this.node(id);
    this.release(id);
    const slot = this.state.free.shift();
    if (slot !== undefined) { node.slot = slot; this.state.buffers[slot].fill(0); return 0; }
    const growth = this.state.growth;
    if (!growth) throw new Error("Native scratch heap allocation is not configured");
    const bytes = 4 * Math.max(...growth.channels) * growth.frames + 16;
    if (growth.allocatorPoolMode !== false || !Number.isSafeInteger(bytes) || bytes < 16 || bytes > 0x7fffffff)
      throw new Error("Unsupported native scratch allocator configuration");
    node.heapId = growth.nextId++;
    growth.live.push({ id: node.heapId, bytes: new Array<number>(bytes).fill(0) });
    return 0;
  }
  bytes(id: number): number[] | null {
    const node = this.node(id);
    if (node.slot !== null) return this.state.buffers[node.slot];
    if (node.heapId == null) return null;
    const buffer = this.state.growth?.live.find(entry => entry.id === node.heapId);
    if (!buffer) throw new Error("Missing native heap scratch buffer");
    return buffer.bytes;
  }
}
