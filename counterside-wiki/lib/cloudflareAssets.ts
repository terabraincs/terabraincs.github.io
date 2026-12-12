import runtime from "./data/pages-runtime-assets.json" with { type: "json" };

export const cloudflareAssetOrigin = "https://cside-assets.pages.dev";

export function cloudflareAssetUrl(pathname: string) {
  return new URL(pathname, cloudflareAssetOrigin).href;
}

const existing = new Set<string>(runtime.existing);
const assets: Readonly<Record<string, string>> = runtime.assets;
const animations: Readonly<Record<string, { parts: string[]; bytes: number; sha256: string }>> = runtime.animations;

export function pagesRuntimeAssetUrl(url: string) {
  if (!url.startsWith("/") || url.startsWith("//")) return url;
  const separator = url.search(/[?#]/u);
  const pathname = separator === -1 ? url : url.slice(0, separator);
  const suffix = separator === -1 ? "" : url.slice(separator);
  let source: string;
  try { source = decodeURI(pathname); } catch { return url; }
  const remote = assets[source] ?? (existing.has(source) ? source.split("/").map(encodeURIComponent).join("/") : undefined);
  return remote ? cloudflareAssetUrl(remote) + suffix : url;
}

export function hasPagesRuntimeAnimation(url: string) {
  return Object.hasOwn(animations, url);
}

export async function loadPagesRuntimeAnimation(url: string) {
  const animation = animations[url];
  if (!animation) return null;
  const parts = await Promise.all(animation.parts.map(async part => {
    const response = await fetch(cloudflareAssetUrl(part), { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`APNG HTTP ${response.status}: ${part}`);
    return new Uint8Array(await response.arrayBuffer());
  }));
  const bytes = new Uint8Array(animation.bytes);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), byte => byte.toString(16).padStart(2, "0")).join("");
  if (offset !== bytes.length || digest !== animation.sha256) throw new Error(`APNG integrity check failed: ${url}`);
  return new Blob([bytes], { type: "image/apng" });
}
