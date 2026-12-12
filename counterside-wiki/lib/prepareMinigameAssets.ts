import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { loadCloudflareZip } from "@/lib/cloudflareZip";
import { decodeMinigameImage, loadMinigameIndex, minigameIndexPath } from "@/lib/cloudflareMinigameImages";
import { minigameNetworkUrl } from "@/lib/minigameAssets";
import type { MinigameSlug } from "@/lib/minigames";
import type { AssetDownloadOptions } from "@/lib/siteDownloadCache";
import { createStoryAssetDownload } from "@/lib/storyAssetDownload";

// The separate extraction evidence in the deployment index is not game data.
const runtimeJson: Record<MinigameSlug, readonly string[]> = {
  "match-ten": [],
  "sword-training": [
    "layout.json", "tables.json", "audio.json", "native-text/native-text.json",
    "particles.json", "native-legacy-metrics.json", "spine.json",
  ],
  "cafe-strega": [
    "layout.json", "client-data.json", "native-text/native-text.json", "image-native-geometry.json",
    "native-legacy-layouts.json", "native-numbers.json", "audio.json", "native-dialogue-sequences.json",
    "tooltip-layout.json", "native-aux-numbers.json", "tooltip-native-geometry.json", "ring-mesh.json",
    "fx-native.json", "spine.json",
  ],
};

function isRuntimeAsset(game: MinigameSlug, name: string) {
  if (name.startsWith("animations/")) return false;
  if (!name.endsWith(".json")) return true;
  if (game === "match-ten") return false;
  const source = game === "cafe-strega" ? "client-source-v2/" : "client-source/";
  if (!name.startsWith(source)) return false;
  const relative = name.slice(source.length);
  return relative.startsWith("spine/") || runtimeJson[game].includes(relative);
}

async function prepareImage(blob: Blob, path: string) {
  if (!/\.(?:png|jpe?g|webp)$/iu.test(path)) return;
  const url = URL.createObjectURL(blob);
  try {
    await decodeMinigameImage(url);
  } catch {
    throw new Error(`이미지를 열지 못했습니다: ${path.split("/").at(-1)}`);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function prepareMinigameAssets(game: MinigameSlug, signal: AbortSignal, report: (progress: number) => void) {
  const index = await loadMinigameIndex();
  signal.throwIfAborted();
  const gameIndex = index.games[game];
  if (!gameIndex) throw new Error("미니게임 자산 목록을 찾지 못했습니다.");
  const prefix = `/minigames/${game}/`;
  const entries = Object.entries(index.assets).filter(([path]) => path.startsWith(prefix));
  const archived = entries.filter(([, source]) => source.archive);
  const direct = new Map<string, { paths: string[]; size: number }>();
  for (const [path, source] of entries) {
    if (!source.path || !isRuntimeAsset(game, path.slice(prefix.length))) continue;
    const url = cloudflareAssetUrl(source.path);
    const request = direct.get(url) ?? { paths: [], size: source.sizeBytes };
    request.paths.push(path);
    direct.set(url, request);
  }

  const download = createStoryAssetDownload(signal, undefined, undefined, "minigame");
  const packs = new Map(Object.values(gameIndex.packs).map(path => [path, loadCloudflareZip(
    minigameIndexPath, { path, ...index.archives[path] }, download,
  )]));
  // Observe every archive's failure even if a direct file fails first.
  const packages = Promise.all([...packs.values()]);
  const files = new Map<string, Blob>();
  let loaded = 0;
  const tasks = [
    ...Array.from(direct, ([url, source]) => async () => {
      const options: AssetDownloadOptions = { expectedAssetBytes: source.size };
      const response = await download(url, options);
      const name = source.paths[0].split("/").at(-1);
      if (!response.ok) throw new Error(`파일 다운로드 실패 (${response.status}): ${name}`);
      const blob = await response.blob();
      if (blob.size !== source.size) throw new Error(`파일이 완전하지 않습니다: ${name}`);
      await prepareImage(blob, source.paths[0]);
      files.set(url, blob);
      for (const path of source.paths) files.set(minigameNetworkUrl(path), blob);
    }),
    ...archived.map(([path, source]) => async () => {
      const archive = source.archive && await packs.get(source.archive);
      const bytes = source.member && archive && archive.member(source.member);
      if (!bytes || bytes.length !== source.sizeBytes) throw new Error(`ZIP 내부 파일을 읽지 못했습니다: ${path.split("/").at(-1)}`);
      const blob = new Blob([bytes], { type: "image/png" });
      await prepareImage(blob, path);
      files.set(minigameNetworkUrl(path), blob);
    }),
  ];
  let next = 0;
  const workers = Array.from({ length: Math.min(tasks.length, 6) }, async () => {
    while (next < tasks.length) {
      signal.throwIfAborted();
      await tasks[next++]();
      signal.throwIfAborted();
      report(++loaded / tasks.length);
    }
  });
  await Promise.all([packages, ...workers]);
  return files;
}
