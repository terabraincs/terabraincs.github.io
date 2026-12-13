import type { Metadata } from "next";
import StoryOperationScrollHotkeyOverlayProvider from "@/components/story/StoryOperationScrollHotkeyOverlay";
import SiteSettings from "@/components/SiteSettings";
import { SITE_NAME } from "@/lib/siteBrand";
import machineGap from "./machine-gap.png";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  applicationName: SITE_NAME,
  icons: { apple: machineGap.src },
  description:
    "카운터사이드의 사원, 장비, 함선, 오퍼레이터, 콘텐츠 정보를 정리하는 웹사이트입니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>
        <StoryOperationScrollHotkeyOverlayProvider>
          {children}
        </StoryOperationScrollHotkeyOverlayProvider>
        <SiteSettings placement="floating" />
      </body>
    </html>
  );
}
