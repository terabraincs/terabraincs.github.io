import fs from "node:fs";
import path from "node:path";
import type { CharacterCard } from "@/components/CharacterSearchList";
import { loadCharacters } from "@/lib/characters";
import { getCharacterTypeInfoCatalog } from "@/lib/characterTypeInfo";
import { loadOperators, type OperatorListItem } from "@/lib/operators";
import { loadShips, type ShipListItem } from "@/lib/ships";

export type SquadCatalogEntry = {
  id: number;
  name: string;
  title: string;
  imagePath: string;
  href: string;
  grade: string;
  gradeColor: string;
  role?: string;
  roleIconPath?: string;
  cost?: number;
};

export type SquadCatalog = {
  units: SquadCatalogEntry[];
  ships: SquadCatalogEntry[];
  operators: SquadCatalogEntry[];
  shipIdAliases: Record<string, number>;
  lists: {
    characters: CharacterCard[];
    ships: ShipListItem[];
    operators: OperatorListItem[];
  };
};

type UnitTemplate = {
  m_UnitID: number;
  m_UnitStrID: string;
  m_FaceCardName?: string;
};

type ShipBuildRow = {
  m_ShipID: number;
  m_ShipName: string;
};

type JsonTable<T> = { data: T[] };

let cachedCatalog: SquadCatalog | undefined;

function readJson<T>(section: string, filename: string): T {
  const folders = section
    ? [path.join("json", section), path.join("json", "KR", section), "json", "json/KR"]
    : ["json", "json/KR"];
  const file = folders
    .map((folder) => path.join(process.cwd(), folder, filename))
    .find((candidate) => fs.existsSync(candidate));
  if (!file) throw new Error(`Missing squad catalog data: ${filename}`);
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

function faceCardPath(folder: string, template: UnitTemplate): string {
  if (!template.m_FaceCardName) {
    throw new Error(`Missing squad face-card template: ${template.m_UnitStrID}`);
  }
  const filename = template.m_FaceCardName.endsWith(".png")
    ? template.m_FaceCardName
    : `${template.m_FaceCardName}.png`;
  // Keep the client-declared path even when media is hosted remotely. AssetImage
  // resolves it through the shared image catalog; a local file is not required.
  return `${folder}/${filename}`;
}

function getShipStage(row: ShipBuildRow): number {
  return Number(row.m_ShipName.match(/_(\d+)$/)?.[1] ?? 0);
}

/** Server-side catalogs shared by the listing pages and numeric squad editor. */
export function loadSquadCatalog(): SquadCatalog {
  if (cachedCatalog) return cachedCatalog;

  const characters = loadCharacters().filter((character) => !character.isPlaceholder);
  const unitTemplates = [
    ...readJson<JsonTable<UnitTemplate>>("", "004_LUA_UNIT_TEMPLET_BASE_h.json").data,
    ...readJson<JsonTable<UnitTemplate>>("character", "006_LUA_UNIT_TEMPLET_BASE6_g.json").data,
  ];
  const templatesByName = new Map(unitTemplates.map((row) => [row.m_UnitStrID, row]));
  const roles = new Map(
    getCharacterTypeInfoCatalog().tabs
      .flatMap((tab) => tab.sections)
      .find((section) => section.id === "role")?.items.map((item) => [item.label, item]) ?? [],
  );

  const units = characters.map((unit): SquadCatalogEntry => {
    if (!unit.unitId) throw new Error(`Missing squad unit template ID: ${unit.id}`);
    const role = roles.get(unit.roleType ?? "");
    return {
      id: unit.unitId,
      name: unit.name,
      title: unit.title,
      imagePath: unit.imagePath ?? "",
      href: unit.href,
      grade: unit.grade,
      gradeColor: unit.gradeColor,
      role: role?.label,
      roleIconPath: role?.iconPath,
      cost: unit.cost,
    };
  });

  const shipBuildRows = readJson<JsonTable<ShipBuildRow>>(
    "ship", "136_LUA_SHIP_BUILD_TEMPLET_g.json",
  ).data;
  const shipIdAliases: Record<string, number> = {};
  const shipList = loadShips();
  const ships = shipList.map((ship): SquadCatalogEntry => {
    const stages = shipBuildRows
      .filter((row) => row.m_ShipName.replace(/_\d+$/, "") === ship.id)
      .sort((a, b) => getShipStage(a) - getShipStage(b));
    const finalStage = stages[stages.length - 1];
    const template = finalStage && templatesByName.get(finalStage.m_ShipName);
    if (!finalStage || !template) throw new Error(`Missing squad ship stages: ${ship.id}`);
    for (const stage of stages) shipIdAliases[String(stage.m_ShipID)] = finalStage.m_ShipID;
    return {
      id: finalStage.m_ShipID,
      name: ship.name,
      title: ship.title,
      imagePath: ship.imagePath || faceCardPath("/ship/ship_ilust", template),
      href: ship.href,
      grade: ship.grade,
      gradeColor: ship.gradeColor,
    };
  });

  const operatorTemplates = new Map(
    readJson<JsonTable<UnitTemplate>>("operator", "011_LUA_UNIT_TEMPLET_BASE_OPR_a.json")
      .data.map((row) => [row.m_UnitStrID, row]),
  );
  const operatorList = loadOperators();
  const operators = operatorList.map((operator): SquadCatalogEntry => {
    const template = operatorTemplates.get(operator.id);
    if (!template) throw new Error(`Missing squad operator template: ${operator.id}`);
    return {
      id: template.m_UnitID,
      name: operator.name,
      title: operator.title,
      imagePath: operator.imagePath || faceCardPath("/operator/operator_face", template),
      href: operator.href,
      grade: operator.grade,
      gradeColor: operator.gradeColor,
    };
  });

  cachedCatalog = {
    units,
    ships,
    operators,
    shipIdAliases,
    lists: {
      characters,
      ships: shipList.map((ship, index) => ({ ...ship, imagePath: ships[index].imagePath })),
      operators: operatorList.map((operator, index) => ({ ...operator, imagePath: operators[index].imagePath })),
    },
  };
  return cachedCatalog;
}
