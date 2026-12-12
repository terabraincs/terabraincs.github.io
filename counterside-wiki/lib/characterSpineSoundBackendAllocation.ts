import { queryNativeSoundRealPlaying, queryNativeSoundVirtualPlaying } from "./characterSpineSoundPlayingQuery.ts";
import type { NativeSoundRealPlayingState } from "./characterSpineSoundPlayingQuery";

export interface NativeSoundAllocationBackend extends NativeSoundRealPlayingState {
  readonly id: number;
  readonly kind: "real" | "virtual";
}
export interface NativeSoundBackendPool<T extends NativeSoundAllocationBackend = NativeSoundAllocationBackend> {
  count: number;
  /** Original pool+20 pointer array. Its entries are the live backend objects. */
  slots: (T | null)[];
}
export interface NativeSoundAllocationCount { value: number }

/** Original17205C0. The caller owns the output slots and optional count word;
 * preserve partial output, aliases and count words left untouched on errors.
 * No backend is created here: the original manager supplies its initialized pool. */
export function acquireNativeSoundBackends<T extends NativeSoundAllocationBackend>(pool: NativeSoundBackendPool<T>,
  output: (T | null)[] | null, index: number, requested: number, count: NativeSoundAllocationCount | null, allowFlag1000: number): number {
  if (!output) { if (count) count.value = 0; return 37; }
  index |= 0; requested |= 0;
  const slot = (index: number): T => {
    const backend = pool.slots[index];
    if (!backend) throw new Error("Native backend allocation requires an initialized pool slot");
    return backend;
  };
  let acquired = 0;
  if (index === -1) {
    for (let current = 0; current < pool.count; current++) {
      const backend = slot(current);
      if (backend.flags & 0x110 || backend.flags & 0x1000 && !(allowFlag1000 & 0xff)) continue;
      const playing = { value: 0 };
      const result = backend.kind === "real" ? queryNativeSoundRealPlaying(backend, playing) : queryNativeSoundVirtualPlaying(backend, playing);
      if (result || playing.value & 0xff) continue;
      // The native code reloads the pool slot for each write, then publishes it.
      slot(current).flags = (slot(current).flags | 0x10) >>> 0;
      slot(current).flags = (slot(current).flags | 0x100) >>> 0;
      slot(current).flags = (slot(current).flags & ~0x80) >>> 0;
      slot(current).flags = (slot(current).flags & ~0x1000) >>> 0;
      output[acquired++] = slot(current);
      if (acquired === requested) { if (count) count.value = acquired; return 0; }
    }
  } else if (index >= 0 && index < pool.count) {
    // The indexed path neither queries playing nor clears1000 nor writes count.
    if (requested > 1) return 10;
    slot(index).flags = (slot(index).flags | 0x10) >>> 0;
    slot(index).flags = (slot(index).flags | 0x100) >>> 0;
    slot(index).flags = (slot(index).flags & ~0x80) >>> 0;
    output[0] = slot(index);
    return 0;
  }
  // Roll back reservations, but retain pointers already written and the number
  // found. In particular, a permitted1000 flag is not restored after failure.
  for (let current = 0; current < acquired; current++) {
    const backend = output[current];
    if (!backend) continue;
    backend.flags = (backend.flags & ~0x10) >>> 0;
    backend.flags = (backend.flags & ~0x100) >>> 0;
    backend.flags = (backend.flags | 0x80) >>> 0;
  }
  if (count) count.value = acquired;
  return 10;
}

/** Original virtual-manager table18A78A8 slot8 ->1720AA0. Unlike a direct
 * pool call, invalid output or absent pool leaves the count word unchanged.
 * mode and value20 are unused by this original implementation. */
export function allocateNativeSoundManagerBackends<T extends NativeSoundAllocationBackend>(
  manager: { pool: NativeSoundBackendPool<T> | null }, _mode: number, output: (T | null)[] | null,
  requested: number, _value20: number, count: NativeSoundAllocationCount | null, allowFlag1000: number): number {
  if (!output) return 37;
  if (!manager.pool) return 10;
  return acquireNativeSoundBackends(manager.pool, output, -1, requested, count, allowFlag1000);
}

/** Force-virtual's allocator port receives the same backend allocation object
 * that settings/playing/stop observe. Additional live fields remain on T. */
export function bindNativeSoundBackendAllocator<T extends NativeSoundAllocationBackend>(manager: { pool: NativeSoundBackendPool<T> | null }) {
  return (mode: number, requested: number, value20: number, count: null, allowFlag1000: number): { result: number; backend: T | null } => {
    const output: (T | null)[] = [null];
    const result = allocateNativeSoundManagerBackends(manager, mode, output, requested, value20, count, allowFlag1000);
    return { result, backend: output[0] };
  };
}
