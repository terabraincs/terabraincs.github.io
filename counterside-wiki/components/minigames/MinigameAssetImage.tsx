"use client";

import { useCallback, type ComponentProps } from "react";
import Image from "@/components/AssetImage";
import { useArchiveImageUrl } from "@/components/useArchiveImageUrl";
import { minigameArchiveImagePath, minigameAssetUrl } from "@/lib/minigameAssets";
import { loadCloudflareMinigameImage } from "@/lib/cloudflareMinigameImages";

export function useMinigameImageUrl(src: string) {
  const url = minigameAssetUrl(src);
  const path = url.startsWith("blob:") ? null : minigameArchiveImagePath(src);
  const load = useCallback(() => path ? loadCloudflareMinigameImage(path) : Promise.resolve(null), [path]);
  return useArchiveImageUrl(url, path ? load : null);
}

export default function MinigameAssetImage({ src, alt, ...props }: ComponentProps<typeof Image>) {
  const url = useMinigameImageUrl(typeof src === "string" ? src : "");
  if (typeof src !== "string") return <Image {...props} src={src} alt={alt} />;
  if (!url) return null;
  return <Image {...props} src={url} alt={alt} data-minigame-image={minigameArchiveImagePath(src) ?? undefined} />;
}
