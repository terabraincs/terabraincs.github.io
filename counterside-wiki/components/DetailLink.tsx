"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { preloadStaticDetails } from "@/components/useStaticDetails";
import { useHoverPreload } from "@/components/useHoverPreload";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string; detailUrl?: string };

export default function DetailLink({ href, detailUrl, prefetch, ...props }: Props) {
  const router = useRouter();
  const { hover } = useHoverPreload(href, detailUrl);
  async function prepare() {
    // Calendar links opt out of Next's viewport prefetch, including operators.
    if (prefetch === false) router.prefetch(href);
    if (detailUrl) await preloadStaticDetails(detailUrl);
  }
  return <Link {...props} href={href} prefetch={prefetch} {...hover(prepare)} />;
}
