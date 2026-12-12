export interface NativeSoundResourceIdentity {
  readonly bundle: string;
  readonly asset: string;
}

/** NKCAssetResourceManager naming, before bundle variant/path resolution and loading.
 * Client sound identifiers audited by the extractor are ASCII. C# culture-sensitive
 * casing of other alphabets is deliberately outside this interface's supported scope. */
export class CharacterSpineSoundResourceNames {
  private readonly files = new Map<string, string>();
  private readonly localized: ReadonlySet<string>;
  constructor(rows: readonly (readonly [string, string])[], localized: readonly string[]) {
    for (const [asset, bundle] of rows) {
      this.ascii(asset); this.ascii(bundle);
      // LoadAssetBundleNamingFromLua logs a duplicate and retains its first entry.
      if (!this.files.has(asset)) this.files.set(asset, bundle);
    }
    for (const name of localized) this.ascii(name);
    this.localized = new Set(localized);
  }
  private ascii(name: string): void {
    if (!/^[\x20-\x7e]*$/.test(name)) throw new Error("Unaudited non-ASCII client resource identifier");
  }
  bundleFor(asset: string): string {
    this.ascii(asset);
    return this.files.get(asset) ?? "";
  }
  isLocalized(bundle: string, asset: string): boolean {
    this.ascii(bundle); this.ascii(asset);
    return this.localized.has(`${bundle.toLowerCase()}_loc@${asset}`);
  }
  /** IsBundleExists preserves asset case. The callback is the actual bundle
   * variant/path resolver, not an inferred filesystem extension. */
  exists(bundle: string, asset: string, bundleExists: (bundle: string) => boolean): boolean {
    const name = this.isLocalized(bundle, asset) ? `${bundle.toLowerCase()}_loc` : bundle.toLowerCase();
    return bundleExists(name);
  }
  remap(bundle: string, asset: string, bundleExists: (bundle: string) => boolean): string {
    if (this.isLocalized(bundle, asset)) {
      const localized = `${bundle.toLowerCase()}_loc`;
      if (bundleExists(localized)) return localized;
    }
    return bundle.toLowerCase();
  }
  /** OpenResource lowercases bundle and uppercases asset BEFORE its local check.
   * Its missing-local branch logs then loads the base bundle. */
  resourceIdentity(bundle: string, asset: string, bundleExists: (bundle: string) => boolean): NativeSoundResourceIdentity {
    this.ascii(bundle); this.ascii(asset);
    const normalizedAsset = asset.toUpperCase();
    return { bundle: this.remap(bundle.toLowerCase(), normalizedAsset, bundleExists), asset: normalizedAsset };
  }
  /** Asset-only PlaySound resolves the exact name, checks existence with the
   * original casing, then calls OpenResource. No missing-name fallback. */
  soundIdentity(asset: string, bundleExists: (bundle: string) => boolean): NativeSoundResourceIdentity | null {
    const bundle = this.bundleFor(asset);
    if (!bundle || !this.exists(bundle, asset, bundleExists)) return null;
    return this.resourceIdentity(bundle, asset, bundleExists);
  }
}
