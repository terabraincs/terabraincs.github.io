import type { CharacterSpineSoundAssets } from "./characterSpineSoundAssets";
import type { NativeSoundSessionLookup } from "./characterSpineSoundSessionStream";

/** A serializable, fully prepared query set for one immutable voice/skin context.
 * Empty asset-only mappings and unavailable bundles remain distinct from an
 * available resource with clip=null. No RNG or playback clock is advanced. */
export interface NativeSoundSessionAssets {
  readonly soundBundles: readonly (readonly [string, string])[];
  readonly lookups: readonly NativeSoundSessionLookup[];
}
export async function prepareCharacterSpineSoundSessionAssets(assets: CharacterSpineSoundAssets,
  soundNames: readonly string[], signal?: AbortSignal): Promise<NativeSoundSessionAssets> {
  const names = [...new Set(soundNames)];
  await assets.prepare(names, signal);
  signal?.throwIfAborted();
  const soundBundles: [string, string][] = [], lookups: NativeSoundSessionLookup[] = [];
  for (const asset of names) {
    const bundle = assets.names.bundleFor(asset);
    soundBundles.push([asset, bundle]);
    if (!bundle) continue;
    const available = assets.isBundleAvailable(bundle, asset);
    lookups.push({ bundle, asset, available, resource: available ? assets.getResource(bundle, asset) : null });
  }
  return { soundBundles, lookups };
}
