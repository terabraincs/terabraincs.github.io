import type { Metadata } from "next";
import PageBackLink from "@/components/PageBackLink";
import { notFound } from "next/navigation";
import EquipmentDetails from "@/components/EquipmentDetails";
import { hasHostedStaticDetail, staticDetailPath } from "@/lib/staticDetailExport";
import RarityIcon from "@/components/RarityIcon";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import {
  getEquipmentDetail,
  getEquipmentRouteIds,
} from "@/lib/equipment";

type EquipmentDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getEquipmentRouteIds().map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: EquipmentDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const equipment = getEquipmentDetail(id);

  return {
    title: `${equipment?.name ?? "장비 상세"} | 카운터사이드 웹뷰어`,
    description: "카운터사이드 장비 상세 정보를 확인하는 페이지입니다.",
  };
}

export default async function EquipmentDetailPage({
  params,
}: EquipmentDetailPageProps) {
  const { id } = await params;
  const equipment = getEquipmentDetail(id);

  if (!equipment) {
    notFound();
  }
  const detailPath = staticDetailPath("equipment", id, equipment);



  return (
    <div className="flex min-h-screen flex-col bg-[#0b0d12] text-[#e5e7eb]">
      <SiteHeader />

      <main className="flex-1">
        <article className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <PageBackLink href="/equipment">장비 목록</PageBackLink>

          <header className="mt-5 border-b border-[#343844] pb-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h1 className="text-3xl font-black text-white sm:text-4xl">
                {equipment.name}
              </h1>
              <div className="flex flex-wrap gap-2">
                <InfoBadge text={`T${equipment.tier}`} />
                <span className="inline-flex items-center rounded border border-[#343844] bg-[#171a21] px-3 py-2">
                  <RarityIcon grade={equipment.grade} size="md" />
                </span>
                <InfoBadge text={equipment.position} />
                <InfoBadge text={equipment.unitType} />
                {equipment.equipmentKind === "렐릭 장비" ? (
                  <InfoBadge text="렐릭 장비" />
                ) : null}
                {equipment.isExclusive ? <InfoBadge text="전용장비" /> : null}
                {equipment.privateUnitNames.map((unitName) => (
                  <InfoBadge key={unitName} text={unitName} />
                ))}
              </div>
            </div>
          </header>

          <EquipmentDetails key={id} detailPath={detailPath} remote={hasHostedStaticDetail(detailPath)} />
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}

function InfoBadge({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded border border-[#343844] bg-[#171a21] px-3 py-2 text-sm font-black text-white">
      {text}
    </span>
  );
}
