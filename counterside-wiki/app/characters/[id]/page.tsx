import type { Metadata } from "next";
import PageBackLink from "@/components/PageBackLink";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import CharacterDetails from "@/components/CharacterDetails";
import { getCharacterDetail, getCharacterDetailPageData, getCharacterRouteIds } from "@/lib/characterDetailPageData";
import { getCharacterTitleCall } from "@/lib/characterTitleCall";
import { characterDetailExport, hasHostedStaticDetail } from "@/lib/staticDetailExport";

type CharacterDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getCharacterRouteIds().map(id => ({ id }));
}

export async function generateMetadata({
  params,
}: CharacterDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const detail = getCharacterDetail(id, {
    includeDialogues: false,
    includeEquipment: false,
    includeSkills: false,
    includeSkins: false,
    includeTitles: false,
  });

  return {
    title: `${detail.name || detail.employeeId || "사원 상세"} | 카운터사이드 웹뷰어`,
    description: "카운터사이드 사원 상세 정보를 정리하는 페이지입니다.",
  };
}

export default async function CharacterDetailPage({
  params,
}: CharacterDetailPageProps) {
  const { id } = await params;
  const data = getCharacterDetailPageData(id);
  const { detail } = data;
  const { filename, audio } = characterDetailExport(id, data);
  const detailPath = `/site-details/characters/${filename}`;

  return (
    <div id="profile" className="flex min-h-screen flex-col bg-[#0b0d12] text-[#e5e7eb]">
      <SiteHeader />
      <main className="flex-1">
        <article className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <PageBackLink href="/characters">사원 목록</PageBackLink>

          <header className="mt-5 border-b border-[#343844] pb-5">
            <h1 className="text-3xl font-bold text-[#cfd4dc] sm:text-4xl">
              {detail.name || "사원 상세"}
            </h1>
          </header>

          <CharacterDetails
            key={id}
            detailPath={detailPath}
            remote={hasHostedStaticDetail(detailPath)}
            dialogueAudio={audio}
            titleCall={getCharacterTitleCall(data.spineUnitStrId)}
          />
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
