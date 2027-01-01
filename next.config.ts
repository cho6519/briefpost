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
  async redirects() {
    return [
      { source: "/blog/small-business-electricity-bill-special-support-guide", destination: "/blog/2026-small-business-electricity-bill-support-guide", permanent: true },
      { source: "/blog/smallbiz-store-demolition-subsidy-250-guide", destination: "/blog/hope-return-package-store-demolition-support-2026-guide", permanent: true },
      { source: "/blog/hope-return-package-store-demolition-subsidy-qualification", destination: "/blog/hope-return-package-store-demolition-support-2026-guide", permanent: true },
      { source: "/blog/energy-corporation-energy-voucher-find-service-expansion-guide", destination: "/blog/heating-cost-energy-voucher-guide", permanent: true },
      { source: "/blog/busan-small-business-energy-voucher-application-period", destination: "/blog/heating-cost-energy-voucher-guide", permanent: true },
      { source: "/blog/solo-business-health-insurance-calculation-and-adjustment", destination: "/blog/business-health-insurance-system-reform-and-adjustment-guide", permanent: true },
      { source: "/blog/2026-small-business-policy-fund-loan", destination: "/blog/2026-small-business-low-interest-refinancing-loan-guide-mv3thf3f", permanent: true },
      { source: "/blog/2027-small-business-support-policy-fund-guide-mxy3znfg", destination: "/blog/2027-small-business-support-fund-integrated-announcement", permanent: true },
      { source: "/blog/small-business-support-expansion-policy-fund-guide", destination: "/blog/2027-small-business-support-fund-integrated-announcement", permanent: true },
      { source: "/blog/small-business-policy-fund-interest-subsidy-loan-guide-mxv71z8d", destination: "/blog/local-government-small-biz-interest-subsidy-guarantee-guide", permanent: true },
    ];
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
