type Node = {
  x: number; y: number; scaleX: number; scaleY: number; rotation: number;
  spineBone?: string;
};
type Matrix = [number, number, number, number, number, number];

// STV-PERF-027: retain the exact original left-to-right matrix products.
// Any bone binding stays dynamic, including a temporarily unavailable bone.
export function createStoryFxmStaticChainCache(
  local: (node: Node) => Matrix,
  multiply: (left: Matrix, right: Matrix) => Matrix,
) {
  const matrices = new WeakMap<readonly Node[], Matrix | null>();
  return (chain: readonly Node[]) => {
    if (matrices.has(chain)) return matrices.get(chain)!;
    if (chain.some(node => Boolean(node.spineBone))) {
      matrices.set(chain, null);
      return null;
    }
    let matrix: Matrix = [1, 0, 0, 1, 0, 0];
    chain.forEach(node => { matrix = multiply(matrix, local(node)); });
    matrices.set(chain, matrix);
    return matrix;
  };
}
