import type { CharacterCard } from "@/components/CharacterSearchList";

export type ImageMakerCategory = "background" | "character" | "item";

export type ImageMakerAsset = {
  id: string;
  name: string;
  category: ImageMakerCategory;
  imagePath: string;
  thumbnailPath: string;
  searchText: string;
  effect?: "awaken";
  grade?: string;
  recommendedBackgroundId?: string;
  characterCard?: CharacterCard;
  cardBackgroundPath?: string;
};

export type ImageMakerCatalog = {
  assets: ImageMakerAsset[];
  initialCard?: {
    imageId: string;
    backgroundId: string;
  };
};
