import { withCharacterDetail } from "@/lib/detailPreloads";
import HomeCalendar from "@/components/HomeCalendar";
import HubCard from "@/components/HubCard";
import SitePage from "@/components/SitePage";
import { loadHomeBirthdays } from "@/lib/birthdayCalendar";
import { cloudflareAssetUrl } from "@/lib/cloudflareAssets";
import { getWebtoonCover } from "@/lib/webtoons";
import { cloudflareImageUrl } from "@/lib/cloudflareDirectAssets";
import { SITE_NAME } from "@/lib/siteBrand";

// Keep the home cards independent of the full gallery and menu ZIPs.
function homeThumbnail(file: string) {
  return cloudflareAssetUrl(`/site-runtime/media/home/${file}.webp`);
}

const webtoonCover = getWebtoonCover();
const hubCards = [
  {
    title: "사원",
    href: "/characters",
    imagePath:
      "/unit/unit_face/AB_UNIT_FACE_CARD_NKM_UNIT_SD_C_YOO_MI_NA.png",
  },
  {
    title: "장비",
    href: "/equipment",
    imagePath: homeThumbnail("equipment.0e59ccbee21ddf54"),
  },
  {
    title: "함선",
    href: "/ships",
    imagePath: homeThumbnail("ships.cf459aa464cbc7c1"),
  },
  {
    title: "오퍼레이터",
    href: "/operators",
    imagePath: cloudflareImageUrl("/operator/operator_skill/OPR_LEE_SUYEON.png"),
  },
  {
    title: "수집 요소",
    href: "/collection",
    imagePath: homeThumbnail("collection.ce678f8b4252fcd5"),
  },
  {
    title: "주크박스",
    href: "/music",
    imagePath: homeThumbnail("music.63f72da96eb65774"),
    imagePosition: "center 30%",
  },
  {
    title: "공식 웹툰",
    href: "/webtoons",
    imagePath: webtoonCover.imagePath,
    webtoonCover,
  },
  {
    title: "일러스트",
    href: "/illustrations",
    imagePath: homeThumbnail("illustrations.54520fc11edc8f03"),
  },
  {
    title: "인게임 가이드",
    href: "/guide",
    imagePath: homeThumbnail("guide.50dcc6aea46c58e3"),
  },
  {
    title: "스토리 뷰어",
    href: "/story",
    imagePath: "/story/detail-thumbnails/BG_SUB_FAILURE.png",
    imagePosition: "center 30%",
  },
  {
    title: "미니게임",
    href: "/minigames",
    imagePath:
      "/minigames/match-ten/images/texture/UI_SINGLE_MATCHTEN_CUT_02.png",
    overlayImagePath:
      "/minigames/match-ten/images/texture/UI_SINGLE_MATCHTEN_DECO_01.png",
  },
  {
    title: "도구",
    href: "/tools",
    imagePath: "/tools/squad-tools.svg",
  },
];

const backupLinks = [
  {
    title: "라운지",
    href: "https://lounge.counterside.kro.kr/",
  },
  {
    title: "홈페이지",
    href: "https://counterside.kro.kr/",
  },
];

export default function Home() {
  return (
    <SitePage>
      <section data-home-hub className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="break-keep text-[clamp(1.75rem,9vw,2.25rem)] font-bold leading-tight text-white sm:text-5xl">
            {SITE_NAME}
          </h1>
          <p className="mt-4 text-sm leading-6 text-[#9ca3af] sm:text-base">
            이 웹페이지는 자료를 소유, 권리를 주장하지 않습니다. 모든 권리는
            Studiobside Co., Ltd에게 있습니다
          </p>
        </div>

        <HomeCalendar birthdays={loadHomeBirthdays().map(withCharacterDetail)} />

        <hr className="my-5 border-[#343844] sm:my-7" />

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {hubCards.map((card) => (
            <HubCard key={card.href} {...card} />
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-5">
          {backupLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[88px] items-center justify-between gap-1 rounded-lg border border-[#343844] bg-[#171a21] p-3 text-base font-bold text-white transition duration-200 hover:-translate-y-1 hover:border-white hover:shadow-[0_18px_50px_rgba(255,255,255,0.18)] focus:outline-none focus:ring-2 focus:ring-white sm:gap-4 sm:p-5 sm:text-xl"
            >
              <span>{link.title} <span className="block sm:inline">백업</span></span>
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </section>
    </SitePage>
  );
}
