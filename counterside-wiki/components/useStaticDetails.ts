"use client";

import { useEffect, useState } from "react";
import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";

export function useStaticDetails<T>(detailPath: string, remote: boolean) {
  const [request, setRequest] = useState<{ path: string; data?: T }>();
  const [attempt, setAttempt] = useState(0);
  const current = request?.path === detailPath ? request : undefined;
  useEffect(() => {
    const controller = new AbortController();
    const url = remote ? cloudflareAssetUrl(detailPath) : detailPath;
    void fetch(url, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error(`Detail HTTP ${response.status}`);
      const data: T = await response.json();
      if (!controller.signal.aborted) setRequest({ path: detailPath, data });
    }).catch(() => {
      if (!controller.signal.aborted) setRequest({ path: detailPath });
    });
    return () => controller.abort();
  }, [detailPath, remote, attempt]);

  useEffect(() => {
    if (!current?.data || !location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [current]);

  return {
    data: current?.data,
    failed: Boolean(current && !current.data),
    retry: () => { setRequest(undefined); setAttempt(previous => previous + 1); },
  };
}
