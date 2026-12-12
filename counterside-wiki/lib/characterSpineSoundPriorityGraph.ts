export interface NativePriorityGraphNode {
  id: number;
  generation: number;
  ordinal: number;
  gain: number;
  localGain: number;
  next: number | null;
  inputs: number[];
  outputs: number[];
}
export interface NativePriorityGraphEdge { id: number; source: number; target: number; gain: number }
export interface NativePriorityGraphState {
  generation: number;
  count: number;
  root: number | null;
  nodes: NativePriorityGraphNode[];
  edges: NativePriorityGraphEdge[];
}

/** Original16D213B..16D226C, after the native graph command queue is applied.
 * This is the priority graph's1B8 propagation, separate from PCM mixing. Keep
 * input/output link order: a multiply-connected node can read a parent's old
 * gain when that parent is later in this breadth-first walk. */
export function updateNativeSoundPriorityGraph(state: NativePriorityGraphState): number {
  const nodes = new Map(state.nodes.map(node => [node.id, node]));
  const edges = new Map(state.edges.map(edge => [edge.id, edge]));
  const node = (id: number) => { const value = nodes.get(id); if (!value) throw new Error("Missing native priority graph node"); return value; };
  const edge = (id: number) => { const value = edges.get(id); if (!value) throw new Error("Missing native priority graph edge"); return value; };
  state.generation = (state.generation + 2) >>> 0;
  state.count = 0;
  if (state.root === null) return 0x21;
  const root = node(state.root);
  root.generation = state.generation; root.ordinal = state.count++; root.gain = 1; root.localGain = 1; root.next = null;
  let current = root, tail = root;
  for (;;) {
    for (const id of current.inputs) {
      const child = node(edge(id).source);
      if (child.generation === state.generation) continue;
      child.generation = state.generation; child.ordinal = state.count++; child.next = null;
      tail.next = child.id; tail = child;
    }
    if (current.next === null) return 0;
    current = node(current.next);
    let sum = 0;
    for (const id of current.outputs) {
      const output = edge(id);
      sum = Math.fround(sum + Math.fround(Math.fround(output.gain) * Math.fround(node(output.target).gain)));
    }
    current.gain = Math.fround(sum * Math.fround(current.localGain));
  }
}
