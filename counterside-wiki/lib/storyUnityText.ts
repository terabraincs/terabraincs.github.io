type UnityTextStyle = {
  color?: string;
  fontSize?: string;
  fontStyle?: "italic";
  fontWeight?: number;
};
type TextRun = { index: number; characters: readonly string[]; style: Readonly<UnityTextStyle> };

// STV-PERF-007: typewriter updates change visibility, not the resolved markup.
// Bound both the number of dialogue entries and their retained source length.
const cache = new Map<string, readonly TextRun[]>();
let retainedLength = 0;
export function getStoryUnityTextRuns(value: string): readonly TextRun[] {
  const cached = cache.get(value);
  if (cached) {
    cache.delete(value); cache.set(value, cached);
    return cached;
  }
  const tokens = value.split(/(<\/?(?:color|size|b|i)(?:=[^>]+)?>)/giu);
  const styleStack: UnityTextStyle[] = [];
  let style: UnityTextStyle = {};
  const runs: TextRun[] = [];
  for (const [index, token] of tokens.entries()) {
    const tag = token.match(/^<(\/?)(color|size|b|i)(?:=([^>]+))?>$/iu);
    if (tag) {
      if (tag[1]) style = styleStack.pop() ?? {};
      else {
        styleStack.push({ ...style });
        if (tag[2].toLocaleLowerCase("en-US") === "color") {
          const color = tag[3]?.replace(/^["']|["']$/gu, "").trim();
          if (/^#[0-9a-f]{3,8}$/iu.test(color ?? "")) style = { ...style, color };
        } else if (tag[2].toLocaleLowerCase("en-US") === "size") {
          const size = Number(tag[3]);
          if (Number.isFinite(size)) style = { ...style, fontSize: `${Math.min(Math.max(size, 8), 96) / 36}em` };
        } else if (tag[2].toLocaleLowerCase("en-US") === "b") style = { ...style, fontWeight: 700 };
        else if (tag[2].toLocaleLowerCase("en-US") === "i") style = { ...style, fontStyle: "italic" };
      }
    } else runs.push({ index, characters: Array.from(token), style });
  }
  if (value.length <= 32768) {
    cache.set(value, runs); retainedLength += value.length;
    while (cache.size > 128 || retainedLength > 131072) {
      const key = cache.keys().next().value!;
      retainedLength -= key.length; cache.delete(key);
    }
  }
  return runs;
}
