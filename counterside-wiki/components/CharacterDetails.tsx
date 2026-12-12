"use client";

import Link from "next/link";
import Image from "@/components/AssetImage";
import BattleVoiceList from "@/components/BattleVoiceList";
import CharacterAwakenCircuit from "@/components/CharacterAwakenCircuit";
import CharacterProfileIcon from "@/components/CharacterProfileIcon";
import CharacterReactorPanel from "@/components/CharacterReactorPanel";
import CharacterSkillIcon from "@/components/CharacterSkillIcon";
import { CharacterSkillMotionButton, CharacterSkillPlaybackProvider } from "@/components/CharacterSkillPlayback";
import CharacterSkinCard from "@/components/CharacterSkinCard";
import CharacterSpineViewer from "@/components/CharacterSpineViewer";
import CharacterStatsPanel from "@/components/CharacterStatsPanel";
import CharacterTeamup from "@/components/CharacterTeamup";
import CharacterTypeInfo from "@/components/CharacterTypeInfo";
import CollectionProfileDocument from "@/components/CollectionProfileDocument";
import CollectionProfilePanel from "@/components/CollectionProfilePanel";
import CollectionProfileSummary from "@/components/CollectionProfileSummary";
import DetailSection from "@/components/DetailSection";
import DialoguePanel, { type DialogueEntry } from "@/components/DialoguePanel";
import FloatingSectionNav from "@/components/FloatingSectionNav";
import ProfileIntroduction from "@/components/ProfileIntroduction";
import RarityIcon from "@/components/RarityIcon";
import SkillCard from "@/components/SkillCard";
import SkillDescription from "@/components/SkillDescription";
import UnusedVoiceList from "@/components/UnusedVoiceList";
import type { CharacterDetailPageData, CharacterSkill, PersonaLink } from "@/lib/characterDetailPageData";
import type { CharacterSkin } from "@/lib/characterSkins";
import type { EquipmentListItem } from "@/lib/equipment";
import type { CollectionTacticalTitleItem } from "@/lib/collectionTitles";
import type { CharacterDialogueAudio } from "@/lib/staticDetailExport";
import { useStaticDetails } from "@/components/useStaticDetails";

const skillTimeIconPath = "/ui/AB_UI_NKM_UI_LEADER_BOARD_TIME_ICON.png";

function LeftUnitPanel({ detail, tags }: Pick<CharacterDetailPageData, "detail" | "tags">) {
  return (
    <CollectionProfileSummary
      kind="character"
      name={detail.name}
      title={detail.title}
      grade={detail.grade}
      gradeColor={detail.gradeColor}
      imagePath={detail.imagePath}
      voiceActor={detail.voiceActor}
      unitType={detail.unitType}
      cost={detail.respawnCost || "-"}
      respawnCountText={detail.respawnCountText}
      tags={tags}
    >
      <CharacterAwakenCircuit grade={detail.grade} isAwakened={detail.isAwakened} />
    </CollectionProfileSummary>
  );
}

function SkillList({ skills, unitId }: { skills: CharacterSkill[]; unitId?: number }) {
  if (skills.length === 0) {
    return (
      <div className="mt-5 border border-[#343844] bg-[#171a21] px-4 py-8 text-center text-sm font-semibold text-[#9ca3af]">
        스킬 데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="mt-5 grid gap-4">
      {skills.map((skill) => (
        <SkillCard
          key={skill.id}
          icon={
            <CharacterSkillMotionButton {...skill.spinePlayback} skillName={skill.name}>
              {skill.iconPath ? (
                <CharacterSkillIcon
                  unitId={unitId}
                  src={skill.iconPath}
                  alt={`${skill.name} 아이콘`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xs font-bold text-[#565c6b]">NO IMAGE</span>
              )}
            </CharacterSkillMotionButton>
          }
        >
            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-[#4b5160] bg-[#222631] px-2 py-1 text-xs font-black text-[#cfd4dc]">
                {skill.type}
              </span>
              {skill.maxLevel !== 5 ? (
                <span className="text-xs font-bold text-[#9ca3af]">
                  최대 Lv. {skill.maxLevel}
                </span>
              ) : null}
              {skill.cooldown ? (
                <span className="flex items-center border-l border-[#4b5160] pl-2 text-sm font-bold text-[#b9bec8]">
                  <Image
                    src={skillTimeIconPath}
                    alt=""
                    width={18}
                    height={18}
                    className="mr-1 h-[18px] w-[18px] object-contain"
                  />
                  {skill.cooldown}
                </span>
              ) : null}
            </div>

            <h3 className="mt-3 text-xl font-black text-[#e5e7eb]">
              {skill.name}
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#c4c8d0]">
              <SkillDescription id={`${skill.id}-base`} text={skill.baseDescription} />
            </p>

            {skill.upgrades.length > 0 ? (
              <div className="mt-4 border-t border-[#343844] pt-2">
                {skill.upgrades.map((upgrade) => (
                  <div
                    key={`${skill.id}-${upgrade.level}`}
                    className="grid grid-cols-[58px_minmax(0,1fr)] gap-3 border-b border-[#2b2f39] py-2.5 last:border-b-0"
                  >
                    <span className="text-sm font-black text-[#bf9000]">
                      Lv. {upgrade.level}
                    </span>
                    <div className="min-w-0">
                      <span className="block whitespace-pre-line text-sm leading-6 text-[#b9bec8]">
                        <SkillDescription
                          id={`${skill.id}-level-${upgrade.level}`}
                          text={upgrade.description}
                        />
                      </span>
                      {upgrade.cooldown ? (
                        <div className="mt-1 flex items-center text-sm font-bold text-[#cfd4dc]">
                          <span>(쿨타임</span>
                          <Image
                            src={skillTimeIconPath}
                            alt=""
                            width={18}
                            height={18}
                            className="ml-1 mr-1 h-[18px] w-[18px] object-contain"
                          />
                          <span>{upgrade.cooldown}로 감소)</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
        </SkillCard>
      ))}
    </div>
  );
}

function SkinList({ skins }: { skins: CharacterSkin[] }) {
  if (skins.length === 0) {
    return (
      <div className="mt-5 border border-[#343844] bg-[#171a21] px-4 py-8 text-center text-sm font-semibold text-[#9ca3af]">
        등록된 스킨이 없습니다.
      </div>
    );
  }

  return (
    <div className="mt-5 grid gap-4">
      {skins.map((skin) => (
        <CharacterSkinCard key={skin.id} skin={skin} />
      ))}
    </div>
  );
}

function PersonaList({ personas }: { personas: PersonaLink[] }) {
  if (personas.length === 0) {
    return (
      <div className="mt-5 border border-[#343844] bg-[#171a21] px-4 py-8 text-center text-sm font-semibold text-[#9ca3af]">
        같은 이름의 다른 사원이 없습니다.
      </div>
    );
  }

  return (
    <div className="mt-5 grid gap-3 md:grid-cols-2">
      {personas.map((persona) => (
        <Link
          key={persona.id}
          href={persona.href}
          className="group grid grid-cols-[120px_minmax(0,1fr)] overflow-hidden border border-[#343844] bg-[#171a21] transition hover:border-white hover:bg-[#1d2029] sm:grid-cols-[150px_minmax(0,1fr)]"
        >
          <div className="flex items-center justify-center border-r border-[#343844] bg-[#111318] p-2">
            <div className="w-[104px] sm:w-[132px]">
              <div className="relative aspect-[256/354] w-full overflow-hidden bg-[#0b0d12]">
                {persona.imagePath ? (
                  <Image
                    src={persona.imagePath}
                    alt={`${persona.name} 이미지`}
                    fill
                    sizes="(min-width: 640px) 132px, 104px"
                    className="object-fill"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[10px] font-bold text-[#565c6b]">
                    NO IMAGE
                  </div>
                )}
              </div>
              <div
                className="h-1.5 w-full"
                style={{ backgroundColor: persona.gradeColor }}
              >
                <span className="sr-only">{persona.grade} 등급</span>
              </div>
            </div>
          </div>

          <div className="min-w-0 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              {persona.grade ? (
                <RarityIcon grade={persona.grade} size="sm" />
              ) : null}
              {persona.roleIconPath ? (
                <span
                  title={persona.roleType}
                  aria-label={persona.roleType}
                  className="flex h-7 w-7 items-center justify-center"
                >
                  <Image
                    src={persona.roleIconPath}
                    alt=""
                    width={26}
                    height={26}
                    className="h-[26px] w-[26px] object-contain"
                  />
                </span>
              ) : null}
              {persona.employeeId ? (
                <span className="text-[#9ca3af]">{persona.employeeId}</span>
              ) : null}
            </div>
            {persona.title ? (
              <p className="mt-3 text-sm font-bold text-[#9ca3af]">
                {persona.title}
              </p>
            ) : null}
            <h3 className="mt-1 text-lg font-black text-[#e5e7eb] transition group-hover:text-white">
              {persona.name}
            </h3>
          </div>
        </Link>
      ))}
    </div>
  );
}

function PrivateEquipmentList({
  equipment,
}: {
  equipment: EquipmentListItem[];
}) {
  return (
    <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {equipment.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className="group grid min-h-28 grid-cols-[112px_minmax(0,1fr)] overflow-hidden border border-[#343844] bg-[#171a21] transition hover:border-white hover:bg-[#1d2029] focus:outline-none focus:ring-2 focus:ring-[#9ca3af]"
        >
          <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-[#0f1117]">
            {item.backgroundImagePath ? (
              <Image
                src={item.backgroundImagePath}
                alt=""
                fill
                sizes="112px"
                className="object-cover"
              />
            ) : null}
            {item.imagePath ? (
              <Image
                src={item.imagePath}
                alt={`${item.name} 이미지`}
                fill
                sizes="112px"
                className="z-10 object-contain p-2"
              />
            ) : (
              <span className="relative z-10 text-[10px] font-bold text-[#565c6b]">
                NO IMAGE
              </span>
            )}
          </div>

          <div className="min-w-0 p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-black text-[#d1d5db]">
              <span>T{item.tier}</span>
              <RarityIcon grade={item.grade} size="sm" />
              <span className="text-[#9ca3af]">{item.position}</span>
            </div>
            <h3 className="mt-3 line-clamp-2 text-base font-black leading-6 text-white">
              {item.name}
            </h3>
          </div>
        </Link>
      ))}
    </div>
  );
}

function createTitleOutlineShadow(color: string) {
  return [
    `-1px -1px 0 ${color}`,
    `0 -1px 0 ${color}`,
    `1px -1px 0 ${color}`,
    `-1px 0 0 ${color}`,
    `1px 0 0 ${color}`,
    `-1px 1px 0 ${color}`,
    `0 1px 0 ${color}`,
    `1px 1px 0 ${color}`,
  ].join(", ");
}

function TacticalTitleList({
  titles,
}: {
  titles: CollectionTacticalTitleItem[];
}) {
  return (
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      {titles.map((title) => (
        <article
          key={title.id}
          className="min-w-0 border border-[#343844] bg-[#171a21] p-4"
        >
          <div className="flex justify-center border border-[#2b303a] bg-[#0b0d12] p-3">
            <div className="relative aspect-[4/1] w-full max-w-[256px] overflow-hidden">
              {title.imagePath ? (
                <Image
                  src={title.imagePath}
                  alt=""
                  fill
                  sizes="256px"
                  className="object-fill"
                />
              ) : null}
              {!title.isImageTitle ? (
                <span
                  className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm font-black"
                  style={{
                    color: title.textColor,
                    textShadow: createTitleOutlineShadow(title.outlineColor),
                  }}
                >
                  {title.name}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="border border-[#4b5563] bg-[#111318] px-2 py-1 text-[#c7cbd1]">
              전술 업데이트 {title.tacticalLevel}단계
            </span>
            {title.hasEffect ? (
              <span className="border border-[#4b5563] bg-[#111318] px-2 py-1 text-[#c7cbd1]">
                효과
              </span>
            ) : null}
          </div>

          <h3 className="mt-3 text-lg font-black text-white">{title.name}</h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#9ca3af]">
            {title.description}
          </p>
        </article>
      ))}
    </div>
  );
}

export default function CharacterDetails({ detailPath, remote, dialogueAudio, titleCall }: {
  detailPath: string;
  remote: boolean;
  dialogueAudio?: CharacterDialogueAudio;
  titleCall?: DialogueEntry | null;
}) {
  const { data, failed, retry } = useStaticDetails<CharacterDetailPageData>(detailPath, remote);
  if (!data) return failed ? (
    <div className="mt-8" role="alert">
      사원 세부 정보를 불러오지 못했습니다.
      <button className="ml-3 underline" onClick={retry}>다시 시도</button>
    </div>
  ) : <p className="mt-8" role="status">사원 세부 정보를 불러오는 중입니다.</p>;

  const { detail, mergedUnit, profileIcon, teamup, reactor, spineUnitStrId, spineModels,
    battleVoices, unusedVoices, visibleDetailSections, tags, typeInfo } = data;
  const sections = [...visibleDetailSections];
  if (titleCall && !sections.some(({ id }) => id === "dialogues")) {
    const next = sections.findIndex(({ id }) => ["titles", "persona", "teamup"].includes(id));
    sections.splice(next === -1 ? sections.length : next, 0, { id: "dialogues", title: "대사" });
  }
  return (
    <>
      <FloatingSectionNav
        sections={[
          { id: "profile", title: "프로필", number: null },
          ...sections.map((section, index) => ({ ...section, number: index + 1 })),
        ]}
        contentWidth="wide"
      />

      <section aria-label="프로필" className="mt-8 flex flex-wrap justify-center">
        <CharacterTypeInfo
          {...typeInfo}
        >
          <CollectionProfilePanel summary={<LeftUnitPanel detail={detail} tags={tags} />}>
            <CollectionProfileDocument
              fullHeight
              employeeId={detail.employeeId}
              profileTitle={detail.profileTitle}
              profileRows={detail.profileRows}
              measureTitle={detail.measureTitle}
              measureRows={detail.measureRows}
              team={detail.profileTeam}
            />
          </CollectionProfilePanel>
        </CharacterTypeInfo>
      </section>

      <CharacterSkillPlaybackProvider key={spineUnitStrId}>
      <div className="mt-8 space-y-10">
        {sections.map((section, index) => {
          if (section.id === "teamup" && teamup && mergedUnit) {
            return (
              <CharacterTeamup
                key={section.id}
                teamup={teamup}
                currentUnitId={mergedUnit.unitId}
                sectionNumber={index + 1}
              />
            );
          }

          if (section.id === "stats") {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <div className="mt-5 rounded-md border border-[#343844] bg-[#171a21] p-5">
                  <CharacterStatsPanel stats={detail.statRows} />
                </div>
              </DetailSection>
            );
          }

          if (section.id === "skills") {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <SkillList skills={detail.skills} unitId={mergedUnit?.unitId} />
              </DetailSection>
            );
          }

          if (section.id === "reactor" && reactor) {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <CharacterReactorPanel reactor={reactor} unitId={mergedUnit?.unitId} />
              </DetailSection>
            );
          }

          if (section.id === "spine") {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <CharacterSpineViewer key={spineUnitStrId} unitId={mergedUnit?.unitId} unitStrId={spineUnitStrId} models={spineModels} />
              </DetailSection>
            );
          }

          if (section.id === "equipment") {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <PrivateEquipmentList equipment={detail.privateEquipment} />
              </DetailSection>
            );
          }

          if (section.id === "skins") {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <SkinList skins={detail.skins} />
              </DetailSection>
            );
          }

          if (section.id === "dialogues") {
            const dialogues = dialogueAudio ? detail.dialogues.map(dialogue => ({
              ...dialogue,
              ...dialogueAudio[dialogue.id],
            })) : detail.dialogues;
            const regularDialogues = dialogues.filter((dialogue) => !dialogue.isLifetime);
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                {titleCall || dialogues.length > 0 ? (
                  <DialoguePanel
                    dialogues={titleCall ? [titleCall, ...regularDialogues] : regularDialogues}
                    extraDialogues={dialogues.filter((dialogue) => dialogue.isLifetime)}
                    extraTitle="종신계약 대사"
                    extraBadge="종신계약"
                  />
                ) : null}
                {battleVoices.length > 0 ? (
                  <div id="battle-dialogues" className="mt-5 scroll-mt-44 sm:scroll-mt-24">
                    <BattleVoiceList groups={battleVoices} target={{ unitStrId: spineUnitStrId }} />
                  </div>
                ) : null}
                {unusedVoices.length > 0 ? (
                  <div id="unused-dialogues" className="mt-5 scroll-mt-44 sm:scroll-mt-24">
                    <UnusedVoiceList groups={unusedVoices} />
                  </div>
                ) : null}
              </DetailSection>
            );
          }

          if (section.id === "titles") {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <TacticalTitleList titles={detail.tacticalTitles} />
              </DetailSection>
            );
          }

          if (section.id === "persona") {
            return (
              <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
                <PersonaList personas={detail.personas} />
              </DetailSection>
            );
          }

          return (
            <DetailSection key={section.id} id={section.id} title={section.title} number={index + 1}>
              <ProfileIntroduction text={detail.intro}>
                {profileIcon ? (
                  <div className="w-fit rounded-md border border-[#343844] bg-[#171a21] p-3">
                    <CharacterProfileIcon icon={profileIcon} name={detail.name} grade={detail.grade} />
                  </div>
                ) : null}
              </ProfileIntroduction>
            </DetailSection>
          );
        })}
      </div>
      </CharacterSkillPlaybackProvider>
    </>
  );
}
