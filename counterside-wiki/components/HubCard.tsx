"use client";

import { minigameAssetUrl } from "@/lib/minigameAssets";
import Image from "@/components/AssetImage";
import Link from "next/link";
import { useCallback, type CSSProperties } from "react";
import { useCloudflareCatalogImageUrl } from "@/components/CloudflareImage";
import { useArchiveImageUrl } from "@/components/useArchiveImageUrl";
import { loadCloudflareWebtoonPage } from "@/lib/cloudflareWebtoons";
import type { WebtoonLanguage } from "@/lib/webtoonTypes";

type HubCardProps = {
  title: string;
  href: string;
  imagePath: string;
  imagePosition?: string;
  overlayImagePath?: string;
  webtoonCover?: { id: string; language: WebtoonLanguage };
};

export default function HubCard({
  title,
  href,
  imagePath,
  imagePosition = "center",
  overlayImagePath,
  webtoonCover,
}: HubCardProps) {
  const imageUrl = useCloudflareCatalogImageUrl(imagePath, minigameAssetUrl(imagePath));
  const loadCover = useCallback(
    () => webtoonCover ? loadCloudflareWebtoonPage(webtoonCover.id, webtoonCover.language, 1) : Promise.resolve(null),
    [webtoonCover],
  );
  const coverUrl = useArchiveImageUrl(imagePath, webtoonCover ? loadCover : null);
  const backgroundUrl = webtoonCover ? coverUrl : imageUrl;
  const backgroundStyle: CSSProperties = {
    backgroundImage: `linear-gradient(135deg, rgba(34, 38, 49, 0.92), rgba(11, 13, 18, 0.68))${backgroundUrl ? `, url("${backgroundUrl}")` : ""}`,
    backgroundPosition: imagePosition,
    transformOrigin: imagePosition,
  };

  return (
    <Link
      href={href}
      className="group relative block overflow-hidden rounded-lg border border-[#343844] bg-[#171a21] transition duration-200 hover:-translate-y-1 hover:border-white hover:shadow-[0_18px_50px_rgba(255,255,255,0.18)] focus:outline-none focus:ring-2 focus:ring-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center transition duration-300 group-hover:scale-105"
        style={backgroundStyle}
      />
      {overlayImagePath ? (
        <Image
          src={overlayImagePath}
          alt=""
          fill
          sizes="(max-width: 1023px) 50vw, 33vw"
          className="object-contain object-left-bottom brightness-50 transition duration-300 group-hover:scale-105"
        />
      ) : null}
      {overlayImagePath ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#0b0d12]/40"
        />
      ) : null}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/45 to-transparent"
      />

      <div className="relative flex min-h-[clamp(132px,40vw,220px)] flex-col justify-end p-3 sm:min-h-[220px] sm:p-5">
        <h2 className="break-keep text-base font-bold text-white sm:text-xl">{title}</h2>
      </div>
    </Link>
  );
}
