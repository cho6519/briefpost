import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import Script from "next/script";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import { getSiteUrl } from "@/lib/siteUrl";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  display: "swap",
  variable: "--font-noto-kr",
});

const notoSerifKr = Noto_Serif_KR({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-noto-serif-kr",
});

const siteUrl = getSiteUrl();
const adClient =
  process.env.NEXT_PUBLIC_ENABLE_ADS === "true"
    ? process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID
    : undefined;
const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1120" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BriefPost — 1인 사업자·소상공인 세무·금융·노무 실무 블로그",
    template: "%s | BriefPost",
  },
  description:
    "개인사업자와 프리랜서, 소상공인을 위한 부가세·종소세 절세, 정책자금 조건 비교, 1인 사업자 보험·노무 기준, AI 경영 자동화 실무 가이드와 계산기를 제공합니다.",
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
    title: "BriefPost — 1인 사업자·소상공인 세무·금융·노무 실무 블로그",
    description:
      "공식 법령과 원문 공고를 대조해 정리한 세무, 사업자 금융, 노무, 디지털 자동화 실전 가이드와 계산기를 제공합니다.",
    url: siteUrl,
    siteName: "BriefPost",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BriefPost — 1인 사업자·소상공인 세무·금융·노무 실무 블로그",
    description:
      "사업자 세무·정책자금·노무·디지털 경영 자동화 실무 블로그입니다.",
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
    <html
      lang="ko"
      suppressHydrationWarning
      className={`h-full antialiased ${inter.variable} ${notoSansKr.variable} ${notoSerifKr.variable}`}
    >
      <head>
        {adClient && (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
        {gaId && (
          <>
            <Script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        )}
      </head>
      <body className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 selection:bg-[#0F2942] selection:text-white">
        <Header />
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
