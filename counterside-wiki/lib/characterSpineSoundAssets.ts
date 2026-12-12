import { CharacterSpineSoundResourceNames, type NativeSoundResourceIdentity } from "./characterSpineSoundResourceNames.ts";
import { CharacterSpineSoundBundleVariants } from "./characterSpineSoundBundleVariants.ts";
import { nativeSoundIsRightSkin, nativeSoundNamesForSkin, readNativeSoundEvent } from "./characterSpineSound.ts";
import type { CharacterSpineRuntimeEvent } from "./characterSpineEffectData";

export interface NativeSoundPcmAsset {
  readonly url: string;
  readonly format: "s16le" | "f32le";
  readonly sampleRate: number;
  readonly channels: 1;
  readonly frames: number;
  readonly sha256: string;
  readonly floatSha256: string;
}
export interface NativeSoundAssetCatalog {
  readonly schemaVersion: 2;
  readonly naming: { readonly rows: readonly (readonly [string, string])[]; readonly localized: readonly string[] };
  readonly variants: readonly string[];
  readonly profiles: readonly { readonly id: string; readonly active: readonly string[]; readonly bundles: readonly string[] }[];
  readonly bundles: Readonly<Record<string, {
    readonly sha256: string;
    readonly clips: Readonly<Record<string, string | null>>;
    readonly originals: Readonly<Record<string, { readonly pathId: string; readonly tree: NativeSoundAudioClipTree } | null>>;
  }>>;
  readonly pcm: Readonly<Record<string, NativeSoundPcmAsset>>;
}
/** Serialized AudioClip fields, not settings inferred from decoded PCM. */
export interface NativeSoundAudioClipTree {
  readonly m_Name: string;
  readonly m_LoadType: number;
  readonly m_Channels: number;
  readonly m_Frequency: number;
  readonly m_BitsPerSample: number;
  readonly m_Length: number;
  readonly m_IsTrackerFormat: boolean;
  readonly m_Ambisonic: boolean;
  readonly m_SubsoundIndex: number;
  readonly m_PreloadAudioData: boolean;
  readonly m_LoadInBackground: boolean;
  readonly m_Legacy3D: boolean;
  readonly m_Resource: { readonly m_Source: string; readonly m_Offset: number; readonly m_Size: number };
  readonly m_CompressionFormat: number;
}
export interface NativeSoundOriginalClip {
  readonly bundleFile: string;
  readonly bundleSha256: string;
  readonly pathId: string;
  readonly tree: NativeSoundAudioClipTree;
}
/** PCM-only fixtures have no original clip. A native allocator must not infer
 * their load type or codec from the sample array or its storage format. */
export interface NativePreparedPcmClip {
  readonly pcm: Float32Array;
  readonly sampleRate: number;
  readonly original?: NativeSoundOriginalClip;
}
export interface NativePreparedOriginalClip extends NativePreparedPcmClip { readonly original: NativeSoundOriginalClip }
export interface NativePreparedSoundResource {
  readonly identity: NativeSoundResourceIdentity;
  readonly clip: NativePreparedOriginalClip | null;
}
type SoundRows = { readonly statesByName: Readonly<Record<string, { readonly events: Readonly<Record<string, readonly CharacterSpineRuntimeEvent[]>> }>>;
  readonly damageEffects: Readonly<Record<string, { readonly statesByName: Readonly<Record<string, { readonly events: Readonly<Record<string, readonly CharacterSpineRuntimeEvent[]>> }>>;
    readonly deathEvents?: Readonly<Record<string, readonly CharacterSpineRuntimeEvent[]>> }>> };

/** Prepare every possible sound of the selected skin without applying events or
 * consuming the combat RNG. Runtime conditions still execute on the game clock. */
export function collectNativeUnitSoundNames(data: SoundRows, skinId: number): readonly string[] {
  const names = new Set<string>();
  const add = (events: readonly CharacterSpineRuntimeEvent[]) => {
    for (const raw of events) {
      const event = readNativeSoundEvent(raw);
      if (nativeSoundIsRightSkin(event, skinId)) for (const name of nativeSoundNamesForSkin(event, skinId)) names.add(name);
    }
  };
  for (const state of Object.values(data.statesByName)) add(state.events.m_listNKMEventSound ?? []);
  for (const effect of Object.values(data.damageEffects)) {
    for (const state of Object.values(effect.statesByName)) add(state.events.m_listNKMEventSound ?? []);
    add(effect.deathEvents?.m_listNKMDieEventSound ?? []);
  }
  return [...names];
}

function key(identity: NativeSoundResourceIdentity): string { return `${identity.bundle}@${identity.asset}`; }
const hex = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map(value => value.toString(16).padStart(2, "0")).join("");

/** Decode serialized PCM bytes at the original rate. AudioContext.decodeAudioData
 * is intentionally absent because it resamples into the context's output rate. */
export async function decodeNativeSoundPcm(bytes: ArrayBuffer, asset: NativeSoundPcmAsset): Promise<NativePreparedPcmClip> {
  const width = asset.format === "s16le" ? 2 : asset.format === "f32le" ? 4 : 0;
  if (!width || asset.channels !== 1 || !Number.isSafeInteger(asset.frames) || asset.frames <= 0 ||
      !Number.isSafeInteger(asset.sampleRate) || asset.sampleRate < 3642 || asset.sampleRate > 48000 || bytes.byteLength !== asset.frames * width)
    throw new Error("Invalid original sound PCM descriptor");
  if (hex(await crypto.subtle.digest("SHA-256", bytes)) !== asset.sha256) throw new Error("Original sound PCM bytes changed");
  const view = new DataView(bytes), pcm = new Float32Array(asset.frames);
  const canonical = new ArrayBuffer(asset.frames * 4), canonicalView = new DataView(canonical);
  for (let index = 0; index < pcm.length; index++) {
    const value = width === 2 ? view.getInt16(index * 2, true) / 32768 : view.getFloat32(index * 4, true);
    if (!Number.isFinite(value)) throw new Error("Nonfinite original sound sample");
    pcm[index] = value; canonicalView.setFloat32(index * 4, value, true);
  }
  if (hex(await crypto.subtle.digest("SHA-256", canonical)) !== asset.floatSha256) throw new Error("Original sound sample conversion changed");
  return { pcm, sampleRate: asset.sampleRate };
}

/** Catalog context is immutable. Construct a fresh instance for a newly prepared
 * voice profile; do not silently invalidate the original variant name cache. */
export class CharacterSpineSoundAssets {
  readonly names: CharacterSpineSoundResourceNames;
  private readonly variants: CharacterSpineSoundBundleVariants;
  private readonly available: ReadonlySet<string>;
  private readonly catalog: NativeSoundAssetCatalog;
  private readonly resources = new Map<string, NativePreparedSoundResource>();
  private readonly clips = new Map<string, NativePreparedPcmClip>();
  constructor(catalog: NativeSoundAssetCatalog, profileId: string) {
    if (catalog.schemaVersion !== 2) throw new Error("Unsupported original sound catalog: audited AudioClip metadata is required");
    const profile = catalog.profiles.find(profile => profile.id === profileId);
    if (!profile) throw new Error("Original voice profile is absent from the sound catalog");
    this.catalog = catalog; this.names = new CharacterSpineSoundResourceNames(catalog.naming.rows, catalog.naming.localized);
    this.variants = new CharacterSpineSoundBundleVariants(catalog.variants, profile.active);
    this.available = new Set(profile.bundles);
  }
  private bundleExists = (bundle: string): boolean => this.available.has(this.variants.resolve(bundle));
  isBundleAvailable(bundle: string, asset: string): boolean { return this.names.exists(bundle, asset, this.bundleExists); }
  resolveResource(bundle: string, asset: string): { readonly identity: NativeSoundResourceIdentity; readonly clipId: string | null;
    readonly bundleFile: string; readonly original: NativeSoundOriginalClip | null } {
    const identity = this.names.resourceIdentity(bundle, asset, this.bundleExists), bundleFile = this.variants.resolve(identity.bundle);
    const source = this.catalog.bundles[bundleFile];
    if (!source || !Object.hasOwn(source.clips, identity.asset)) throw new Error(`Unaudited original sound resource: ${bundleFile}/${identity.asset}`);
    const clipId = source.clips[identity.asset], entry = source.originals?.[identity.asset];
    if (clipId === null) {
      if (entry !== null) throw new Error("Missing sound clip has inconsistent original metadata");
      return { identity, bundleFile, clipId, original: null };
    }
    const tree = entry?.tree, pcm = this.catalog.pcm[clipId];
    if (!entry || !tree || !pcm || !/^[a-f0-9]{64}$/.test(source.sha256) || !/^-?\d+$/.test(entry.pathId) ||
        BigInt.asIntN(64, BigInt(entry.pathId)).toString() !== entry.pathId || tree.m_Name !== identity.asset ||
        tree.m_Channels !== pcm.channels || tree.m_Frequency !== pcm.sampleRate ||
        ![tree.m_LoadType, tree.m_CompressionFormat, tree.m_SubsoundIndex].every(value => Number.isSafeInteger(value) && value >= 0) ||
        !Number.isSafeInteger(tree.m_BitsPerSample) || tree.m_BitsPerSample <= 0 || !Number.isFinite(tree.m_Length) || tree.m_Length <= 0 ||
        ![tree.m_IsTrackerFormat, tree.m_Ambisonic, tree.m_PreloadAudioData, tree.m_LoadInBackground, tree.m_Legacy3D]
          .every(value => typeof value === "boolean") || !tree.m_Resource || typeof tree.m_Resource.m_Source !== "string" ||
        !tree.m_Resource.m_Source || !Number.isSafeInteger(tree.m_Resource.m_Offset) || tree.m_Resource.m_Offset < 0 ||
        !Number.isSafeInteger(tree.m_Resource.m_Size) || tree.m_Resource.m_Size <= 0)
      throw new Error(`Invalid original AudioClip metadata: ${bundleFile}/${identity.asset}`);
    const original = Object.freeze({ bundleFile, bundleSha256: source.sha256, pathId: entry.pathId,
      tree: Object.freeze({ ...tree, m_Resource: Object.freeze({ ...tree.m_Resource }) }) });
    return { identity, bundleFile, clipId, original };
  }
  getResource(bundle: string, asset: string): NativePreparedSoundResource {
    const { identity } = this.resolveResource(bundle, asset), value = this.resources.get(key(identity));
    if (!value) throw new Error(`Sound must be prepared before advancing combat: ${identity.bundle}/${identity.asset}`);
    return value;
  }
  async prepare(soundNames: readonly string[], signal?: AbortSignal): Promise<void> {
    const wanted = new Map<string, ReturnType<CharacterSpineSoundAssets["resolveResource"]>>();
    for (const name of soundNames) {
      const bundle = this.names.bundleFor(name);
      if (!bundle || !this.isBundleAvailable(bundle, name)) continue;
      const resolution = this.resolveResource(bundle, name); wanted.set(key(resolution.identity), resolution);
    }
    const ids = [...new Set([...wanted.values()].flatMap(row => row.clipId === null || this.clips.has(row.clipId) ? [] : [row.clipId]))];
    const decoded = new Map<string, NativePreparedPcmClip>();
    let cursor = 0;
    await Promise.all(Array.from({ length: Math.min(6, ids.length) }, async () => {
      while (cursor < ids.length) {
        signal?.throwIfAborted();
        const id = ids[cursor++], asset = this.catalog.pcm[id];
        if (!asset) throw new Error(`Missing original PCM descriptor: ${id}`);
        const response = await fetch(asset.url, { signal });
        if (!response.ok) throw new Error(`Original sound PCM HTTP ${response.status}: ${asset.url}`);
        decoded.set(id, await decodeNativeSoundPcm(await response.arrayBuffer(), asset));
      }
    }));
    signal?.throwIfAborted();
    // Publish readiness only after every required fetch and hash check succeeds.
    for (const [id, value] of decoded) this.clips.set(id, value);
    for (const [id, row] of wanted) if (!this.resources.has(id)) this.resources.set(id, { identity: row.identity,
      // Share sample storage only. AudioClip identity and load settings belong
      // to the original bundle/pathId, even when another clip has identical PCM.
      clip: row.clipId === null ? null : Object.freeze({ ...this.clips.get(row.clipId)!, original: row.original! }) });
  }
}
