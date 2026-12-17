"use client";

import { useEffect, useState, type RefObject } from "react";
import type { TileQueue } from "@/components/TileImageGrid";

export type ImageSourceLoader = (download?: typeof fetch) => Promise<Blob | string | null>;

export function useArchiveImageUrl(
  fallback: string,
  load: ImageSourceLoader | null,
  queue?: TileQueue | null,
  image?: RefObject<HTMLImageElement | null>,
) {
  const [resolved, setResolved] = useState<{ load: ImageSourceLoader; url: string }>();
  useEffect(() => {
    if (!load) return;
    let active = true;
    let objectUrl: string | undefined;
    const run = async (download?: typeof fetch) => {
      try {
        const source = await load(download);
        if (!active) return;
        if (source instanceof Blob) objectUrl = URL.createObjectURL(source);
        setResolved({ load, url: typeof source === "string" ? source : objectUrl ?? fallback });
      } catch {
        if (active) setResolved({ load, url: fallback });
      }
    };
    const cancel = queue && image?.current ? queue.enqueue(image.current, run) : void run();
    return () => {
      active = false;
      cancel?.();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fallback, load, queue, image]);
  return load ? (resolved?.load === load ? resolved.url : undefined) : fallback;
}
