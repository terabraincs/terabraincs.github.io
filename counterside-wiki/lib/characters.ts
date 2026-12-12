import fs from "node:fs";
import path from "node:path";
import type { CharacterCard } from "@/components/CharacterSearchList";

type MergedUnit = {
  idx: number;
  unitId: number;
  unitStrId: string;
  nameKey: string;
  titleKey: string;
  m_NKM_UNIT_GRADE?: string;
  m_bAwaken?: boolean;
  m_RearmGrade?: number;
  m_NKM_UNIT_STYLE_TYPE?: string;
  m_NKM_UNIT_ROLE_TYPE?: string;
  m_bAirUnit?: boolean;
  m_NKM_FIND_TARGET_TYPE?: string;
  m_RespawnCost?: number;
  m_NKM_UNIT_SOURCE_TYPE?: string;
  teamupKey: string | null;
};

type TextTable = {
  data: unknown[];
};

const unitGradeMap: Record<string, { label: string; color: string }> = {
  NUG_N: {
    label: "N",
    color: "var(--grade-n)",
  },
  NUG_R: {
    label: "R",
    color: "var(--grade-r)",
  },
  NUG_SR: {
    label: "SR",
    color: "var(--grade-sr)",
  },
  NUG_SSR: {
    label: "SSR",
    color: "var(--grade-ssr)",
  },
};

const unitTypeMap: Record<string, string> = {
  NUST_COUNTER: "카운터",
  NUST_SOLDIER: "솔저",
  NUST_MECHANIC: "메카닉",
};

const roleTypeMap: Record<string, string> = {
  NURT_STRIKER: "스트라이커",
  NURT_RANGER: "레인저",
  NURT_DEFENDER: "디펜더",
  NURT_SNIPER: "스나이퍼",
  NURT_SUPPORTER: "서포터",
  NURT_TOWER: "타워",
  NURT_SIEGE: "시즈",
};

const attackTypeMap: Record<string, string> = {
  NFTT_NEAR_ENEMY: "모두",
  NFTT_FAR_ENEMY: "모두",
  NFTT_ENEMY_BOSS: "모두",
  NFTT_NEAR_ENEMY_AIR_FIRST: "모두",
  NFTT_NEAR_ENEMY_LAND: "지상",
  NFTT_FAR_ENEMY_LAND: "지상",
  NFTT_ENEMY_BOSS_LAND: "지상",
  NFTT_NEAR_ENEMY_AIR: "공중",
};

const sourceTypeMap: Record<string, string> = {
  NUST_CONFLICT: "투쟁",
  NUST_LIBERAL: "변화",
  NUST_STABLE: "안정",
};

function readLocalJson<T>(fileName: string) {
  const filePaths = [
    path.join(process.cwd(), "json", "character", fileName),
    path.join(process.cwd(), "json", "KR", "character", fileName),
    path.join(process.cwd(), "json", fileName),
    path.join(process.cwd(), "json", "KR", fileName),
  ];
  const filePath = filePaths.find((candidatePath) =>
    fs.existsSync(candidatePath),
  );

  if (!filePath) {
    return null;
  }

  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
  } catch {
    return null;
  }
}

function createTextMap(table: TextTable) {
  const textMap = new Map<string, string>();

  for (const row of table.data) {
    if (
      Array.isArray(row) &&
      typeof row[0] === "string" &&
      typeof row[1] === "string"
    ) {
      textMap.set(row[0], row[1]);
    }
  }

  return textMap;
}

function hasGradeData(units: MergedUnit[]) {
  return units.some((unit) => typeof unit.m_NKM_UNIT_GRADE === "string");
}

function readMergedUnits() {
  const mainUnits = readLocalJson<MergedUnit[]>("merged_units.json");
  const copiedUnits = readLocalJson<MergedUnit[]>("merged_units copy.json");

  if (mainUnits && hasGradeData(mainUnits)) {
    return mainUnits;
  }

  if (copiedUnits && hasGradeData(copiedUnits)) {
    return copiedUnits;
  }

  return mainUnits ?? copiedUnits;
}

function getUnitGradeInfo(gradeKey?: string) {
  return unitGradeMap[gradeKey ?? ""] ?? unitGradeMap.NUG_N;
}

function getMappedValue(map: Record<string, string>, code?: string) {
  if (!code) {
    return "";
  }

  return map[code] ?? "";
}

function getMoveType(isAirUnit?: boolean) {
  if (typeof isAirUnit !== "boolean") {
    return "";
  }

  return isAirUnit ? "공중" : "지상";
}

function getGrowthType(unit: MergedUnit) {
  if (unit.m_bAwaken === true) {
    return "각성";
  }

  if (typeof unit.m_RearmGrade === "number" && unit.m_RearmGrade > 0) {
    return "재무장";
  }

  return "일반";
}

function createPlaceholderCharacters() {
  return Array.from({ length: 60 }, (_, index): CharacterCard => {
    const number = String(index + 1).padStart(3, "0");
    const gradeInfo = getUnitGradeInfo("NUG_N");

    return {
      id: number,
      href: `/characters/${number}`,
      name: number,
      title: "데이터 미연결",
      teamup: "자리표시자",
      grade: gradeInfo.label,
      gradeColor: gradeInfo.color,
      isPlaceholder: true,
    };
  });
}

type UnitTemplate = {
  m_UnitID: number;
  m_FaceCardName?: string;
};

// These units intentionally share the published card shown by the catalog.
const characterCardAliases = [
  ["REPLACER_C_KNIGHT", "NKM_MONSTER_BOSS_BASIC_KNIGHT"],
  ["REPLACER_CA_KING", "NKM_MONSTER_BOSS_BASIC_KING_MOVE"],
  ["REPLACER_C_BISHOP", "NKM_MONSTER_BOSS_BASIC_BISHOP"],
  ["REAPER_C_ARMS", "NKM_UNIT_UNION_C_ARMS"],
  ["OZ_M_PUPPET", "NKM_NPC_PUPPET"],
  ["ESPR_C_SNIPER", "NKM_UNIT_ESPR_S_SNIPER"],
] as const;

function getUnitFaceImagePath(unit: MergedUnit, templatesById: Map<number, UnitTemplate>) {
  const alias = characterCardAliases.find(([key]) => unit.unitStrId.includes(key))?.[1];
  const templateName = templatesById.get(unit.unitId)?.m_FaceCardName;
  const fallbackId = (unit.unitStrId.includes("DANMACHI") || unit.unitStrId.includes("GEASS"))
    ? unit.unitStrId.replace(/_RA$/, "")
    : unit.unitStrId;
  const cardName = alias ? `AB_UNIT_FACE_CARD_${alias}`
    : templateName || `AB_UNIT_FACE_CARD_${fallbackId}`;
  const filename = cardName.endsWith(".png") ? cardName : `${cardName}.png`;
  // Remote image catalogs remain valid even when public/ contains no media.
  return `/unit/unit_face/${filename}`;
}

function loadLocalCharacters() {
  const mergedUnits = readMergedUnits();
  const unitKoreaText = readLocalJson<TextTable>(
    "002_LUA_SI_UNIT_KOREA_l.json",
  );
  const teamupKoreaText = readLocalJson<TextTable>(
    "013_LUA_SI_COLLECTION_TEAMUP_TEAM_NAME_KOREA_n.json",
  );

  if (!mergedUnits || !unitKoreaText || !teamupKoreaText) {
    return null;
  }

  const unitTemplates = [
    ...(readLocalJson<{ data: UnitTemplate[] }>("004_LUA_UNIT_TEMPLET_BASE_h.json")?.data ?? []),
    ...(readLocalJson<{ data: UnitTemplate[] }>("006_LUA_UNIT_TEMPLET_BASE6_g.json")?.data ?? []),
  ];
  const templatesById = new Map(unitTemplates.map((row) => [row.m_UnitID, row]));
  const unitTextMap = createTextMap(unitKoreaText);
  const teamupTextMap = createTextMap(teamupKoreaText);
  const employees = readLocalJson<{ data: { UnitID: number; NameValue?: string }[] }>(
    "123_LUA_COLLECTION_V0_EMPLOYEE_b.json",
  );
  const profileNameKeys = new Map(employees?.data.map(row => [row.UnitID, row.NameValue]));
  const collectionText = readLocalJson<TextTable>("040_LUA_SI_COLLECTION_V0_KOREA_b.json");
  const collectionTextMap = collectionText ? createTextMap(collectionText) : new Map<string, string>();

  return mergedUnits.map((unit): CharacterCard => {
    const gradeInfo = getUnitGradeInfo(unit.m_NKM_UNIT_GRADE);
    const name = unitTextMap.get(unit.nameKey) ?? unit.nameKey;
    const profileKey = profileNameKeys.get(unit.unitId) ?? "";
    const profileName = unitTextMap.get(profileKey) ?? collectionTextMap.get(profileKey);

    return {
      id: unit.unitStrId,
      href: `/characters/${encodeURIComponent(unit.unitStrId)}`,
      name,
      profileName: profileName !== name ? profileName : undefined,
      title: unitTextMap.get(unit.titleKey) ?? "칭호 정보 없음",
      teamup: unit.teamupKey ? (teamupTextMap.get(unit.teamupKey) ?? "") : "",
      grade: gradeInfo.label,
      gradeColor: gradeInfo.color,
      imagePath: getUnitFaceImagePath(unit, templatesById),
      unitId: unit.unitId,
      displayIndex: unit.idx,
      unitType: getMappedValue(unitTypeMap, unit.m_NKM_UNIT_STYLE_TYPE),
      growthType: getGrowthType(unit),
      roleType: getMappedValue(roleTypeMap, unit.m_NKM_UNIT_ROLE_TYPE),
      moveType: getMoveType(unit.m_bAirUnit),
      attackType: getMappedValue(attackTypeMap, unit.m_NKM_FIND_TARGET_TYPE),
      sourceType: getMappedValue(sourceTypeMap, unit.m_NKM_UNIT_SOURCE_TYPE),
      cost:
        typeof unit.m_RespawnCost === "number" ? unit.m_RespawnCost : undefined,
    };
  });
}


/** Shared server-side catalog for the character page and selection dialogs. */
export function loadCharacters(): CharacterCard[] {
  return loadLocalCharacters() ?? createPlaceholderCharacters();
}
