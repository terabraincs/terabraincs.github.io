import path from "node:path";
import { createSoundAssetUrl } from "@/lib/staticAssets";
import spokenVoiceLanguages from "@/data/voice-spoken-languages.json";
import media from "@/lib/data/pages-media-metadata.json";
import { createSoundFiles } from "./localSoundFiles.cjs";

export type VoiceCategory = "unit" | "operator";
export type VoiceLanguage = "ko" | "ja";

type SpokenVoiceException = {
  category: VoiceCategory | "battle";
  bundleId: string;
  languages: VoiceLanguage[];
  sourceLocales?: Partial<Record<VoiceLanguage, VoiceLanguage>>;
};

const voiceLanguageExceptions = spokenVoiceLanguages.overrides as SpokenVoiceException[];
const hostedVoice: Record<VoiceCategory, Record<string, Partial<Record<VoiceLanguage, readonly string[]>>>> = media.voice;
let localVoiceRoot: string | undefined;
let localSoundFiles: ReturnType<typeof createSoundFiles> | undefined;

function isVoiceCategory(value: string): value is VoiceCategory {
  return value === "unit" || value === "operator";
}

/** A locale bundle can contain a recording in another spoken language.
 * Apply only explicit exceptions, not guesses based on matching audio hashes. */
export function isVoiceLanguageAvailable(
  category: VoiceCategory | "battle",
  bundleId: string,
  language: VoiceLanguage,
) {
  return getVoiceSourceLocale(category, bundleId, language) !== null;
}

/** Source locale differs from spoken language only when explicitly configured. */
export function getVoiceSourceLocale(
  category: VoiceCategory | "battle",
  bundleId: string,
  language: VoiceLanguage,
): VoiceLanguage | null {
  const bundleBaseName = bundleId.replace(/\.(?:vkor|vjpn)$/i, "").toLowerCase();
  const exception = voiceLanguageExceptions.find(
    (entry) => entry.category === category && entry.bundleId === bundleBaseName,
  );
  if (exception && !exception.languages.includes(language)) return null;
  return exception?.sourceLocales?.[language] ?? language;
}

export function getVoiceFilePath(
  category: string,
  bundleDirectory: string,
  fileName: string,
) {
  if (
    !isVoiceCategory(category) ||
    path.basename(bundleDirectory) !== bundleDirectory ||
    path.basename(fileName) !== fileName ||
    !/^[A-Za-z0-9_]+\.(?:vkor|vjpn)$/i.test(bundleDirectory) ||
    // STV-AUD-004: character/operator playback uses the Opus web derivative.
    // Client WAV files remain preserved outside this URL resolver.
    !/^[A-Za-z0-9_]+\.ogg$/i.test(fileName)
  ) {
    return null;
  }

  const voiceDirectory = category === "unit" ? "unit_voice" : "operator_voice";
  const projectRoot = process.cwd();
  const filePath = path.join(
    /* turbopackIgnore: true */ projectRoot,
    "sound",
    "voice",
    voiceDirectory,
    bundleDirectory,
    fileName,
  );

  if (localVoiceRoot !== projectRoot) {
    localVoiceRoot = projectRoot;
    localSoundFiles = createSoundFiles(projectRoot);
  }

  return localSoundFiles?.find(filePath) ? filePath : null;
}

export function createVoiceAudioPath(
  category: VoiceCategory,
  bundleId: string,
  soundId: string,
  language: VoiceLanguage = "ko",
) {
  if (!bundleId || !soundId) {
    return "";
  }

  const bundleBaseName = bundleId.replace(/\.(?:vkor|vjpn)$/i, "").toLowerCase();
  const sourceLocale = getVoiceSourceLocale(category, bundleBaseName, language);
  if (sourceLocale === null) {
    return "";
  }

  const suffix = sourceLocale === "ja" ? "vjpn" : "vkor";
  const bundleDirectory = `${bundleBaseName}.${suffix}`;
  const fileName = `${soundId}.ogg`;

  const hostedFiles = hostedVoice[category][bundleBaseName]?.[language];
  const normalizedName = fileName.toLowerCase();
  const hostedName = hostedFiles?.includes(fileName) ? fileName
    : hostedFiles?.find(member => member.toLowerCase() === normalizedName);
  if (!hostedName && !getVoiceFilePath(category, bundleDirectory, fileName)) {
    return "";
  }

  const voiceDirectory = category === "unit" ? "unit_voice" : "operator_voice";

  return createSoundAssetUrl(
    "voice",
    voiceDirectory,
    bundleDirectory,
    hostedName ?? fileName,
  );
}
