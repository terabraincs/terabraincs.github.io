import type { Metadata } from "next";
import PageBackLink from "@/components/PageBackLink";
import CollectionTitleList from "@/components/CollectionTitleList";
import SitePage from "@/components/SitePage";
import { getCollectionTitleData } from "@/lib/collectionTitles";

export const metadata: Metadata = {
  title: "칭호 | 카운터사이드 웹뷰어",
  description: "카운터사이드의 유저 칭호와 획득 조건을 확인하는 페이지입니다.",
};

export default function CollectionTitlesPage() {
  const { titles, categories } = getCollectionTitleData();

  return (
    <SitePage>
      <article className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <PageBackLink href="/collection">수집 요소</PageBackLink>

        <header className="mt-5 border-b border-[#343844] pb-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="text-3xl font-bold text-[#cfd4dc] sm:text-4xl">
              칭호
            </h1>
          </div>
        </header>

        <CollectionTitleList titles={titles} categories={categories} />
      </article>
    </SitePage>
  );
}
