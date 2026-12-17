import type { Metadata } from "next";
import Link from "next/link";
import Image from "@/components/AssetImage";
import CatalogPage from "@/components/CatalogPage";
import { toolsCatalog } from "@/lib/tools";

export const metadata: Metadata = {
  title: "도구",
  description: "카운터사이드 관련 도구를 선택하는 페이지입니다.",
};

export default function ToolsPage() {
  return (
    <CatalogPage title="도구">
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {toolsCatalog.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools/${tool.slug}`}
            className="group relative min-h-[300px] overflow-hidden rounded-md border border-[#343844] bg-[#111318] transition hover:border-white focus:outline-none focus:ring-2 focus:ring-white"
          >
            <Image
              src={tool.imagePath}
              alt=""
              fill
              loading="eager"
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              className="object-cover object-center transition duration-300 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/10" />
            <div className="relative flex min-h-[300px] flex-col justify-end p-6">
              <h2 className="text-2xl font-black text-white">{tool.title}</h2>
            </div>
          </Link>
        ))}
      </div>
    </CatalogPage>
  );
}
