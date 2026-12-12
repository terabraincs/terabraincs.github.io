import type { ReactNode } from "react";
import Image from "@/components/AssetImage";
import { CARD_ARTWORK } from "@/lib/characterCardAppearance";

type ProfileCardIllustrationProps = {
  imagePath?: string | null;
  alt: string;
  gradeColor?: string;
  children?: ReactNode;
};

/** The collection card keeps the original 256 × 354 artwork proportions. */
export default function ProfileCardIllustration({
  imagePath,
  alt,
  gradeColor,
  children,
}: ProfileCardIllustrationProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_24%,#222631_0%,#10131a_55%,#050608_100%)]">
      <div className="relative isolate aspect-[256/354] w-[82%] overflow-hidden bg-[#10131a]">
        {children}
        {imagePath ? (
          <Image
            src={imagePath}
            alt={alt}
            fill
            sizes="(max-width: 767px) 82vw, 353px"
            className="z-10 object-fill"
            priority
          />
        ) : (
          <div className="relative z-10 flex h-full items-center justify-center text-xs font-semibold tracking-[0.18em] text-[#343844]">
            NO IMAGE
          </div>
        )}
      </div>
      {gradeColor ? (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 z-20"
          style={{ backgroundColor: gradeColor, height: CARD_ARTWORK.bandHeight }}
        />
      ) : null}
    </div>
  );
}
