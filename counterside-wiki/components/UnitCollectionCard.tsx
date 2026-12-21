import type { ReactNode } from "react";
import Image from "@/components/AssetImage";
import CollectionCardAction from "@/components/CollectionCardAction";
import type { CollectionCardSelectionProps } from "@/lib/collectionSelection";
import { CARD_ARTWORK } from "@/lib/characterCardAppearance";

type UnitCollectionCardProps = {
  href: string;
  detailUrl?: string;
  prefetch?: boolean;
  name: string;
  nameSize?: "base" | "large";
  title: string;
  grade: string;
  gradeColor: string;
  imagePath?: string;
  nameBadge?: ReactNode;
  artworkBackground?: ReactNode;
  footer?: ReactNode;
} & CollectionCardSelectionProps;

/** Shared employee/operator tile; callers supply their own badges and asset URL. */
export default function UnitCollectionCard({
  href, detailUrl, prefetch, name, nameSize = "base", title, grade, gradeColor, imagePath, nameBadge, artworkBackground, footer,
  onSelect, selected, selectionBadge, selectionLabel, selectionHasPopup,
}: UnitCollectionCardProps) {
  const nameStyle = nameSize === "large"
    ? "text-lg sm:text-xl leading-snug break-keep [overflow-wrap:anywhere]"
    : "line-clamp-2 text-base leading-6";

  return (
    <CollectionCardAction
      href={href}
      detailUrl={detailUrl}
      prefetch={prefetch}
      onSelect={onSelect}
      selected={selected}
      selectionBadge={selectionBadge}
      selectionLabel={selectionLabel}
      selectionHasPopup={selectionHasPopup}
      className="group overflow-hidden rounded-lg border border-[#343844] bg-[#171a21] transition duration-200 hover:-translate-y-1 hover:border-white hover:bg-[#222631] focus:outline-none focus:ring-2 focus:ring-[#9ca3af]"
    >
      <div className="relative isolate flex items-center justify-center overflow-hidden border-b border-[#343844] bg-[#10131a]" style={{ aspectRatio: `${CARD_ARTWORK.width} / ${CARD_ARTWORK.height}` }}>
        {artworkBackground}
        {imagePath ? (
          <Image
            src={imagePath}
            alt={`${name} 이미지`}
            fill
            sizes="(min-width: 1280px) 180px, (min-width: 1024px) 20vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="z-10 object-fill transition duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="relative z-10 text-xs font-semibold tracking-[0.18em] text-[#343844]">NO IMAGE</span>
        )}
      </div>
      <div className="w-full" style={{ backgroundColor: gradeColor, height: CARD_ARTWORK.bandHeight }}>
        <span className="sr-only">{grade} 등급</span>
      </div>
      <div className="flex min-h-24 flex-col justify-between gap-3 px-3 py-3">
        <div>
          {nameBadge ? (
            <div className="flex items-start justify-between gap-2">
              <h2 className={`min-w-0 flex-1 font-bold text-white group-hover:text-white ${nameStyle}`}>{name}</h2>
              <span className="flex h-6 shrink-0 items-center leading-6">{nameBadge}</span>
            </div>
          ) : (
            <h2 className={`font-bold text-white group-hover:text-white ${nameStyle}`}>{name}</h2>
          )}
          <p className="mt-1 line-clamp-1 text-xs text-[#9ca3af]" title={title}>{title}</p>
        </div>
        {footer}
      </div>
    </CollectionCardAction>
  );
}
