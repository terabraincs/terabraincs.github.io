"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import type { CollectionCardSelectionProps } from "@/lib/collectionSelection";

type CollectionCardActionProps = {
  href: string;
  prefetch?: boolean;
  className: string;
  children: ReactNode;
} & CollectionCardSelectionProps;

/** Keep catalog navigation and picker selection on the same card markup. */
export default function CollectionCardAction({
  href,
  prefetch,
  className,
  children,
  onSelect,
  selected,
  selectionBadge,
  selectionLabel,
  selectionHasPopup,
}: CollectionCardActionProps) {
  if (!onSelect) {
    return <Link href={href} prefetch={prefetch} className={className}>{children}</Link>;
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={selectionLabel}
      aria-haspopup={selectionHasPopup}
      aria-pressed={Boolean(selected)}
      className={`${className} relative min-w-0 text-left`}
      style={selected ? { borderColor: "#fff" } : undefined}
    >
      {children}
      {selectionBadge ? (
        <span className="pointer-events-none absolute right-2 top-2 z-20 rounded border border-white/50 bg-[#10131a]/95 px-2 py-1 text-xs font-bold text-white shadow-md">
          {selectionBadge}
        </span>
      ) : null}
    </button>
  );
}
