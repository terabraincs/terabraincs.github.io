// STV-PERF-025: source layers are immutable for this FXM player's lifetime.
// This cache holds only pure birth/seed values, never age-dependent state.
export function createStoryParticleInvariantCache<Layer extends { randomSeed: number }, Value>(
  calculate: (layer: Layer, samples: Float64Array) => Value,
) {
  const layers = new WeakMap<Layer, { seed: number; values: Map<number, Value> }>();
  return (layer: Layer, index: number, samples: Float64Array) => {
    let cache = layers.get(layer);
    if (!cache || !Object.is(cache.seed, layer.randomSeed)) {
      cache = { seed: layer.randomSeed, values: new Map() };
      layers.set(layer, cache);
    }
    let value = cache.values.get(index);
    if (value === undefined) {
      value = calculate(layer, samples);
      cache.values.set(index, value);
      // Storage bound only; every particle is still evaluated and drawn.
      if (cache.values.size > 512) cache.values.delete(cache.values.keys().next().value!);
    }
    return value;
  };
}
