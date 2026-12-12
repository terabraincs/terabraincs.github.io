"use client";

import { useEffect, useState } from "react";

type ImageSourceLoader = () => Promise<Blob | string | null>;

export function useArchiveImageUrl(fallback: string, load: ImageSourceLoader | null) {
  const [resolved, setResolved] = useState<{ load: ImageSourceLoader; url: string }>();
  useEffect(() => {
    if (!load) return;
    let active = true;
    let objectUrl: string | undefined;
    void load().then(source => {
      if (!active) return;
      if (source instanceof Blob) objectUrl = URL.createObjectURL(source);
      setResolved({ load, url: typeof source === "string" ? source : objectUrl ?? fallback });
    }).catch(() => {
      if (active) setResolved({ load, url: fallback });
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fallback, load]);
  return load ? (resolved?.load === load ? resolved.url : undefined) : fallback;
}
