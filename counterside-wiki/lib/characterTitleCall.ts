import type { DialogueEntry } from "@/components/DialoguePanel";
import { createSoundAssetUrl } from "@/lib/staticAssets";
import titleCallData from "./data/character-title-calls.json";

type TitleCallClips = { ko?: string; ja?: string };
type TitleCallCatalog = {
  units: Record<string, TitleCallClips>;
  skins: Record<string, TitleCallClips>;
};

const titleCalls: TitleCallCatalog = titleCallData;

export function getCharacterTitleCall(unitStrId: string, skinStrId?: string): DialogueEntry | null {
  const clips = skinStrId ? titleCalls.skins[skinStrId] : titleCalls.units[unitStrId];
  if (!clips?.ko && !clips?.ja) return null;

  return {
    id: "LOGIN_TITLECALL",
    label: "타이틀콜",
    text: "",
    audioPath: clips.ko
      ? createSoundAssetUrl("voice", "unit_voice", "login_titlecall.vkor", `${clips.ko}.ogg`)
      : "",
    japaneseAudioPath: clips.ja
      ? createSoundAssetUrl("voice", "unit_voice", "login_titlecall.vjpn", `${clips.ja}.ogg`)
      : "",
  };
}
