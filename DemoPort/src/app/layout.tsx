import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { profile, siteUrl } from "@/data/profile";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const title = `${profile.name} | 바이브코딩 · 에이전틱코딩 · Python · SwiftUI 강사`;
const description = `${profile.headline}. ${profile.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  keywords: ["바이브코딩", "에이전틱코딩", "Claude Code", "Python 강의", "SwiftUI 강의", "개발 강사", profile.name],
  authors: [{ name: profile.name }],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "/",
    siteName: `${profile.name} 강사`,
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col break-keep">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
