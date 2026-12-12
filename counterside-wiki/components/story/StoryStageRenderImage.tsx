"use client";

import { useCallback, type ImgHTMLAttributes } from "react";
import { useArchiveImageUrl } from "@/components/useArchiveImageUrl";
import { hasPagesRuntimeAnimation, loadPagesRuntimeAnimation } from "@/lib/cloudflareAssets";

export default function StoryStageRenderImage({ src, alt, ...props }: Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & {
  src: string;
  alt: string;
}) {
  const load = useCallback(() => loadPagesRuntimeAnimation(src), [src]);
  const resolved = useArchiveImageUrl(src, hasPagesRuntimeAnimation(src) ? load : null);
  // eslint-disable-next-line @next/next/no-img-element -- This keeps the original APNG bytes and animation timing.
  return <img {...props} alt={alt} src={resolved} />;
}
