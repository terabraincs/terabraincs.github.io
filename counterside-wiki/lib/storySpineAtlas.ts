type Pixi = typeof import("pixi.js");
type SpineBase = typeof import("@pixi-spine/base");

// STV-MAP-099 / STV-RDR-022: Spine.Unity keeps the atlas's declared page
// dimensions even when Unity imported the texture at a different size.
// Keep its logical geometry/trim, but express the GPU frame in real texels.
// The source image, skeleton, and every matching-size atlas remain unchanged.
export function createStorySpineAtlas(
  pixi: Pixi,
  spineBase: SpineBase,
  atlasText: string,
  baseTexture: import("pixi.js").BaseTexture,
): Promise<import("@pixi-spine/base").TextureAtlas> {
  const atlas = new spineBase.TextureAtlas();
  const logicalPages = new Map<
    import("@pixi-spine/base").TextureAtlasPage,
    import("pixi.js").BaseTexture
  >();

  return new Promise((resolve, reject) => {
    const disposeLogicalPages = () => {
      for (const texture of logicalPages.values()) texture.destroy();
      logicalPages.clear();
    };
    try {
      atlas.addSpineAtlas(
        atlasText,
        (_pagePath, callback) => {
          const page = atlas.pages[atlas.pages.length - 1];
          const hasDeclaredSize = Boolean(page.width && page.height);
          const width = hasDeclaredSize ? page.width : baseTexture.realWidth;
          const height = hasDeclaredSize ? page.height : baseTexture.realHeight;
          if (
            width === baseTexture.realWidth &&
            height === baseTexture.realHeight
          ) {
            callback(baseTexture);
            return;
          }

          // Metadata only: no image copy, resampling, or extra GPU texture.
          const logicalTexture = new pixi.BaseTexture(null, { width, height });
          logicalPages.set(page, logicalTexture);
          callback(logicalTexture);
        },
        () => {
          try {
            for (const region of atlas.regions) {
              const logicalTexture = logicalPages.get(region.page);
              if (!logicalTexture) continue;
              const previous = region.texture;
              const frame = previous.frame;
              const scaleX = baseTexture.width / logicalTexture.width;
              const scaleY = baseTexture.height / logicalTexture.height;
              // frame is the packed (possibly rotated) rectangle. orig/trim
              // stay in the original atlas coordinates used by Spine meshes.
              region.texture = new pixi.Texture(
                baseTexture,
                new pixi.Rectangle(
                  frame.x * scaleX,
                  frame.y * scaleY,
                  frame.width * scaleX,
                  frame.height * scaleY,
                ),
                previous.orig.clone(),
                previous.trim?.clone(),
                previous.rotate,
                previous.defaultAnchor,
                previous.defaultBorders,
              );
              previous.destroy(false);
            }
            for (const page of logicalPages.keys()) {
              page.baseTexture = baseTexture;
              page.setFilters();
            }
            disposeLogicalPages();
            resolve(atlas);
          } catch (error) {
            disposeLogicalPages();
            reject(error);
          }
        },
      );
    } catch (error) {
      disposeLogicalPages();
      reject(error);
    }
  });
}
