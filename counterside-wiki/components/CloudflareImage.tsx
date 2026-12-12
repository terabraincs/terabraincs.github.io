"use client";

import { useEffect, useImperativeHandle, useRef, useState, useCallback, type Ref, type SVGProps } from "react";
import Image, { type ImageProps } from "next/image";
import { useArchiveImageUrl } from "@/components/useArchiveImageUrl";
import { cloudflareImageCatalog, getCloudflareCatalogImage, type ImageCatalog } from "@/lib/cloudflareCatalogImages";
import { pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";

const transparentPixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function useCloudflareCatalogImageUrl(source: string, fallback: string) {
  const direct = pagesRuntimeAssetUrl(fallback);
  const catalog = cloudflareImageCatalog(source, true);
  const load = useCallback(() => catalog ? getCloudflareCatalogImage(source, catalog) : Promise.resolve(null), [source, catalog]);
  return useArchiveImageUrl(direct, catalog && direct === fallback ? load : null);
}

export function CloudflareSvgImage({ href, ...props }: SVGProps<SVGImageElement> & { href: string }) {
  const url = useCloudflareCatalogImageUrl(href, href);
  return <image {...props} href={url} />;
}

export function CloudflareImage({ catalog, source, src, ...props }: Omit<ImageProps, "src"> & {
  catalog: ImageCatalog; source: string; src: string; imageRef?: Ref<HTMLImageElement>;
}) {
  const load = useCallback(() => getCloudflareCatalogImage(source, catalog), [source, catalog]);
  return <ResolvedCloudflareImage {...props} src={src} load={load} />;
}

export function ResolvedCloudflareImage({ src, load, onLoad, onError, onUnavailable, imageRef, ...props }: Omit<ImageProps, "src"> & {
  src: string; load: () => Promise<Blob | string | null>; imageRef?: Ref<HTMLImageElement>;
  onUnavailable?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string>();
  const image = useRef<HTMLImageElement>(null);
  useImperativeHandle(imageRef, () => image.current!, []);
  const eager = props.loading === "eager" || props.priority || props.preload;
  useEffect(() => {
    const target = image.current;
    if (!target || eager || visible || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      setVisible(true);
      observer.disconnect();
    }, { rootMargin: "160px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [eager, visible]);
  const ready = eager || visible || (typeof window !== "undefined" && !("IntersectionObserver" in window));
  const url = useArchiveImageUrl(src, ready ? load : null);
  const resolvedUrl = ready ? url === failedUrl && url ? src : url : undefined;
  useEffect(() => { if (resolvedUrl === "") onUnavailable?.(); }, [resolvedUrl, onUnavailable]);
  return <Image {...props} alt={props.alt} ref={image} src={resolvedUrl || transparentPixel}
    onLoad={event => { if (resolvedUrl && event.currentTarget.currentSrc !== transparentPixel) onLoad?.(event); }}
    onError={event => {
      if (resolvedUrl && resolvedUrl !== src) {
        setFailedUrl(resolvedUrl);
      } else if (resolvedUrl) onError?.(event);
    }}
  />;
}
