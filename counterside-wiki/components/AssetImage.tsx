import { minigameAssetUrl } from "@/lib/minigameAssets";
import Image, { type ImageProps } from "next/image";
import { cloudflareImageCatalog } from "@/lib/cloudflareCatalogImages";
import { CloudflareImage } from "@/components/CloudflareImage";
import { getCloudflareProfileIcon } from "@/lib/cloudflareDirectAssets";
import type { Ref } from "react";

export default function AssetImage({ ref, ...props }: ImageProps & { ref?: Ref<HTMLImageElement> }) {
  if (typeof props.src !== "string") return <Image {...props} alt={props.alt} ref={ref} />;
  const src = getCloudflareProfileIcon(props.src)?.imagePath ?? minigameAssetUrl(props.src);
  if (src !== props.src) return <Image {...props} alt={props.alt} src={src} ref={ref} />;
  const catalog = cloudflareImageCatalog(props.src, true);
  if (catalog) return <CloudflareImage {...props} source={props.src} catalog={catalog} src={src} imageRef={ref} />;
  return <Image {...props} alt={props.alt} src={src} ref={ref} />;
}
