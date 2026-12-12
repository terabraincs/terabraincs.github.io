import { cloudflareAssetOrigin } from "./cloudflareAssets.ts";
import type { AssetDownloadOptions } from "./siteDownloadCache.ts";

export type CloudflareArchive = { path: string; sizeBytes: number };

const indexes = new Map<string, Promise<unknown>>();
const downloadIndexes = new WeakMap<typeof fetch, Map<string, Promise<unknown>>>();

export function loadCloudflareIndex<T>(path: string, download?: typeof fetch): Promise<T> {
  let cache = indexes;
  if (download) {
    cache = downloadIndexes.get(download) ?? new Map();
    downloadIndexes.set(download, cache);
  }
  let request = cache.get(path);
  if (!request) {
    const url = new URL(path, cloudflareAssetOrigin);
    request = (download ? download(url) : fetch(url, { signal: AbortSignal.timeout(8000) }))
      .then(response => {
        if (!response.ok) throw new Error(`Asset index HTTP ${response.status}: ${path}`);
        return response.json();
      }).catch(error => {
        cache.delete(path);
        throw error;
      });
    cache.set(path, request);
  }
  return request as Promise<T>;
}

export function openStoredZip(buffer: ArrayBuffer) {
  const header = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const members = new Map<string, [start: number, end: number]>();
  const text = new TextDecoder("utf-8", { fatal: true });
  // Data offsets and sizes come from the central directory, including entries with data descriptors.
  let end = bytes.length - 22;
  const firstPossibleEnd = Math.max(0, end - 65535);
  for (; end >= firstPossibleEnd; end--) {
    if (header.getUint32(end, true) === 0x06054b50 && end + 22 + header.getUint16(end + 20, true) === bytes.length) break;
  }
  if (end < firstPossibleEnd) throw new Error("Missing ZIP directory");
  const count = header.getUint16(end + 10, true);
  let offset = header.getUint32(end + 16, true);
  const start = offset;
  if (header.getUint32(end + 4, true) !== 0 || header.getUint16(end + 8, true) !== count
    || start + header.getUint32(end + 12, true) !== end) throw new Error("Invalid ZIP directory");
  for (let index = 0; index < count; index++) {
    if (offset + 46 > end || header.getUint32(offset, true) !== 0x02014b50) throw new Error("Invalid ZIP entry");
    const nameOffset = offset + 46;
    const nameEnd = nameOffset + header.getUint16(offset + 28, true);
    const next = nameEnd + header.getUint16(offset + 30, true) + header.getUint16(offset + 32, true);
    if (next > end) throw new Error("Invalid ZIP entry name");
    const name = text.decode(bytes.subarray(nameOffset, nameEnd));
    const flags = header.getUint16(offset + 8, true);
    const length = header.getUint32(offset + 24, true);
    const local = header.getUint32(offset + 42, true);
    if (members.has(name) || (flags & 1) !== 0 || header.getUint16(offset + 10, true) !== 0
      || header.getUint32(offset + 20, true) !== length || local + 30 > start
      || header.getUint32(local, true) !== 0x04034b50) throw new Error(`Invalid stored ZIP member: ${name}`);
    const body = local + 30 + header.getUint16(local + 26, true) + header.getUint16(local + 28, true);
    if (body + length > start) throw new Error(`Truncated ZIP member: ${name}`);
    members.set(name, [body, body + length]);
    offset = next;
  }
  if (offset !== end) throw new Error("Invalid ZIP directory length");
  return {
    memberNames() {
      return members.keys();
    },
    member(name: string) {
      const range = members.get(name);
      return range ? bytes.subarray(...range) : undefined;
    },
  };
}

type ArchiveRequest = { request: Promise<ReturnType<typeof openStoredZip>>; cachedBytes: number };
const archives = new Map<string, ArchiveRequest>();
const downloadArchives = new WeakMap<typeof fetch, Map<string, ArchiveRequest["request"]>>();
const archiveCacheLimit = 64 * 1024 * 1024;
let cachedBytes = 0;

export async function loadCloudflareZip(indexPath: string, archive: CloudflareArchive, download?: typeof fetch) {
  const parent = new URL(".", new URL(indexPath, cloudflareAssetOrigin));
  const url = new URL(archive.path, parent);
  if (url.origin !== cloudflareAssetOrigin || !url.pathname.startsWith(parent.pathname)
    || !url.pathname.endsWith(".zip")) throw new Error(`Invalid archive URL: ${url.pathname}`);
  const key = url.href;
  if (download) {
    const cache = downloadArchives.get(download) ?? new Map<string, ArchiveRequest["request"]>();
    downloadArchives.set(download, cache);
    let request = cache.get(key);
    if (!request) {
      const options: AssetDownloadOptions = { expectedAssetBytes: archive.sizeBytes };
      request = download(url, options).then(async response => {
        if (!response.ok) throw new Error(`Asset archive HTTP ${response.status}: ${url.pathname}`);
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength !== archive.sizeBytes) throw new Error(`Archive size mismatch: ${url.pathname}`);
        return openStoredZip(buffer);
      }).catch(error => {
        cache.delete(key);
        throw error;
      });
      cache.set(key, request);
    }
    return request;
  }
  const cached = archives.get(key);
  if (cached) {
    archives.delete(key);
    archives.set(key, cached);
    return cached.request;
  }
  const entry: ArchiveRequest = {
    cachedBytes: 0,
    request: fetch(url, { signal: AbortSignal.timeout(20000) }).then(async response => {
      if (!response.ok) throw new Error(`Asset archive HTTP ${response.status}: ${url.pathname}`);
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength !== archive.sizeBytes) throw new Error(`Archive size mismatch: ${url.pathname}`);
      const opened = openStoredZip(buffer);
      entry.cachedBytes = buffer.byteLength;
      cachedBytes += entry.cachedBytes;
      for (const [candidate, record] of archives) {
        if (cachedBytes <= archiveCacheLimit) break;
        if (!record.cachedBytes) continue;
        archives.delete(candidate);
        cachedBytes -= record.cachedBytes;
      }
      return opened;
    }).catch(error => {
      archives.delete(key);
      throw error;
    }),
  };
  archives.set(key, entry);
  return entry.request;
}
