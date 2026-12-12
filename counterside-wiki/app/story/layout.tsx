import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import StoryMobileViewport from "@/components/story/StoryMobileViewport";

export default function StoryLayout({ children }: { children: ReactNode }) {
  return (
    <StoryMobileViewport header={<SiteHeader />} footer={<SiteFooter />}>
      {children}
    </StoryMobileViewport>
  );
}
