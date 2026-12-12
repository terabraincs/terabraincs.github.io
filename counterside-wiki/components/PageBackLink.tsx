import type { ReactNode } from "react";
import Link from "next/link";

type PageBackLinkProps = {
  href: string;
  children: ReactNode;
};

export default function PageBackLink({ href, children }: PageBackLinkProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center text-sm font-semibold text-white transition hover:text-[#d1d5db]"
    >
      ← {children}
    </Link>
  );
}
