import { getStorySlicedImage, type StorySlicedSprite } from "@/lib/storySlicedImage";
import { useId } from "react";

export default function StorySlicedImage({
  src, sprite, width, height, className,
}: {
  src: string;
  sprite: StorySlicedSprite;
  width: number;
  height: number;
  className?: string;
}) {
  const id = useId();
  const slices = getStorySlicedImage(sprite, width, height);
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {slices.map(({ column, row, source, destination }) => {
          const scaleX = destination.width / source.width;
          const scaleY = destination.height / source.height;
          const imageWidth = sprite.imageSize.width * scaleX;
          const imageHeight = sprite.imageSize.height * scaleY;
          return (
            <pattern
              key={`${column}-${row}`}
              id={`${id}-${column}-${row}`}
              patternUnits="userSpaceOnUse"
              x={destination.x - source.x * scaleX}
              y={destination.y - source.y * scaleY}
              width={imageWidth}
              height={imageHeight}
            >
              <image href={src} width={imageWidth} height={imageHeight} preserveAspectRatio="none" />
            </pattern>
          );
        })}
      </defs>
      {slices.map(({ column, row, destination }) => (
        <rect
          key={`${column}-${row}`}
          {...destination}
          fill={`url(#${id}-${column}-${row})`}
          // Original Image mesh shares internal edges; separate AA clips leave seams.
          shapeRendering="crispEdges"
          data-story-image-slice={`${column}:${row}`}
        />
      ))}
    </svg>
  );
}
