"use client";

import Image from "@/components/AssetImage";
import Link from "next/link";
import EquipmentMainStatPanel from "@/components/EquipmentMainStatPanel";
import FloatingSectionNav from "@/components/FloatingSectionNav";
import RarityIcon from "@/components/RarityIcon";
import { useStaticDetails } from "@/components/useStaticDetails";
import type { EquipmentDetail, EquipmentSeriesLink } from "@/lib/equipment";

export default function EquipmentDetails({ detailPath, remote }: { detailPath: string; remote: boolean }) {
  const { data: equipment, failed, retry } = useStaticDetails<EquipmentDetail>(detailPath, remote);

  if (!equipment) return failed ? (
    <div className="mt-8" role="alert">
      장비 세부 정보를 불러오지 못했습니다.
      <button className="ml-3 underline" onClick={retry}>다시 시도</button>
    </div>
  ) : <p className="mt-8" role="status">장비 세부 정보를 불러오는 중입니다.</p>;

  const sections = [
    { id: "equipment-info", title: "장비 정보" },
    { id: "equipment-description", title: "장비 설명" },
    ...(equipment.seriesItems.length > 0
      ? [{ id: "equipment-series", title: "장비 세트" }]
      : []),
    { id: "equipment-main-stat", title: "주 능력치" },
    { id: "equipment-options", title: "보조 옵션" },
    ...(equipment.potentialOptions.length > 0
      ? [{ id: "equipment-potential", title: "잠재 옵션" }]
      : []),
    { id: "equipment-set-options", title: "세트 옵션" },
    ...(equipment.sameImageVariants.length > 0
      ? [{ id: "equipment-variants", title: "다른 티어·희귀도" }]
      : []),
  ];

  return (
    <>
      <FloatingSectionNav sections={sections} numbered={false} />
      <div className="mt-8 grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="self-start overflow-hidden rounded-md border border-[#343844] bg-[#171a21]">
          <div className="relative flex aspect-square items-center justify-center bg-[#0f1117]">
            {equipment.backgroundImagePath ? (
              <Image
                src={equipment.backgroundImagePath}
                alt=""
                fill
                sizes="(max-width: 1024px) 100vw, 360px"
                className="object-cover"
                priority
              />
            ) : null}
            {equipment.imagePath ? (
              <Image
                src={equipment.imagePath}
                alt={`${equipment.name} 이미지`}
                fill
                sizes="(max-width: 1024px) 100vw, 360px"
                className="z-10 object-contain p-5"
                priority
              />
            ) : (
              <span className="relative z-10 text-xs font-bold tracking-[0.2em] text-[#565c6b]">
                NO IMAGE
              </span>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <section id="equipment-info" className="scroll-mt-24">
            <SectionTitle title="장비 정보" />
            <div className="mt-4 grid grid-cols-2 border-l border-t border-[#343844] sm:grid-cols-3">
              <InfoCell label="장착 부위" value={equipment.position} />
              <InfoCell label="사원 타입" value={equipment.unitType} />
              <InfoCell label="구분" value={equipment.equipmentKind} />
            </div>
          </section>

          <div className="mt-8 grid gap-6">
            {equipment.privateUnits.length > 0 ? (
              <section
                id="equipment-private-unit"
                className="min-w-0 scroll-mt-24"
              >
                <SectionTitle title="전용 사원" />
                <div className="mt-4 flex flex-wrap gap-2">
                  {equipment.privateUnits.map((unit) => (
                    <Link
                      key={unit.id}
                      href={unit.href}
                      className="flex min-h-20 min-w-[220px] items-center overflow-hidden border border-[#343844] bg-[#171a21] text-sm font-black text-[#e5e7eb] transition hover:border-white hover:bg-[#1d2029] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#9ca3af]"
                    >
                      <span className="relative h-20 w-20 shrink-0 bg-[#0b0d12]">
                        {unit.imagePath ? (
                          <Image
                            src={unit.imagePath}
                            alt=""
                            fill
                            sizes="80px"
                            className="object-contain"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0 px-4 py-3">
                        {unit.title ? (
                          <span className="block truncate text-xs font-bold text-[#9ca3af]">
                            {unit.title}
                          </span>
                        ) : null}
                        <span className="mt-1 block truncate">
                          {unit.name}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

          </div>
        </div>
      </div>

      <section
        id="equipment-description"
        className="mt-10 min-w-0 scroll-mt-24"
      >
        <SectionTitle title="장비 설명" />
        <p className="mt-4 border-l-4 border-white bg-[#171a21] px-4 py-4 whitespace-pre-line text-sm leading-7 text-[#c7cbd1]">
          {equipment.description}
        </p>
      </section>

      {equipment.seriesItems.length > 0 ? (
        <section id="equipment-series" className="mt-10 scroll-mt-24">
          <SectionTitle title="장비 세트" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {equipment.seriesItems.map((seriesItem) => (
              <EquipmentSeriesCard
                key={seriesItem.id}
                item={seriesItem}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section id="equipment-main-stat" className="mt-10 scroll-mt-24">
        <SectionTitle title="주 능력치" />
        <EquipmentMainStatPanel
          label={equipment.mainStatLabel}
          values={equipment.mainStatValues}
        />
      </section>

      <section id="equipment-options" className="mt-10 scroll-mt-24">
        <SectionTitle title="보조 옵션" />
        {equipment.randomOptionGroups.length > 0 ? (
          <div className="mt-4 grid gap-5">
            {equipment.randomOptionGroups.map((group) => (
              <div key={group.label}>
                <h3 className="border-b border-[#343844] pb-2 text-base font-black text-white">
                  {group.label}
                </h3>
                <ul className="mt-3 grid grid-cols-2 border-l border-t border-[#343844] bg-[#171a21]">
                  {group.options.map((option) => (
                    <li
                      key={option}
                      className="min-w-0 break-words border-r border-b border-[#343844] px-3 py-3 text-sm font-semibold leading-6 text-[#c7cbd1] sm:px-4"
                    >
                      {option}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <EmptyMessage text="보조 옵션 데이터가 없습니다." />
        )}
      </section>

      {equipment.potentialOptions.length > 0 ? (
        <section
          id="equipment-potential"
          className="mt-10 scroll-mt-24"
        >
          <SectionTitle title="잠재 옵션" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {equipment.potentialOptions.map((option) => (
              <div
                key={option.id}
                className="rounded-md border border-[#343844] bg-[#171a21] p-4"
              >
                <h3 className="font-black text-white">{option.label}</h3>
                <ul className="mt-3 space-y-2 text-sm font-semibold text-[#9ca3af]">
                  {option.sockets.map((socket) => (
                    <li key={socket}>{socket}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section
        id="equipment-set-options"
        className="mt-10 scroll-mt-24"
      >
        <SectionTitle title="세트 옵션" />
        {equipment.setOptions.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {equipment.setOptions.map((setOption) => (
              <div
                key={setOption.id}
                className="grid min-h-28 grid-cols-[56px_minmax(0,1fr)] gap-3 rounded-md border border-[#343844] bg-[#171a21] p-4"
              >
                <div className="flex h-14 w-14 items-center justify-center bg-[#0b0d12]">
                  {setOption.iconPath ? (
                    <Image
                      src={setOption.iconPath}
                      alt=""
                      width={44}
                      height={44}
                      className="h-11 w-11 object-contain"
                    />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-white">
                    {setOption.name}
                  </h3>
                  <p className="mt-1 text-xs font-bold text-[#9ca3af]">
                    {setOption.requiredParts}세트
                  </p>
                  {setOption.effects.map((effect) => (
                    <p
                      key={effect}
                      className="mt-1 text-sm font-semibold text-[#c7cbd1]"
                    >
                      {effect}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyMessage text="적용 가능한 세트 옵션이 없습니다." />
        )}
      </section>

      {equipment.sameImageVariants.length > 0 ? (
        <section
          id="equipment-variants"
          className="mt-10 scroll-mt-24"
        >
          <SectionTitle title="다른 티어·희귀도" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {equipment.sameImageVariants.map((variant) => (
              <Link
                key={variant.id}
                href={variant.href}
                className="flex min-h-16 items-center justify-between gap-4 border border-[#343844] bg-[#171a21] px-4 py-3 transition hover:border-white hover:bg-[#1d2029] focus:outline-none focus:ring-2 focus:ring-[#9ca3af]"
              >
                <span className="min-w-0 truncate text-sm font-black text-white">
                  {variant.name}
                </span>
                <span className="flex shrink-0 items-center gap-2 text-sm font-black text-[#d1d5db]">
                  <span>T{variant.tier}</span>
                  <RarityIcon grade={variant.grade} size="sm" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

function EquipmentSeriesCard({ item }: { item: EquipmentSeriesLink }) {
  const content = (
    <>
      <span className="relative h-24 w-24 shrink-0 overflow-hidden bg-[#0f1117]">
        {item.backgroundImagePath ? (
          <Image
            src={item.backgroundImagePath}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
          />
        ) : null}
        {item.imagePath ? (
          <Image
            src={item.imagePath}
            alt=""
            fill
            sizes="96px"
            className="z-10 object-contain p-2"
          />
        ) : null}
      </span>
      <span className="min-w-0 px-3 py-3">
        <span className="flex flex-wrap items-center gap-2 text-xs font-black text-[#9ca3af]">
          <span>{item.position}</span>
          <span>T{item.tier}</span>
          <RarityIcon grade={item.grade} size="xs" />
        </span>
        <span className="mt-2 line-clamp-2 block text-sm font-black leading-5 text-white">
          {item.name}
        </span>
      </span>
    </>
  );
  const className = [
    "flex min-h-24 min-w-0 overflow-hidden border bg-[#171a21]",
    item.isCurrent
      ? "border-white ring-1 ring-white/30"
      : "border-[#343844] transition hover:border-white hover:bg-[#1d2029] focus:outline-none focus:ring-2 focus:ring-[#9ca3af]",
  ].join(" ");

  return item.isCurrent ? (
    <div className={className} aria-current="page">
      {content}
    </div>
  ) : (
    <Link href={item.href} className={className}>
      {content}
    </Link>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-r border-[#343844] bg-[#171a21] p-3">
      <p className="text-xs font-bold text-[#9ca3af]">{label}</p>
      <p className="mt-1 font-black text-white">{value || "-"}</p>
    </div>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="border-b border-[#343844] pb-3 text-xl font-black text-white">
      <span className="mr-2 text-white">■</span>
      {title}
    </h2>
  );
}

function EmptyMessage({ text }: { text: string }) {
  return (
    <div className="mt-4 border border-[#343844] bg-[#171a21] px-4 py-8 text-center text-sm font-semibold text-[#9ca3af]">
      {text}
    </div>
  );
}
