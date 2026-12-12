import type { Metadata } from "next";
import CatalogPage from "@/components/CatalogPage";
import ImageMaker from "@/components/ImageMaker";
import { loadImageMakerCatalog } from "@/lib/imageMakerCatalog";

export const metadata: Metadata = {
  title: "나만의 카드·아이템 만들기 | 도구 | 카운터사이드 웹뷰어",
  description: "기존 이미지와 내 이미지를 조합하고 브라우저에서 카드와 아이템 이미지를 만듭니다.",
};

export default function ImageMakerPage() {
  return (
    <CatalogPage title="나만의 카드·아이템 만들기" backLink={{ href: "/tools", label: "도구 목록" }}>
      <ImageMaker catalog={loadImageMakerCatalog()} />
    </CatalogPage>
  );
}
