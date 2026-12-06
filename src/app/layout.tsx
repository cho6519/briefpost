import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import { getSiteUrl } from "@/lib/siteUrl";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = getSiteUrl();
const adClient = process.env.NEXT_PUBLIC_ENABLE_ADS === "true"
  ? process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID
  : undefined;

export const viewport: Viewport = {
  themeColor: "#101828",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BRIEFPOST — 소상공인 실전 정보 가이드",
    template: "%s | BRIEFPOST",
  },
  description: "소상공인 정책 신청 방법부터 세금·고용·사업 운영까지, 필요한 정보를 공식 자료와 함께 알기 쉽게 안내합니다.",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "BRIEFPOST — 소상공인 실전 정보 가이드",
    description: "소상공인 정책과 사업 운영에 필요한 정보를 공식 자료와 함께 정리합니다.",
    url: siteUrl,
    siteName: "Brief Post",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BRIEFPOST — 소상공인 실전 정보 가이드",
    description: "소상공인 정책과 사업 운영에 필요한 정보를 공식 자료와 함께 정리합니다.",
  },
  verification: {
    google: "kQuFAyO0YE_YE_v2Hn2MPjHdG6HkXW_lAGPs-E2g0So",
    other: {
      "naver-site-verification": "d82d4537edb61c62c480aee081f939b9cb57cc18",
      "google-adsense-account": "ca-pub-5916106612077152",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning className="h-full antialiased">
      <head>
        {/* 구글 애드센스 공식 비동기 로더 (환경변수 설정 시 활성화) */}
        {adClient && (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
      </head>
      <body className={`${inter.className} site-body min-h-screen flex flex-col selection:bg-blue-600 selection:text-white`}>
        <Header />
        <main className="site-main">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
