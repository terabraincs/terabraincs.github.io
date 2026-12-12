import { nativeSoundCodecDspIsIdle } from "./characterSpineSoundCodecPool.ts";
import type { NativeSoundCodecDspState } from "./characterSpineSoundCodecPool";
import type { NativeSoundRealInitializeDispatch } from "./characterSpineSoundRealInitialize";

export interface NativeSoundSourcePoolNode { readonly dspState: NativeSoundCodecDspState }
export interface NativeSoundSourcePool<T extends NativeSoundSourcePoolNode> {
  count: number;
  /** Embedded pool20 bytes. Keep their live storage; nonzero means reserved. */
  reservations: number[] | Uint8Array;
  slots: (T | null)[];
}
export interface NativeSoundSourceManager<T extends NativeSoundSourcePoolNode> {
  /** Original embedded pools: type11=9DC0, type7=9EE8, type15=A010. */
  pools: { 7: NativeSoundSourcePool<T>; 11: NativeSoundSourcePool<T>; 15: NativeSoundSourcePool<T> };
}
export type NativeSoundSourceReady<T> = (node: T, output: { value: number }) => number;
const slot = <T extends NativeSoundSourcePoolNode>(pool: NativeSoundSourcePool<T>, index: number): T => {
  const node = pool.slots[index];
  if (!node) throw new Error("Original source pool requires its current DSP slot");
  return node;
};
function firstReady<T extends NativeSoundSourcePoolNode>(pool: NativeSoundSourcePool<T>, ready: NativeSoundSourceReady<T>): number {
  // Both native scans retain the embedded reservation-byte address while
  // reloading count and the slots18 pointer after callbacks.
  const reservations = pool.reservations;
  for (let index = 0; index < (pool.count | 0); index++) {
    const reservation = reservations[index];
    if (reservation === undefined) throw new Error("Missing original source reservation byte");
    if (reservation & 255) continue;
    if (!nativeSoundCodecDspIsIdle(slot(pool, index).dspState)) continue;
    const output = { value: 0 };
    ready(slot(pool, index), output); // vE8 return code does not decide readiness.
    if (output.value & 255) return index;
  }
  return -1;
}

/** Original1703200. Availability never reserves a slot. */
export function checkNativeSoundSourcePool<T extends NativeSoundSourcePoolNode>(pool: NativeSoundSourcePool<T>, ready: NativeSoundSourceReady<T>): 0 | 10 {
  return firstReady(pool, ready) < 0 ? 10 : 0;
}

/** Original1703150. Failure leaves the caller's output unchanged. A successful
 * predicate reserves the scanned index, then reloads that slot for publication. */
export function acquireNativeSoundSourcePool<T extends NativeSoundSourcePoolNode>(pool: NativeSoundSourcePool<T>, output: { value: T | null } | null,
  ready: NativeSoundSourceReady<T>): 0 | 10 {
  const reservations = pool.reservations, index = firstReady(pool, ready);
  if (index < 0) return 10;
  reservations[index] = 1;
  const selected = pool.slots[index];
  if (selected === undefined) throw new Error("Missing original source publication slot");
  if (!output) throw new Error("Original source pool cannot publish to a null output");
  output.value = selected;
  return 0;
}

/** Original16D2570..16D25B2. Unsupported type25 is distinct from exhaustion10. */
export function queryNativeSoundSource<T extends NativeSoundSourcePoolNode>(manager: NativeSoundSourceManager<T>, type: number,
  output: { value: T | null } | null, ready: NativeSoundSourceReady<T>): 0 | 10 | 25 {
  type >>>= 0;
  if (type !== 7 && type !== 11 && type !== 15) return 25;
  return acquireNativeSoundSourcePool(manager.pools[type], output, ready);
}

/** Original1723F60, the observed ADPCM source's vE8 predicate. Other source
 * tables must supply their own verified readiness implementation. */
export function writeNativeSoundAdpcmSourceReady(output: { value: number }): 0 { output.value = 1; return 0; }

export function bindNativeSoundSourcePool<T extends NativeSoundSourcePoolNode & { id: number }>(managerId: number,
  manager: NativeSoundSourceManager<T>, ready: NativeSoundSourceReady<T>): Pick<NativeSoundRealInitializeDispatch, "querySource"> {
  return {
    querySource(id, type, output) {
      if (id !== managerId) throw new Error("Original source manager identity changed");
      return queryNativeSoundSource(manager, type, {
        get value(): T | null { throw new Error("Original source acquisition does not read its output pointer"); },
        set value(node: T | null) { output.value = node?.id ?? null; },
      }, ready);
    },
  };
}
