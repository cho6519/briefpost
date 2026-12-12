import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3", "pg"],
  outputFileTracingIncludes: {
    "/*": ["./data/news-p0.db"],
    "/api/thumb": [
      "./public/fonts/Pretendard-Bold.otf",
      "./public/images/posts/**/*",
      "./public/images/editorial/pillar-tax.jpg",
      "./public/images/editorial/pillar-finance.jpg",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
