import type { Metadata } from "next";
import StoryOperationScrollHotkeyOverlayProvider from "@/components/story/StoryOperationScrollHotkeyOverlay";
import SiteSettings from "@/components/SiteSettings";
import "./globals.css";

export const metadata: Metadata = {
  title: "카운터사이드 웹뷰어",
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
