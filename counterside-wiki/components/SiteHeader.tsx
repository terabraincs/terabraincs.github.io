import Image from "next/image";
import Link from "next/link";
import SiteSettings from "@/components/SiteSettings";
import machineGap from "@/app/machine-gap.png";
import { SITE_NAME } from "@/lib/siteBrand";

const menuItems = [
  { label: "사원", href: "/characters" },
  { label: "오퍼레이터", href: "/operators" },
  { label: "함선", href: "/ships" },
  { label: "장비", href: "/equipment" },
  { label: "수집", href: "/collection" },
  { label: "스토리", href: "/story" },
  { label: "음악", href: "/music" },
  { label: "도구", href: "/tools" },
];

export default function SiteHeader() {
  return (
    <header className="relative z-50 shrink-0 border-b border-[#343844] bg-[#0b0d12] md:sticky md:top-0 md:bg-[#0b0d12]/95 md:backdrop-blur">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 sm:px-6 md:grid-cols-[auto_1fr_auto] lg:px-8">
        <Link
          href="/"
          aria-label={`TeraBrain(${SITE_NAME}) 홈으로 이동`}
          className="inline-flex w-fit shrink-0 items-center gap-3 rounded-lg transition hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-[#9ca3af] focus:ring-offset-2 focus:ring-offset-[#0b0d12]"
        >
          <span className="size-12 overflow-hidden rounded-full border-2 border-white bg-white">
            {/* 머신갑 PNG의 비대칭 투명 여백을 보정한다. */}
            <Image
              src={machineGap}
              alt=""
              priority
              className="size-full translate-x-[3.3%] translate-y-[0.75%] object-cover"
            />
          </span>
          <span className="text-2xl font-bold leading-none tracking-tight text-white">
            TeraBrain
          </span>
        </Link>

        <nav
          aria-label="주요 메뉴"
          className="col-span-full row-start-2 grid min-w-0 grid-cols-4 items-center gap-1 text-sm font-medium text-[#9ca3af] sm:flex sm:flex-wrap md:col-span-1 md:row-start-auto md:justify-end"
        >
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 whitespace-nowrap rounded py-2 text-center transition hover:bg-[#171a21] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#9ca3af] sm:px-2 lg:px-3"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <SiteSettings />
      </div>
    </header>
  );
}
