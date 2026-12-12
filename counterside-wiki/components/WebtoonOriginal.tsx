"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useArchiveImageUrl } from "@/components/useArchiveImageUrl";
import { loadCloudflareWebtoonPage } from "@/lib/cloudflareWebtoons";
import { isWebtoonLanguage, type WebtoonLanguage } from "@/lib/webtoonTypes";

export default function WebtoonOriginal() {
  const params = useSearchParams();
  const id = params.get("id");
  const language = params.get("language") ?? "";
  const page = Number(params.get("page"));
  if (!id || !isWebtoonLanguage(language) || !Number.isSafeInteger(page) || page < 1) {
    return <p role="alert" className="p-6 text-center">유효한 웹툰 페이지 주소가 아닙니다.</p>;
  }

  return <OriginalImage key={JSON.stringify([id, language, page])} id={id} language={language} page={page} />;
}

function OriginalImage({ id, language, page }: { id: string; language: WebtoonLanguage; page: number }) {
  const load = useCallback(() => loadCloudflareWebtoonPage(id, language, page), [id, language, page]);
  const source = useArchiveImageUrl("", load);
  const [failed, setFailed] = useState(false);

  if (failed || source === "") {
    return <p role="alert" className="p-6 text-center">원본 이미지를 불러오지 못했습니다.</p>;
  }
  if (!source) {
    return <p role="status" className="p-6 text-center">원본 이미지를 불러오는 중입니다.</p>;
  }

  // The archived image has its own intrinsic size and needs no optimization.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="mx-auto block h-auto max-w-full" src={source} alt={`웹툰 원본 ${page}페이지`} onError={() => setFailed(true)} />;
}
