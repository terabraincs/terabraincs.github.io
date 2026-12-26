import { layoutCollectionProfileText, MissingFontGlyphError, wrapTmpLines } from "./collectionProfileText.ts";
import { getStoryUnityTextRuns } from "./storyUnityText.ts";

// JapanNeeds / NKM_UI_CUTSCEN_PLAYER_TALK_TMP_TEXT stretches across the
// canvas with a 300-unit inset on each side. Wide screens have more room.
export function getStoryDialogueWidth(width: number, height: number) {
  return width > 0 && height > 0 ? Math.max(1920, width / height * 1080) - 600 : 1320;
}

type DialogueRun = ReturnType<typeof getStoryUnityTextRuns>[number];
export type StoryTextPart = {
  start: number;
  characters: string[];
  style: DialogueRun["style"];
  space: boolean;
  breakBefore: boolean;
};

// LOG horizontal group: 1700 slot - 55 left inset - 5 spacing - 1 placeholder.
export const STORY_LOG_TEXT_WIDTH = 1639;
export const STORY_SPEAKER_TEXT_WIDTH = 294;
export const STORY_TMP_BOLD_SPACING = 0.07;
export const STORY_STAGE_TITLE_SPACING = -0.01;
const fontSize = { dialogue: 36, log: 36, speaker: 46, description: 26 };
export type StoryDialogueTarget = Exclude<keyof typeof fontSize, "description">;
// ACT_TITLE has the same anchors, font and auto-size bounds in both prefabs.
export const STORY_STAGE_TITLE_WIDTH = { story: 450.570007, battle: 431.50769 };

export function layoutStoryStageTitle(text: string, kind: keyof typeof STORY_STAGE_TITLE_WIDTH) {
  const runs = [{ index: 0, characters: Array.from(text), style: {} }];
  try {
    const { fontSize, lines } = layoutCollectionProfileText(text, {
      font: "main", fontSize: 40, minFontSize: 18, autoSize: true,
      letterSpacingEm: STORY_STAGE_TITLE_SPACING, lineSpacing: -40,
      wrap: true, width: STORY_STAGE_TITLE_WIDTH[kind], height: 55.237801,
    });
    return { fontSize, parts: splitStoryText(runs, runs[0].characters, lines) };
  } catch (error) {
    if (error instanceof MissingFontGlyphError) return null;
    throw error;
  }
}

// TMP first lays out the whole string, then changes maxVisibleCharacters.
// A soft break never consumes a typewriter tick. An authored newline does.
export function layoutStoryDialogue(value: string, width: number, target: StoryDialogueTarget = "dialogue") {
  return layoutStoryTextRuns(getStoryUnityTextRuns(value), width, target);
}

export function layoutStoryTextRuns(
  runs: readonly DialogueRun[],
  width: number,
  target: keyof typeof fontSize,
) {
  const characters = runs.flatMap(run => run.characters);
  if (runs.some(run => run.style.fontSize) || characters.includes("\r")) return null;

  let lines: string[];
  try {
    const spacing = runs.some(run => run.style.fontWeight)
      ? runs.flatMap(run => run.characters.map(() => run.style.fontWeight ? STORY_TMP_BOLD_SPACING : 0))
      : undefined;
    // NAME_Root uses Overflow without automatic wrapping, even for long names.
    ({ lines } = wrapTmpLines(characters.join(""), fontSize[target], {
      font: "main", letterSpacingEm: 0, wrap: target !== "speaker", width,
    }, spacing));
  } catch (error) {
    // Keep browser fallback glyphs for text absent from the original font.
    if (error instanceof MissingFontGlyphError) return null;
    throw error;
  }

  // Truncate: 36 + 2 * 54.396 fits the 180.516-unit dialogue rect. LOG uses Overflow.
  return splitStoryText(runs, characters, target === "dialogue" ? lines.slice(0, 3) : lines);
}

function splitStoryText(runs: readonly DialogueRun[], characters: string[], lines: string[]) {
  const softBreaks = new Set<number>();
  let end = 0;
  for (const [row, line] of lines.entries()) {
    if (row) {
      if (characters[end] === "\n") end++;
      else softBreaks.add(end);
    }
    end += Array.from(line).length;
  }

  // Keep styled text runs intact, except at wraps and spaces. MainFont's
  // U+0020 is 225/1000 em in FontEngine but can shape as .28em after Hangul.
  const parts: StoryTextPart[] = [];
  let index = 0;
  for (const run of runs) {
    let part: StoryTextPart | undefined;
    for (const character of run.characters) {
      if (index >= end) return parts;
      const space = character === " ";
      const breakBefore = softBreaks.has(index);
      if (!part || breakBefore || part.space !== space) {
        part = { start: index, characters: [], style: run.style, space, breakBefore };
        parts.push(part);
      }
      part.characters.push(character);
      index++;
    }
  }
  return parts;
}
