import type { Metadata } from "next";
import CatalogPage from "@/components/CatalogPage";
import SquadCodeTool from "@/components/SquadCodeTool";
import { loadSquadCatalog } from "@/lib/squadCatalog";

export const metadata: Metadata = {
  title: "편성 공유코드 | 도구 | 카운터사이드 웹뷰어",
  description: "카운터사이드 소대를 편성하고 공유코드를 생성하거나 확인할 수 있습니다.",
};

export default function SquadCodePage() {
  return (
    <CatalogPage title="편성 공유코드" backLink={{ href: "/tools", label: "도구 목록" }}>
      <SquadCodeTool catalog={loadSquadCatalog()} />
    </CatalogPage>
  );
}
