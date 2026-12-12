import type { MouseEventHandler } from "react";

export type CollectionCardSelectionProps = {
  onSelect?: MouseEventHandler<HTMLButtonElement>;
  selected?: boolean;
  selectionBadge?: string;
  selectionLabel?: string;
  selectionHasPopup?: "dialog";
};

/** Optional selection behavior for the same cards used by catalog pages. */
export type CollectionSelection<T> = {
  onSelect: (item: T) => void;
  isSelected?: (item: T) => boolean;
  getBadge?: (item: T) => string | undefined;
  getLabel?: (item: T) => string;
};
