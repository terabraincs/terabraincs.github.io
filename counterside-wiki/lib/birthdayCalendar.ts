import { readFileSync } from "node:fs";
import { uniqueProfiles } from "@/lib/birthdayCalendarFilters";
import { getCharacterProfileIcon, getOperatorProfileIcon } from "@/lib/characterProfileIcon";
import { loadCharacters } from "@/lib/characters";
import { loadOperators } from "@/lib/operators";

type Employee = { UnitID: number; BirthType: string; BirthValueStrID: string };
type Operator = { m_UnitID: number; m_UnitStrID: string; m_InvenIconName: string };

export type BirthdayProfile = {
  name: string;
  type: string;
  title: string;
  href: string;
  detailUrl?: string;
  portrait: string;
  imagePath?: string;
  grade: string;
  gradeColor: string;
  isAwakened?: boolean;
  occasion: string;
  month: number;
  day: number;
};

function readRows<T>(file: string): T[] {
  return JSON.parse(readFileSync(file, "utf8")).data;
}

// The same profile slot records birthdays, first deployments, release ceremonies
// and first sightings. Keep its localized label and never infer a hidden date.
function profileDate(row: Employee, labels: Map<string, string>) {
  const match = /^SI_COLLECTION_PROFILE_VALUE_BIRTH@@SI_DATE_MONTH_(\d{1,2})@@(\d{1,2})$/.exec(row.BirthValueStrID);
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  const occasion = labels.get(row.BirthType);
  if (!occasion || month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(2000, month, 0)).getUTCDate()) {
    throw new Error(`Invalid profile date for unit ${row.UnitID}`);
  }
  return { month, day, occasion };
}

export function loadBirthdayProfiles(): BirthdayProfile[] {
  const labels = new Map(readRows<[string, string]>("json/KR/character/040_LUA_SI_COLLECTION_V0_KOREA_b.json"));
  const dates = new Map(readRows<Employee>("json/character/123_LUA_COLLECTION_V0_EMPLOYEE_b.json")
    .map(row => [row.UnitID, profileDate(row, labels)]));
  const operatorTemplates = new Map(readRows<Operator>("json/operator/011_LUA_UNIT_TEMPLET_BASE_OPR_a.json")
    .map(row => [row.m_UnitStrID, row]));
  const profiles: BirthdayProfile[] = [];

  for (const unit of loadCharacters()) {
    if (!unit.unitId || !unit.unitType || unit.isPlaceholder) continue;
    const date = dates.get(unit.unitId);
    if (!date) continue;
    profiles.push({
      name: unit.name, type: unit.unitType, title: unit.title, href: unit.href,
      portrait: getCharacterProfileIcon(unit.unitId)?.imagePath ?? unit.imagePath ?? "",
      imagePath: unit.imagePath, grade: unit.grade, gradeColor: unit.gradeColor,
      isAwakened: unit.growthType === "각성",
      ...date,
    });
  }
  for (const operator of loadOperators()) {
    const template = operatorTemplates.get(operator.id);
    if (!template) continue;
    const date = dates.get(template.m_UnitID);
    if (!date) continue;
    const icon = getOperatorProfileIcon(template.m_InvenIconName);
    profiles.push({
      name: operator.name, type: "오퍼레이터", title: operator.title, href: operator.href,
      portrait: icon?.imagePath ?? operator.imagePath, imagePath: operator.imagePath,
      grade: operator.grade, gradeColor: operator.gradeColor,
      ...date,
    });
  }
  return profiles;
}

// The static homepage needs the full year, but not the calendar's card artwork or metadata.
export function loadHomeBirthdays() {
  return Array.from(uniqueProfiles(loadBirthdayProfiles()))
    .map(({ name, href, portrait, occasion, month, day }) => ({
      name: name.trim(), href, portrait, occasion, month, day,
    }));
}
