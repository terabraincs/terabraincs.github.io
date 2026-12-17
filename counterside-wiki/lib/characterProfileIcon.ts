import fs from "node:fs";
import path from "node:path";
import { getCloudflareProfileIcon } from "@/lib/cloudflareDirectAssets";
import { getSpriteLayout, type CharacterProfileSprite } from "@/lib/characterProfileSprite";

export { getCharacterProfileBackground, getCharacterProfileSpriteStyle, type CharacterProfileSprite } from "@/lib/characterProfileSprite";

export type CharacterProfileIcon = {
  imagePath: string;
  width: number;
  height: number;
  sprite: CharacterProfileSprite;
};

type UnitIconTemplate = {
  m_UnitID: number;
  m_InvenIconName?: string;
};

type SkinIconTemplate = {
  m_SkinID: number;
  m_bEnable?: boolean;
  m_InvenIconName?: string;
  m_SkinGrade: string;
};

let cachedIconNames: Map<number, string> | undefined;
const cachedIcons = new Map<number, CharacterProfileIcon | null>();
const cachedNamedIcons = new Map<string, CharacterProfileIcon | null>();
let cachedSkins: Map<number, SkinIconTemplate> | undefined;
/** Resolve the inventory portrait named by the original unit template. */
export function getCharacterProfileIcon(unitId: number): CharacterProfileIcon | null {
  if (cachedIcons.has(unitId)) return cachedIcons.get(unitId) ?? null;

  if (!cachedIconNames) {
    cachedIconNames = new Map();
    for (const filename of [
      "json/004_LUA_UNIT_TEMPLET_BASE_h.json",
      "json/character/006_LUA_UNIT_TEMPLET_BASE6_g.json",
    ]) {
      const table = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), filename), "utf8"),
      ) as { data: UnitIconTemplate[] };
      for (const row of table.data) {
        if (row.m_InvenIconName) cachedIconNames.set(row.m_UnitID, row.m_InvenIconName);
      }
    }
  }

  const iconName = cachedIconNames.get(unitId);
  if (!iconName) {
    cachedIcons.set(unitId, null);
    return null;
  }

  const icon = getProfileIconByName(iconName);
  cachedIcons.set(unitId, icon);
  return icon;
}

/** Operator PNGs already contain the full inventory canvas, including transparent padding. */
export function getOperatorProfileIcon(iconName?: string): CharacterProfileIcon | null {
  if (!iconName) return null;
  const icon = getCloudflareProfileIcon(`/unit/unit_icon/${iconName}.png`);
  if (!icon) return null;
  const { width, height } = icon;
  return {
    ...icon,
    sprite: {
      width, height, textureWidth: width, textureHeight: height,
      offsetX: 0, offsetY: 0, imageIsCanvas: true,
    },
  };
}

/** NKCUISlot.SetSkinData uses the skin's own portrait and skin-grade frame. */
export function getCharacterSkinProfileIcon(skinId: number): {
  icon: CharacterProfileIcon;
  grade: string;
} | null {
  if (!cachedSkins) {
    const table = JSON.parse(fs.readFileSync(
      path.join(process.cwd(), "json/character/064_LUA_SKIN_TEMPLET_m.json"),
      "utf8",
    )) as { data: SkinIconTemplate[] };
    cachedSkins = new Map(table.data.map((skin) => [skin.m_SkinID, skin]));
  }
  const skin = cachedSkins.get(skinId);
  if (!skin?.m_bEnable || !skin.m_InvenIconName) return null;
  const grades: Record<string, string> = {
    SG_VARIATION: "N",
    SG_NORMAL: "R",
    SG_RARE: "SR",
    SG_PREMIUM: "SSR",
    SG_SPECIAL: "SSR",
  };
  const grade = grades[skin.m_SkinGrade];
  if (!grade) return null;
  const icon = getProfileIconByName(skin.m_InvenIconName);
  return icon ? { icon, grade } : null;
}

function getProfileIconByName(iconName: string): CharacterProfileIcon | null {
  if (cachedNamedIcons.has(iconName)) return cachedNamedIcons.get(iconName) ?? null;

  const imagePath = `/unit/unit_icon/${iconName}.png`;
  const hosted = getCloudflareProfileIcon(imagePath);
  if (hosted) {
    const icon = { ...hosted, sprite: getSpriteLayout(iconName) };
    cachedNamedIcons.set(iconName, icon);
    return icon;
  }
  const filename = path.join(process.cwd(), "public", imagePath);
  if (!fs.existsSync(filename)) {
    cachedNamedIcons.set(iconName, null);
    return null;
  }

  // PNGs contain only the trimmed texture. Sprite metadata restores their logical canvas.
  const png = fs.readFileSync(filename);
  if (png.length < 24 || png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    throw new Error(`Invalid character profile icon PNG: ${imagePath}`);
  }
  const icon = {
    imagePath,
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
    sprite: getSpriteLayout(iconName),
  };
  cachedNamedIcons.set(iconName, icon);
  return icon;
}
