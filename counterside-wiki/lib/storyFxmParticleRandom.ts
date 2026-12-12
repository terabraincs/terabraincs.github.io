const layers = new WeakMap<object, { seed: number; values: Map<number, Float64Array> }>();

// STV-PERF-022: this is a pure indexed hash, not a stateful RNG stream.
// Keep float64 precision and the exact original integer operations/division.
function sample(seed: number, particleIndex: number, channel: number) {
  let value = (seed ^ Math.imul(particleIndex + 0x6d2b79f5, 0x1b873593) ^
    Math.imul(channel + 1, 0x85ebca6b)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d) >>> 0;
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b) >>> 0;
  return ((value ^ (value >>> 16)) >>> 0) / 0x1_0000_0000;
}
export function getStoryParticleRandomSamples(layer: { randomSeed: number }, particleIndex: number) {
  let cache = layers.get(layer);
  if (!cache || !Object.is(cache.seed, layer.randomSeed)) {
    cache = { seed: layer.randomSeed, values: new Map() }; layers.set(layer, cache);
  }
  let values = cache.values.get(particleIndex);
  if (!values) {
    values = new Float64Array(34);
    for (let channel = 0; channel < values.length; channel++) values[channel] = sample(layer.randomSeed, particleIndex, channel);
    cache.values.set(particleIndex, values);
    if (cache.values.size > 512) cache.values.delete(cache.values.keys().next().value!);
  }
  return values;
}
