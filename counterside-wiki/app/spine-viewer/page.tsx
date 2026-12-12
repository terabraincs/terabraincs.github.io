import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import SpineViewer from "@/components/SpineViewer";

export const metadata: Metadata = {
  title: "Spine 뷰어 | 카운터사이드 웹뷰어",
  description:
    "카운터사이드 카드 일러스트와 Spine 3.7 애니메이션을 확인하는 뷰어입니다.",
};

export default function SpineViewerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#080a0f] text-[#e5e7eb]">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <header className="border-b border-[#343844] pb-6">
            <h1 className="text-3xl font-bold text-white sm:text-4xl">
              Spine 애니메이션 뷰어
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[#9ca3af] sm:text-base">
              카드 일러스트는 PNG로, 스탠딩·인게임·SD는 Spine으로 확인할 수
              있습니다. Spine 모델은 캔버스를 드래그해 이동하고 마우스 휠로
              확대하거나 축소할 수 있습니다.
            </p>
          </header>

          <SpineViewer />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
