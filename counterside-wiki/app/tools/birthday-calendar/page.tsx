import { withCharacterDetail } from "@/lib/detailPreloads";
import type { Metadata } from "next";
import BirthdayCalendar from "@/components/BirthdayCalendar";
import CatalogPage from "@/components/CatalogPage";
import { loadBirthdayProfiles } from "@/lib/birthdayCalendar";

export const metadata: Metadata = {
  title: "생일 달력 | 도구",
  description: "카운터사이드 사원과 오퍼레이터의 생일과 기념일을 월별로 확인할 수 있습니다.",
};

export default function BirthdayCalendarPage() {
  return (
    <CatalogPage wide title="생일 달력" backLink={{ href: "/tools", label: "도구 목록" }}>
      <BirthdayCalendar profiles={loadBirthdayProfiles().map(withCharacterDetail)} />
    </CatalogPage>
  );
}
