import type { SpineModel } from "@/components/SpineViewer";
import { cloudflareImageCatalog, getCloudflareCatalogImage } from "./cloudflareCatalogImages";
import { pagesRuntimeAssetUrl } from "./cloudflareAssets";
import { cloudflareImageUrl } from "./cloudflareDirectAssets";
import { loadCloudflareSpine } from "./cloudflareSpine";
import { loadCharacterSpineEffectTexture } from "./cloudflareSpineEffects";
import { sharedSpineEffectAssetUrl, sharedSpineEffectTextureUrl } from "./spineEffectAssetUrl";

export async function readSpineAsset(url: string, signal: AbortSignal, download = fetch) {
  const response = await download(url, { signal });
  if (!response.ok) throw new Error(`스파인 파일 요청 실패 (HTTP ${response.status}): ${url}`);
  return response;
}

export function loadSpineImage(url: string, signal: AbortSignal) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    signal.throwIfAborted();
    const image = new Image();
    function abort() {
      image.src = "";
      reject(signal.reason);
    }
    image.onload = () => {
      signal.removeEventListener("abort", abort);
      resolve(image);
    };
    image.onerror = () => {
      signal.removeEventListener("abort", abort);
      reject(new Error(`텍스처를 불러오지 못했습니다: ${url}`));
    };
    signal.addEventListener("abort", abort, { once: true });
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.src = url;
  });
}

async function loadBlobImage(blob: Blob, signal: AbortSignal) {
  const url = URL.createObjectURL(blob);
  try { return await loadSpineImage(url, signal); }
  finally { URL.revokeObjectURL(url); }
}

export async function loadSpinePreviewImage(url: string, signal: AbortSignal, download?: typeof fetch) {
  if (!download || url.startsWith("blob:")) return loadSpineImage(url, signal);
  return loadBlobImage(await (await readSpineAsset(url, signal, download)).blob(), signal);
}

export async function readSpinePreviewTexture(url: URL, signal: AbortSignal, download?: typeof fetch) {
  return await loadCharacterSpineEffectTexture(url, signal, download)
    ?? (await readSpineAsset(sharedSpineEffectTextureUrl(url), signal, download)).blob();
}

export async function loadSpineEffectImage(url: string, signal: AbortSignal, download?: typeof fetch) {
  const texture = await loadCharacterSpineEffectTexture(new URL(url, window.location.href), signal, download);
  return texture ? loadBlobImage(texture, signal) : loadSpinePreviewImage(url, signal, download);
}

export async function loadSpineModelAssets(model: SpineModel, signal: AbortSignal, download?: typeof fetch) {
  const hosted = await loadCloudflareSpine(model, signal, download);
  if (hosted) {
    try {
      return { jsonText: hosted.jsonText, atlasText: hosted.atlasText,
        image: await loadBlobImage(hosted.texture, signal) };
    } catch (error) {
      signal.throwIfAborted();
      if (download) throw error;
    }
  }

  const resolve = (url: string) => pagesRuntimeAssetUrl(sharedSpineEffectAssetUrl(url));
  return loadLooseSpineAssets(resolve(model.jsonUrl), resolve(model.atlasUrl), resolve(model.textureUrl), signal, download);
}

export async function loadLooseSpineAssets(jsonUrl: string, atlasUrl: string, textureUrl: string,
  signal: AbortSignal, download?: typeof fetch) {
  const [jsonText, atlasText, image] = await Promise.all([
    readSpineAsset(jsonUrl, signal, download).then(response => response.text()),
    readSpineAsset(atlasUrl, signal, download).then(response => response.text()),
    loadSpinePreviewImage(textureUrl, signal, download),
  ]);
  return { jsonText, atlasText, image };
}

export async function loadSpineCardImage(source: string, signal: AbortSignal, download?: typeof fetch) {
  const directUrl = cloudflareImageUrl(pagesRuntimeAssetUrl(source));
  const catalog = directUrl === source ? cloudflareImageCatalog(source) : null;
  const resolved = catalog ? await getCloudflareCatalogImage(source, catalog, download) : directUrl;
  signal.throwIfAborted();
  const blob = resolved instanceof Blob ? resolved
    : download ? await (await readSpineAsset(resolved ?? source, signal, download)).blob() : undefined;
  const objectUrl = blob && URL.createObjectURL(blob);
  const url = objectUrl || (typeof resolved === "string" ? resolved : source);
  try {
    return { url, objectUrl, image: await loadSpineImage(url, signal) };
  } catch (error) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    throw error;
  }
}
