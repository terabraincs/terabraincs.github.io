import { Fragment } from "react";
import { STORY_TMP_BOLD_SPACING, type StoryTextPart } from "@/lib/storyDialogueLayout";

export default function StoryTmpText({
  parts, visible = Infinity, letterSpacing = 0,
}: {
  parts: readonly StoryTextPart[];
  visible?: number;
  letterSpacing?: number;
}) {
  return parts.map(({ start, characters, style, space, breakBefore }) => {
    if (start >= visible) return null;
    const text = characters.slice(0, visible - start).join("");
    const spacing = letterSpacing + (style.fontWeight ? STORY_TMP_BOLD_SPACING : 0);
    const textStyle = space
      ? { display: "inline-block", whiteSpace: "pre" as const, width: `${text.length * (0.225 + spacing)}em` }
      : spacing ? { ...style, letterSpacing: `${spacing}em` } : style;
    return (
      <Fragment key={start}>
        {breakBefore && <br />}
        <span style={textStyle}>{text}</span>
      </Fragment>
    );
  });
}
