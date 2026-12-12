import { createHash } from "node:crypto";
import hosted from "@/lib/data/pages-hosted-details.json";
import type { CharacterDetailPageData } from "@/lib/characterDetailPageData";

const hostedDetails = new Set<string>(hosted);

export function staticDetailFilename(id: string, detail: object) {
  const fingerprint = createHash("sha256").update(JSON.stringify(detail)).digest("hex").slice(0, 16);
  return `${id}.${fingerprint}.json`;
}

export function staticDetailPath(section: "equipment" | "characters", id: string, detail: object) {
  return `/site-details/${section}/${staticDetailFilename(id, detail)}`;
}

export function staticDetailId(filename: string) {
  return /^([A-Za-z0-9_-]+)\.[0-9a-f]{16}\.json$/u.exec(filename)?.[1];
}

export function hasHostedStaticDetail(detailPath: string) {
  return hostedDetails.has(detailPath);
}

export type CharacterDialogueAudio = Record<string, { audioPath: string; japaneseAudioPath: string }>;

export function characterDetailExport(id: string, data: CharacterDetailPageData) {
  const filename = staticDetailFilename(id, data);
  const audio: CharacterDialogueAudio = Object.fromEntries(data.detail.dialogues
    .filter(dialogue => dialogue.audioPath || dialogue.japaneseAudioPath)
    .map(({ id, audioPath, japaneseAudioPath }) => [id, { audioPath, japaneseAudioPath }]));
  if (!Object.keys(audio).length || hasHostedStaticDetail(`/site-details/characters/${filename}`)) {
    return { filename, data, audio: undefined };
  }

  // Reuse the published character payload if only its dialogue audio changed.
  const publishedData = {
    ...data,
    detail: {
      ...data.detail,
      dialogues: data.detail.dialogues.map(dialogue => ({ ...dialogue, audioPath: "", japaneseAudioPath: "" })),
    },
  };
  const publishedFilename = staticDetailFilename(id, publishedData);
  return hasHostedStaticDetail(`/site-details/characters/${publishedFilename}`)
    ? { filename: publishedFilename, data: publishedData, audio }
    : { filename, data, audio: undefined };
}
