export interface NativeSoundDspReleaseNode {
  id: number;
  /** node38 is written only when the current E8 callback is non-null. */
  owner: number | null;
  callback: ((node: NativeSoundDspReleaseNode) => number) | null;
}

export interface NativeSoundDspReleaseDispatch {
  removeFromChain(id: number, flush: number): number;
  disconnectAll(id: number, flush: number): number;
  releaseScratch(id: number): number;
  /** Resolve the current native allocator here, after the E8 callback. */
  freeStorage(id: number): void;
}

/** Original16E3680..16E3712. A failed chain bypass falls back to disconnecting
 * both sides. Only fallback/scratch errors stop cleanup. E8 is loaded after
 * scratch release; its return value never prevents the final storage release. */
export function releaseNativeSoundDsp(node: NativeSoundDspReleaseNode, freeStorage: boolean | number, flush: boolean | number,
  dispatch: NativeSoundDspReleaseDispatch): number {
  const id = node.id;
  const synchronized = Number(flush) & 0xff;
  let result = dispatch.removeFromChain(id, synchronized);
  if (result) {
    result = dispatch.disconnectAll(id, synchronized);
    if (result) return result;
  }
  result = dispatch.releaseScratch(id);
  if (result) return result;
  const callback = node.callback;
  if (callback) {
    node.owner = id;
    callback(node);
  }
  if (Number(freeStorage) & 0xff) dispatch.freeStorage(id);
  return 0;
}
