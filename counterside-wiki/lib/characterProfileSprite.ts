import manifest from "@/json/character/profile_icon_sprite_layouts.json";

export type CharacterProfileSprite = {
  width: number;
  height: number;
  textureWidth: number;
  textureHeight: number;
  offsetX: number;
  offsetY: number;
  imageIsCanvas?: boolean;
};

export function getSpriteLayout(name: string): CharacterProfileSprite {
  const sprites: Readonly<Record<string, CharacterProfileSprite>> = manifest.sprites;
  const sprite = sprites[name];
  if (!sprite) throw new Error(`Missing original profile sprite layout: ${name}`);
  return sprite;
}

/** Unity UI Image fits the logical Sprite.rect, then applies its trimmed padding. */
export function getCharacterProfileSpriteStyle(sprite: CharacterProfileSprite, preserveAspect: boolean) {
  const scale = 1 / Math.max(sprite.width, sprite.height);
  const width = preserveAspect ? sprite.width * scale : 1;
  const height = preserveAspect ? sprite.height * scale : 1;
  // A few original PNGs already include the transparent canvas; do not pad twice.
  const offsetX = sprite.imageIsCanvas ? 0 : sprite.offsetX;
  const offsetY = sprite.imageIsCanvas ? 0 : sprite.offsetY;
  const textureWidth = sprite.imageIsCanvas ? sprite.width : sprite.textureWidth;
  const textureHeight = sprite.imageIsCanvas ? sprite.height : sprite.textureHeight;
  return {
    left: `${100 * ((1 - width) / 2 + width * offsetX / sprite.width)}%`,
    top: `${100 * ((1 - height) / 2 + height * (sprite.height - offsetY - textureHeight) / sprite.height)}%`,
    width: `${100 * width * textureWidth / sprite.width}%`,
    height: `${100 * height * textureHeight / sprite.height}%`,
  };
}

export function getCharacterProfileBackground(grade: string) {
  if (!["N", "R", "SR", "SSR"].includes(grade)) return null;
  const name = `AB_INVEN_ICON_FRAME_${grade}`;
  return {
    imagePath: `/unit/unit_icon_bg/${name}.png`,
    sprite: getSpriteLayout(name),
  };
}

