"use client";

import { useCallback } from "react";
import Image from "@/components/AssetImage";
import { useArchiveImageUrl } from "@/components/useArchiveImageUrl";
import { loadCloudflareSkillIcon } from "@/lib/cloudflareSkillIcons";

export default function CharacterSkillIcon({ unitId, src, alt, className }: {
  unitId?: number; src: string; alt: string; className?: string;
}) {
  const load = useCallback(() => loadCloudflareSkillIcon(unitId!, src), [unitId, src]);
  const url = useArchiveImageUrl(src, unitId === undefined ? null : load);
  if (!url) return <span className={className} aria-hidden="true" />;
  return <Image src={url} alt={alt} className={className} width={88} height={88} data-skill-icon={src} />;
}
