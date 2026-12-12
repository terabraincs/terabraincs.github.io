import fs from "node:fs";
import path from "node:path";
import mainImages from "@/data/main-image-assets.json";
import { loadCharacters } from "@/lib/characters";
import { getAwakenBackgroundPath } from "@/lib/characterCardAppearance";
import { getCharacterSkinGradeBackgrounds, getCharacterSkinsForUnit } from "@/lib/characterSkins";
import { loadEquipment } from "@/lib/equipment";
import { hasMainImageAsset } from "@/lib/mainImageAssets";
import { hasBuildPublicImage } from "@/lib/buildPublicImages";
import { pagesRuntimeAssetUrl } from "@/lib/cloudflareAssets";
import media from "@/lib/data/pages-media-metadata.json";
import { createDictionaryTextMap } from "@/lib/textTable";
import type { ImageMakerAsset, ImageMakerCatalog } from "@/lib/imageMakerTypes";

type MiscItem = {
  m_ItemMiscID: number;
  m_ItemMiscName?: string;
  m_ItemMiscStrID?: string;
  m_ItemMiscIconName?: string;
};

const hostedCommonUi = new Set(media.commonUi);

function readCollectionTable<T>(filename: string): T | null {
  const filenamePath = path.join(process.cwd(), "json", "collection", filename);
  if (!fs.existsSync(filenamePath)) return null;
  return JSON.parse(fs.readFileSync(filenamePath, "utf8")) as T;
}

function plainText(value: string) {
  return value.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").trim();
}

/** Only static asset metadata is sent to the editor. User images stay in its browser. */
export function loadImageMakerCatalog(): ImageMakerCatalog {
  const assets: ImageMakerAsset[] = [];
  const byCategoryPath = new Map<string, ImageMakerAsset>();
  const available = (imagePath: string) => imagePath.startsWith("/") && (
    hasBuildPublicImage(imagePath) || hostedCommonUi.has(imagePath) || pagesRuntimeAssetUrl(imagePath) !== imagePath
    || fs.existsSync(path.join(process.cwd(), "public", imagePath.slice(1)))
  );
  const add = (asset: ImageMakerAsset) => {
    if (!asset.name || !available(asset.imagePath)) return;
    // Card and skin grades can share artwork but remain distinct choices.
    const key = asset.category === "background" ? asset.id : `${asset.category}:${asset.imagePath}`;
    const existing = byCategoryPath.get(key);
    if (existing) {
      // Several IDs may use the same art. Keep their names searchable without duplicate tiles.
      // The retained ID, grade and recommended background stay with the same source row.
      existing.searchText += ` ${asset.searchText}`;
      return;
    }
    const thumbnail = available(asset.thumbnailPath) ? asset.thumbnailPath : asset.imagePath;
    const entry = {
      ...asset,
      name: plainText(asset.name),
      searchText: plainText(asset.searchText),
      thumbnailPath: thumbnail,
    };
    byCategoryPath.set(key, entry);
    assets.push(entry);
  };

  // Only the original card, skin and inventory grade backgrounds.
  for (const grade of ["N", "R", "SR", "SSR"]) {
    const name = `${grade} 카드 배경`;
    const imagePath = `/unit/unit_bg/NKM_UI_UNIT_SELECT_LIST_UNIT_SLOT_BG_${grade}.png`;
    add({ id: `character-background-${grade}`, name, category: "background", imagePath, thumbnailPath: imagePath, searchText: `${name} 사원 등급`, grade });
  }
  for (const grade of ["SR", "SSR"]) {
    const name = `${grade} 각성 카드 배경`;
    const imagePath = getAwakenBackgroundPath(grade);
    if (!imagePath) continue;
    add({ id: `character-background-${grade}-awaken`, name, category: "background", imagePath, thumbnailPath: imagePath, searchText: `${name} 사원 등급`, effect: "awaken", grade });
  }
  const skinBackgrounds = getCharacterSkinGradeBackgrounds();
  for (const background of skinBackgrounds) {
    const name = `${background.grade} 스킨 배경`;
    add({ id: `skin-background-${background.id}`, name, category: "background", imagePath: background.imagePath, thumbnailPath: background.imagePath, searchText: `${name} 등급` });
  }
  for (const grade of ["N", "R", "SR", "SSR"]) {
    const name = `${grade} 아이템 배경`;
    const imagePath = `/equipment/equip_background/AB_INVEN_ICON_FRAME_${grade}.png`;
    add({ id: `item-background-${grade}`, name, category: "background", imagePath, thumbnailPath: imagePath, searchText: `${name} 장비 등급` });
  }

  const backgroundIds = new Set(assets.filter((asset) => asset.category === "background").map((asset) => asset.id));
  const recommendedBackground = (id: string | undefined) => id && backgroundIds.has(id) ? id : undefined;
  const characters = loadCharacters();
  for (const character of characters) {
    if (character.isPlaceholder || !character.unitId) continue;
    const name = [character.name, character.title].filter(Boolean).join(" · ");
    if (character.imagePath) {
      add({
        id: `character-${character.unitId}`, name, category: "character",
        imagePath: character.imagePath, thumbnailPath: character.imagePath,
        searchText: [name, character.teamup, character.grade, character.id].join(" "),
        grade: character.grade,
        recommendedBackgroundId: recommendedBackground(`character-background-${character.grade}${character.growthType === "각성" ? "-awaken" : ""}`),
        characterCard: character,
      });
    }
    const skins = getCharacterSkinsForUnit({
      idx: character.displayIndex ?? character.unitId,
      unitId: character.unitId,
      unitStrId: character.id,
      nameKey: "",
    });
    for (const skin of skins) {
      const skinName = `${character.name} · ${skin.title}`;
      const skinBackground = skinBackgrounds.find((background) => background.grade === skin.grade && background.imagePath === skin.backgroundPath);
      add({
        id: `skin-${skin.id}`, name: skinName, category: "character",
        imagePath: skin.imagePath, thumbnailPath: skin.imagePath,
        searchText: [skinName, character.title, "스킨", skin.skinStrId].join(" "),
        grade: character.grade,
        recommendedBackgroundId: recommendedBackground(skinBackground ? `skin-background-${skinBackground.id}` : undefined),
        characterCard: {
          ...character,
          id: `skin-${skin.id}`,
          href: skin.href,
          name: character.name,
          title: skin.title,
          imagePath: skin.imagePath,
        },
        cardBackgroundPath: available(skin.backgroundPath) ? skin.backgroundPath : undefined,
      });
    }
  }

  // Find existing untinted icon exports by the exact original sprite name.
  // The suffix after __ identifies the source bundle/path ID, not a different icon.
  const iconsByName = new Map<string, string>();
  for (const imagePath of mainImages.paths) {
    if (imagePath.includes("/tint/") || !/\.png$/i.test(imagePath)) continue;
    const spriteName = path.posix.basename(imagePath, ".png").split("__")[0];
    if (spriteName.startsWith("AB_INVEN_") && !iconsByName.has(spriteName)) {
      iconsByName.set(spriteName, imagePath);
    }
  }
  const itemStrings = createDictionaryTextMap(readCollectionTable<{
    data?: unknown[]; m_dicString?: Record<string, string>;
  }>("053_LUA_SI_ITEM_TEMPLET_KOREA_a.json"));
  const items = readCollectionTable<{ data: MiscItem[] }>("012_LUA_ITEM_MISC_TEMPLET_h.json")?.data ?? [];
  for (const item of items) {
    const imagePath = iconsByName.get(`AB_INVEN_${item.m_ItemMiscIconName ?? ""}`);
    if (!imagePath || !item.m_ItemMiscName) continue;
    const [textKey, ...parameters] = item.m_ItemMiscName.split("@@");
    const template = itemStrings.get(textKey);
    if (!template) continue;
    const name = template.replace(/\{(\d+)\}/g, (_, index: string) => {
      const parameter = parameters[Number(index)] ?? "";
      return itemStrings.get(parameter) ?? parameter;
    });
    add({
      id: `misc-${item.m_ItemMiscID}`, name, category: "item",
      imagePath, thumbnailPath: imagePath,
      searchText: [name, item.m_ItemMiscStrID, "아이템"].join(" "),
    });
  }
  for (const equipment of loadEquipment()) {
    add({
      id: `equipment-${equipment.id}`, name: equipment.name, category: "item",
      imagePath: equipment.imagePath, thumbnailPath: equipment.imagePath,
      searchText: [equipment.name, equipment.grade, equipment.position,
        equipment.unitType, ...equipment.privateUnitNames, "장비"].join(" "),
    });
  }
  const initialCharacter = characters.find((character) => character.unitId === 1001);
  const initialImage = initialCharacter ? assets.find((asset) => asset.id === `character-${initialCharacter.unitId}`) : undefined;
  return {
    assets,
    initialCard: initialCharacter && initialImage?.recommendedBackgroundId ? {
      imageId: initialImage.id,
      backgroundId: initialImage.recommendedBackgroundId,
    } : undefined,
  };
}
