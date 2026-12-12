"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { cloudflareImageCatalog, getCloudflareCatalogImage } from "@/lib/cloudflareCatalogImages";

export const storyOperationHeaderImages = {
  "--operation-header-bg": "/story/reader/ui/nkm_ui_upside_menu_bg_gradient.png",
};

export function useCloudflareCatalogStyles(paths: Readonly<Record<string, string>> | null) {
  const [result, setResult] = useState<{ paths: typeof paths; style: CSSProperties }>();
  useEffect(() => {
    if (!paths) return;
    let active = true;
    const urls: string[] = [];
    void Promise.all(Object.entries(paths).map(async ([name, path]) => {
      const catalog = cloudflareImageCatalog(path, true);
      const source = catalog ? await getCloudflareCatalogImage(path, catalog) : null;
      let url = typeof source === "string" ? source : path;
      if (source instanceof Blob && active) {
        url = URL.createObjectURL(source);
        urls.push(url);
      }
      return [name, `url("${url}")`] as const;
    })).then(entries => {
      if (active) setResult({ paths, style: Object.fromEntries(entries) as CSSProperties });
    });
    return () => {
      active = false;
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [paths]);
  return result?.paths === paths ? result.style : undefined;
}
