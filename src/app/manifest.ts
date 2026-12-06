import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Brief Post - 소상공인 정보 가이드",
    short_name: "Brief Post",
    description: "정책 신청 방법부터 세금·고용·사업 운영까지 실용 정보를 공식 자료와 함께 정리합니다.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
