// STV-GO-004: the two fixed WAVE renderers share CMN_DISTORTION_LINE_00.
// Native backbuffer probes keep their original Renderer/material identities and
// depth. At the same sortingOrder they share one GrabPass and draw in reverse
// source order; different sortingOrder values start separate captures.
// This contract is for these WAVE prefabs, not a general Unity renderer sorter.
export function getStoryWaveDistortionBatches<T extends { sortingOrder: number }>(layers: readonly T[]): T[][] {
  const groups = new Map<number, T[]>();
  for (const layer of layers) {
    const group = groups.get(layer.sortingOrder) ?? [];
    group.push(layer);
    groups.set(layer.sortingOrder, group);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left - right)
    .map(([, group]) => group.slice().reverse());
}
