import { NextResponse } from "next/server";
import { getArticlesAsync } from "@/lib/articles";
import { resolveBlogCategory } from "@/config/categories";
import { getSiteUrl } from "@/lib/siteUrl";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const siteUrl = getSiteUrl();
  const { articles } = await getArticlesAsync({ limit: 50, blogOnly: true });

  const items = articles
    .map((article) => {
      const url = `${siteUrl}/blog/${article.slug}`;
      const pubDate = new Date(article.updatedAt || article.createdAt || Date.now()).toUTCString();
      const description = article.metaDescription || article.summary || "";
      const category = resolveBlogCategory(article.category, article.title).name;

      return `    <item>
      <title><![CDATA[${article.title}]]></title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${description}]]></description>
      <category><![CDATA[${category}]]></category>
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>BriefPost — 소상공인 세무·자금·운영 실전 블로그</title>
    <link>${siteUrl}</link>
    <description>소상공인과 1인 사업자를 위한 세무·절세, 정책자금, 노무·매장운영, 디지털 실무 가이드 블로그</description>
    <language>ko</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>`;

  return new NextResponse(rssXml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
