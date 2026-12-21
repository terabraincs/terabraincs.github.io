import type { SpineModel } from "@/components/SpineViewer";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "./cloudflareZip.ts";
import { sharedSpineEffectAssetUrl } from "./spineEffectAssetUrl";

type ModelArchive = {
  archive: CloudflareArchive;
  textureArchive?: CloudflareArchive;
  members: { json: string; atlas: string; texture: string };
};
type SpineIndex = { format: string; models: Record<string, ModelArchive> };
export const spineIndexPath = "/spine/spine-index.json";

export async function loadCloudflareSpineTextureMember(archivePath: string, member: string, signal: AbortSignal, download?: typeof fetch) {
  const index = await loadCloudflareIndex<SpineIndex>(spineIndexPath, download);
  signal.throwIfAborted();
  const archive = index.format === "zip-stored" && Object.values(index.models)
    .filter(model => model.members.texture === member)
    .map(model => model.textureArchive ?? model.archive)
    .find(archive => archive.path === archivePath);
  if (!archive) throw new Error(`Missing Spine texture archive: ${member}`);
  const zip = await loadCloudflareZip(spineIndexPath, archive, download);
  signal.throwIfAborted();
  return zip.member(member);
}

type HostedModel = Pick<SpineModel, "kind" | "id" | "jsonUrl" | "atlasUrl" | "textureUrl">;

function findModel(index: SpineIndex, model: HostedModel) {
  const source = index.models[model.id];
  if (index.format !== "zip-stored" || !source?.archive.path.startsWith("packs/")) return null;
  const { json, atlas, texture } = source.members;
  if (sharedSpineEffectAssetUrl(model.jsonUrl) !== sharedSpineEffectAssetUrl("/" + json)
    || sharedSpineEffectAssetUrl(model.atlasUrl) !== sharedSpineEffectAssetUrl("/" + atlas)
    || sharedSpineEffectAssetUrl(model.textureUrl) !== sharedSpineEffectAssetUrl("/" + texture)) return null;
  return source;
}

export async function preloadSpineArchive(model: HostedModel) {
  if (model.kind !== "spine") return;
  const source = findModel(await loadCloudflareIndex<SpineIndex>(spineIndexPath), model);
  if (source) await loadCloudflareZip(spineIndexPath, source.archive);
}

export async function loadCloudflareSpine(model: HostedModel, signal?: AbortSignal, download?: typeof fetch) {
  if (model.kind !== "spine") return null;
  try {
    signal?.throwIfAborted();
    const index = await loadCloudflareIndex<SpineIndex>(spineIndexPath, download);
    signal?.throwIfAborted();
    const source = findModel(index, model);
    if (!source) return null;
    const { json, atlas, texture } = source.members;
    const zip = await loadCloudflareZip(spineIndexPath, source.archive, download);
    signal?.throwIfAborted();
    const skeleton = zip.member(json), atlasData = zip.member(atlas), textureData = zip.member(texture);
    if (!skeleton || !atlasData || !textureData) return null;
    const text = new TextDecoder("utf-8", { fatal: true });
    return { jsonText: text.decode(skeleton), atlasText: text.decode(atlasData),
      texture: new Blob([textureData], { type: "image/png" }) };
  } catch (error) {
    signal?.throwIfAborted();
    if (download) throw error;
    return null;
  }
}
