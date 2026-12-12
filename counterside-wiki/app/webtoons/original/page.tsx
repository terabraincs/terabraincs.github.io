import { Suspense } from "react";
import type { Metadata } from "next";
import WebtoonOriginal from "@/components/WebtoonOriginal";

export const metadata: Metadata = { title: "웹툰 원본" };

export default function WebtoonOriginalPage() {
  return (
    <main data-webtoon-original className="min-h-dvh bg-[#171a21] text-[#e5e7eb]">
      <Suspense fallback={<p role="status" className="p-6 text-center">원본 이미지를 불러오는 중입니다.</p>}>
        <WebtoonOriginal />
      </Suspense>
    </main>
  );
}
