import type { Metadata } from "next";
import PageBackLink from "@/components/PageBackLink";
import CollectionFrameList from "@/components/CollectionFrameList";
import SitePage from "@/components/SitePage";
import { getCollectionFrameData } from "@/lib/collectionFrames";

export const metadata: Metadata = {
  title: "프레임 | 카운터사이드 웹뷰어",
  description: "카운터사이드의 프로필 프레임을 확인하는 페이지입니다.",
};

export default function CollectionFramesPage() {
  const { frames } = getCollectionFrameData();

  return (
    <SitePage>
      <article className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <PageBackLink href="/collection">수집 요소</PageBackLink>

        <header className="mt-5 border-b border-[#343844] pb-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="text-3xl font-bold text-[#cfd4dc] sm:text-4xl">
              프레임
            </h1>
          </div>
        </header>

        <CollectionFrameList frames={frames} />
      </article>
    </SitePage>
  );
}
