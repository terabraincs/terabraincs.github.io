"use client";

import type { CSSProperties } from "react";
import { useCloudflareCatalogImageUrl } from "@/components/CloudflareImage";
import { awakenCircuitStyle, getAwakenBackgroundPath } from "@/lib/characterCardAppearance";
import { pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";
import styles from "./CharacterAwakenCircuit.module.css";

type CharacterAwakenCircuitProps = {
  grade: string;
  isAwakened: boolean;
};

export default function CharacterAwakenCircuit({
  grade,
  isAwakened,
}: CharacterAwakenCircuitProps) {
  const backgroundImagePath = isAwakened
    ? pagesRuntimeAssetUrl(getAwakenBackgroundPath(grade))
    : "";
  const backgroundUrl = useCloudflareCatalogImageUrl(backgroundImagePath, backgroundImagePath);

  if (!backgroundImagePath) {
    return null;
  }

  return (
    <div
      className={`${styles.mirror} pointer-events-none absolute inset-0 z-0 overflow-hidden`}
      style={awakenCircuitStyle as CSSProperties}
      aria-hidden="true"
    >
      <div className={styles.plane}>
        <span
          className={styles.texture}
          style={{ backgroundImage: `url("${backgroundUrl ?? backgroundImagePath}")` }}
        />
      </div>
    </div>
  );
}
