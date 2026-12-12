export interface NativeSoundEdgePoolGrowth {
  blockSize: number;
  blockBases: (number | null)[];
  nextId: number;
}
export interface NativeSoundEdgePoolState {
  free: number[];
  active: number[];
  growth?: NativeSoundEdgePoolGrowth;
}

/** Original1726B90 expands the first free one of128 block slots. New edges are
 * linked at the free-list head in ascending construction order, so allocation
 * returns the last edge in the new block first. IDs are stable symbolic handles,
 * not addresses; matrix storage is initialized by the connection layer. */
export class CharacterSpineSoundEdgePool {
  readonly state: NativeSoundEdgePoolState;
  constructor(state: NativeSoundEdgePoolState) { this.state = state; }
  acquire(): { result: 0; edge: number } | { result: 43; edge: null } {
    if (!this.state.free.length) {
      const growth = this.state.growth;
      if (!growth) throw new Error("Native edge pool growth is not configured");
      if (!Number.isSafeInteger(growth.blockSize) || growth.blockSize <= 0 || growth.blockBases.length !== 128)
        throw new Error("Invalid native edge pool growth configuration");
      const block = growth.blockBases.indexOf(null);
      if (block < 0) return { result: 43, edge: null };
      growth.blockBases[block] = growth.nextId;
      for (let i = 0; i < growth.blockSize; i++) this.state.free.unshift(growth.nextId++);
    }
    const edge = this.state.free.shift()!;
    this.state.active.unshift(edge);
    return { result: 0, edge };
  }
  /** Original1727000 returns an edge to the head, retaining allocated blocks. */
  release(edge: number): 0 {
    const index = this.state.active.indexOf(edge);
    if (index < 0) throw new Error("Unknown active native edge");
    this.state.active.splice(index, 1); this.state.free.unshift(edge); return 0;
  }
}
