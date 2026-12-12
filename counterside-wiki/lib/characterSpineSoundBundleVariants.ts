function ascii(value: string): string {
  if (!/^[\x20-\x7e]*$/.test(value)) throw new Error("Unaudited non-ASCII bundle identifier");
  return value;
}

/** AssetBundleManager.GetFolderedBundleName uses OrdinalIgnoreCase prefixes. */
export function nativeFolderedBundleName(name: string): string {
  const lower = ascii(name).toLowerCase();
  if (lower.startsWith("ab_fx")) return `fx/${name}`;
  if (lower.startsWith("ab_ui_shop") || lower.startsWith("package")) return `shop/${name}`;
  if (lower.startsWith("ab_ui_skin_voice") || lower.startsWith("ab_ui_unit_voice")) return `voice/${name}`;
  return name;
}

/** Original ASCII manifest variant selection. Construct a fresh instance when
 * rebuilding the asset catalog; merely assigning ActiveVariants in the client
 * does not invalidate its existing name cache. */
export class CharacterSpineSoundBundleVariants {
  private readonly variants = new Map<string, Set<string>>();
  private readonly cache = new Map<string, string>();
  private active: readonly string[];
  private readonly hasManifest: boolean;
  constructor(manifestVariants: readonly string[] | null, active: readonly string[]) {
    this.hasManifest = manifestVariants !== null;
    this.active = active.map(ascii);
    for (const name of manifestVariants ?? []) {
      const parts = ascii(name).split(".");
      if (parts.length < 2) throw new Error("Original variant entry has no extension");
      const set = this.variants.get(parts[0]) ?? new Set<string>();
      set.add(parts[1]);
      this.variants.set(parts[0], set);
    }
  }
  setActiveVariants(active: readonly string[]): void { this.active = active.map(ascii); }
  resolve(name: string): string {
    ascii(name);
    const cached = this.cache.get(name);
    if (cached !== undefined) return cached;
    const foldered = nativeFolderedBundleName(name);
    // Before manifest initialization, original returns the foldered spelling
    // without lowercasing it or populating the cache.
    if (!this.hasManifest) return foldered;
    const normalized = foldered.toLowerCase();
    const base = normalized.split(".")[0];
    const variants = this.variants.get(base);
    let resolved = normalized;
    if (variants) {
      const preferred = this.active.find(variant => variants.has(variant));
      if (preferred !== undefined) resolved = `${base}.${preferred}`;
      else if (variants.has("asset")) resolved = `${base}.asset`;
    }
    // Original probes the caller spelling above, but writes the normalized,
    // foldered key here. Keep this asymmetry when ActiveVariants changes.
    this.cache.set(normalized, resolved);
    return resolved;
  }
}

/** NKCPatchDownloader.GetFileFullPath, desktop path choice only. The caller
 * supplies exact download/build paths and filesystem existence; OBB is separate. */
export function nativeSoundBundlePath(downloadPath: string, buildPath: string,
  patched: boolean, prologue: boolean, exists: (path: string) => boolean): string {
  if (patched && !prologue && exists(downloadPath)) return downloadPath;
  return exists(buildPath) ? buildPath : "";
}
