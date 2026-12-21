import { withCharacterDetail } from "@/lib/detailPreloads";
import type { Metadata } from "next";
import CharacterSearchList from "@/components/CharacterSearchList";
import CatalogPage from "@/components/CatalogPage";
import { loadCharacters } from "@/lib/characters";

export const metadata: Metadata = {
  title: "사원",
  description: "카운터사이드 사원 목록을 확인하는 페이지입니다.",
};

export default function CharactersPage() {
  return (
    <CatalogPage title="사원 목록">
      <CharacterSearchList characters={loadCharacters().map(withCharacterDetail)} />
    </CatalogPage>
  );
}
