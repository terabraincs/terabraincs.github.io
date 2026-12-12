import { cloudflareAssetUrl, pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";
import { loadCloudflareIndex, loadCloudflareZip, type CloudflareArchive } from "@/lib/cloudflareZip";
import { localImagePath } from "@/lib/mainImageAssets";
import { loadCloudflareGuideImage } from "@/lib/cloudflareGuide";
import { loadCloudflareMinigameImage } from "@/lib/cloudflareMinigameImages";
import { loadCloudflareSkillIcon } from "@/lib/cloudflareSkillIcons";
import { minigameArchiveImagePath } from "@/lib/minigameAssets";
import siteImagePaths from "@/lib/data/cloudflare-site-images.json";

const catalogPaths = {
  tiles: "/tiles/tile-index.json",
  guide: "/guide/guide-index.json",
  jukebox: "/jukebox-images/image-index.json",
  shipTypes: "/ship-types/icon-index.json",
  equipmentSets: "/equipment-sets/icon-index.json",
  equipmentFrames: "/equipment-frames/icon-index.json",
  unitTypes: "/unit-types/icon-index.json",
  cutscenes: "/cutscene-originals/image-index.json",
  commonUi: "/ui/icon-index.json",
  storyUi: "/story-ui/image-index.json",
  storyEffects: "/story-effects/asset-index.json",
  siteImages: "/site-images/image-index.json",
  unitSkills: "/unit-skills/icon-index.json",
} as const;
const siteImages = new Set(siteImagePaths);

export type ImageCatalog = keyof typeof catalogPaths | "minigame";
type Entry = { path?: string; archive?: string; member?: string };
type Catalog = {
  assets: Record<string, Entry>;
  aliases?: Record<string, string>;
  archive?: CloudflareArchive;
  archives?: Record<string, Omit<CloudflareArchive, "path"> & { path?: string }>;
};

export function cloudflareImageCatalog(src: string, includeStory = false): ImageCatalog | null {
  const path = localImagePath(src);
  if (siteImages.has(path)) return "siteImages";
  if (minigameArchiveImagePath(path)) return "minigame";
  if (path.startsWith("/unit/unit_skill/")) return "unitSkills";
  if (path.startsWith("/guide/images/")) return "guide";
  if (path.startsWith("/music/")) return "jukebox";
  if (path.startsWith("/ship/ship_type/")) return "shipTypes";
  if (path.startsWith("/equipment/equip_set/")) return "equipmentSets";
  if (path.startsWith("/equipment/equip_background/")) return "equipmentFrames";
  if (path.startsWith("/unit/unit_type/")) return "unitTypes";
  if (path.startsWith("/unit/unit_bg/")
    || path === "/collection/trophy/ui/NKM_UI_UNIT_SELECT_LIST_TAP_ICON_TROPHY.png"
    || path === "/story/common-ui/NKM_UI_HOYKEY_BG.png"
    || path === "/tools/squad-tools.svg" || path === "/tools/image-maker.svg") return "commonUi";
  if (/^\/ui\/(?:NKM_UI_COMMON_ICON_SEARCH|AB_UI_NKM_UI_LEADER_BOARD_TIME_ICON|AB_UI_COLLECTION_ICON_(?:PLAY|PAUSE)|rank\/BANNER_COMMON_PREFAB_RANK_(?:N|R|SR|SSR))\.png$/u.test(path)) return "commonUi";
  if (/^\/story\/reader\/(backgrounds|images)\//u.test(path)) return "cutscenes";
  if (/^\/(unit\/unit_face|operator\/(?:operator_face|operator_icon)|equipment\/equip_image|cutscenes\/thumbnails|collection\/(?:trophy\/face_cards|title|emblem|frame)|ship\/ship_ilust)\//u.test(path)) return "tiles";
  if (includeStory) {
    if (path.startsWith("/story/reader/gameobjects/")) return "storyEffects";
    if (/^\/story\/(?:map-ui|map-buttons|detail-ui|seasonal-ui|detail-thumbnails|reader\/(?:ui|episodes))\//u.test(path)) return "storyUi";
  }
  return null;
}

function mime(path: string) {
  if (/\.json$/iu.test(path)) return "application/json";
  if (/\.svg$/iu.test(path)) return "image/svg+xml";
  if (/\.jpe?g$/iu.test(path)) return "image/jpeg";
  if (/\.webp$/iu.test(path)) return "image/webp";
  return "image/png";
}

export function cloudflareCutsceneOriginalUrl(path: string) {
  return cloudflareAssetUrl(path.split("/").map(encodeURIComponent).join("/"));
}

export async function fetchCloudflareCatalogAsset(path: string, init?: RequestInit, download?: typeof fetch) {
  const fetchAsset = download ?? fetch;
  const direct = pagesRuntimeAssetUrl(path);
  if (direct !== path) return fetchAsset(direct, init);
  const catalog = cloudflareImageCatalog(path, true);
  if (catalog) {
    try {
      const source = await getCloudflareCatalogImage(path, catalog, download);
      init?.signal?.throwIfAborted();
      if (source instanceof Blob) return new Response(source, { headers: { "Content-Type": source.type } });
      if (typeof source === "string") {
        const response = await fetchAsset(source, init);
        if (response.ok) return response;
      }
    } catch (error) {
      init?.signal?.throwIfAborted();
      if (download) throw error;
    }
  }
  return fetchAsset(path, init);
}

export async function setCloudflareImageSource(image: HTMLImageElement, path: string) {
  const direct = pagesRuntimeAssetUrl(path);
  if (direct !== path) {
    image.crossOrigin = "anonymous";
    image.src = direct;
    return;
  }
  const catalog = cloudflareImageCatalog(path, true);
  const source = catalog ? await getCloudflareCatalogImage(path, catalog) : null;
  if (!source) { image.src = path; return; }
  const objectUrl = source instanceof Blob ? URL.createObjectURL(source) : undefined;
  const crossOrigin = image.crossOrigin;
  function cleanup() {
    image.removeEventListener("load", cleanup);
    image.removeEventListener("error", retry, true);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
  function retry(event: Event) {
    event.stopImmediatePropagation();
    cleanup();
    image.crossOrigin = crossOrigin;
    image.src = path;
  }
  image.addEventListener("load", cleanup, { once: true });
  image.addEventListener("error", retry, { once: true, capture: true });
  image.crossOrigin = "anonymous";
  image.src = typeof source === "string" ? source : objectUrl!;
}

export async function getCloudflareCatalogImage(src: string, type: ImageCatalog, download?: typeof fetch): Promise<Blob | string | null> {
  try {
    const direct = pagesRuntimeAssetUrl(src);
    if (direct !== src) return direct;
    if (type === "unitSkills") return await loadCloudflareSkillIcon(undefined, localImagePath(src));
    if (type === "guide") return await loadCloudflareGuideImage(localImagePath(src));
    if (type === "minigame") {
      const memberPath = minigameArchiveImagePath(src);
      return memberPath ? await loadCloudflareMinigameImage(memberPath) : null;
    }
    const indexPath = catalogPaths[type];
    if (type === "siteImages") {
      const published = await loadCloudflareIndex<{ collections?: Record<string, { index: string }> }>("/assets-index.json", download);
      if (published.collections?.["site-images"]?.index !== indexPath.slice(1)) return null;
    }
    const catalog = await loadCloudflareIndex<Catalog>(indexPath, download);
    const source = localImagePath(src);
    const path = catalog.aliases?.[source] ?? source;
    const image = catalog.assets[path];
    if (!image) return null;
    if (image.path) return new URL(image.path, cloudflareAssetUrl(indexPath)).href;
    if (type === "cutscenes") return cloudflareCutsceneOriginalUrl(path);
    const archive = image.archive ? {
      path: image.archive,
      sizeBytes: (catalog.archives?.[image.archive] ?? Object.values(catalog.archives ?? {}).find(item => item.path === image.archive))?.sizeBytes ?? 0,
    } : catalog.archive;
    if (!archive?.sizeBytes || !image.member) return null;
    const zip = await loadCloudflareZip(indexPath, archive, download);
    const bytes = zip.member(image.member);
    return bytes ? new Blob([bytes], { type: mime(image.member) }) : null;
  } catch (error) {
    if (download) throw error;
    return null;
  }
}
