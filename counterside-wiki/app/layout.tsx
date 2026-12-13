import type { Metadata } from "next";
import StoryOperationScrollHotkeyOverlayProvider from "@/components/story/StoryOperationScrollHotkeyOverlay";
import { SiteAudioGesture } from "@/components/SiteSettings";
import { SITE_NAME } from "@/lib/siteBrand";
import machineGap from "./machine-gap.png";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  applicationName: SITE_NAME,
  icons: { apple: machineGap.src },
  description: "카운터사이드 인게임 정보 사이트 입니다.",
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
        <SiteAudioGesture />
      </body>
    </html>
  );
}
