"use client";

import { useEffect, useState } from "react";
import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";

const previews = new Map<string, Promise<unknown>>();

async function fetchDetail(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Detail HTTP ${response.status}`);
  return response.json();
}

export function preloadStaticDetails(url: string) {
  const existing = previews.get(url);
  if (existing) return existing;
  // A click may arrive while the request is running or after it finishes.
  const request = fetchDetail(url, AbortSignal.timeout(15000)).catch(error => {
    if (previews.get(url) === request) previews.delete(url);
    throw error;
  });
  if (previews.size >= 16) previews.delete(previews.keys().next().value!);
  previews.set(url, request);
  return request;
}

export function useStaticDetails<T>(detailPath: string, remote: boolean) {
  const [request, setRequest] = useState<{ path: string; data?: T }>();
  const [attempt, setAttempt] = useState(0);
  const current = request?.path === detailPath ? request : undefined;
  useEffect(() => {
    const controller = new AbortController();
    const url = remote ? cloudflareAssetUrl(detailPath) : detailPath;
    const load = () => fetchDetail(url, controller.signal);
    const request = previews.get(url)?.catch(load) ?? load();
    void request.then(data => {
      if (!controller.signal.aborted) setRequest({ path: detailPath, data: data as T });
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
