import db from "./db";
import { isNeonConfigured, getNeonSql } from "./neonDb";
import { isPublishingEnabled } from "./publishingControl";
import {
  BLOG_CATEGORIES,
  getAllLegacyCategoryAliases,
  getBlogCategoryBySlug,
} from "@/config/categories";

export interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  summary: string | null;
  category: string;
  metaTitle: string | null;
  metaDescription: string | null;
  thumbnailUrl: string | null;
  sourceUrl: string | null;
  faq?: string | null;
  ctaType?: "subsidy" | "general" | string | null;
  imageTheme?: "housing" | "finance" | "youth" | "policy" | string | null;
  highlightBadge?: string | null;
  card_title?: string | null;
  status?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CreateArticleInput = Omit<Article, "id" | "createdAt" | "updatedAt"> & {
  createdAt?: string;
};

export interface GetArticlesOptions {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  blogOnly?: boolean;
}

export interface PaginatedArticles {
  articles: Article[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * 5대 핵심 블로그 카테고리(표준) + 레거시 호환
 */
export const PRIMARY_CATEGORIES = BLOG_CATEGORIES.map((c) => c.name);

/**
 * GNB 탭 클릭 및 URL 쿼리 파라미터 호환용 스마트 카테고리 매칭
 */
export function getCategoryAliases(category: string): string[] {
  const bySlug = getBlogCategoryBySlug(category);
  if (bySlug) {
    return Array.from(new Set([bySlug.name, bySlug.shortName, ...bySlug.aliases]));
  }
  const norm = category.trim().replace(/\s+/g, "");
  for (const cat of BLOG_CATEGORIES) {
    if (
      cat.name.replace(/\s+/g, "") === norm ||
      cat.shortName.replace(/\s+/g, "") === norm ||
      cat.aliases.some((a) => a.replace(/\s+/g, "") === norm)
    ) {
      return Array.from(new Set([cat.name, cat.shortName, ...cat.aliases]));
    }
  }
  if (norm.includes("정책자금") || norm.includes("대출") || norm === "정책·지원금") {
    return getBlogCategoryBySlug("finance")!.aliases;
  }
  if (norm.includes("지원금") || norm.includes("바우처") || norm.includes("보조금") || norm.includes("복지")) {
    return Array.from(new Set([getBlogCategoryBySlug("subsidy")!.name, ...getBlogCategoryBySlug("subsidy")!.aliases]));
  }
  if (norm.includes("세금") || norm.includes("절세") || norm.includes("세무")) {
    return getBlogCategoryBySlug("tax")!.aliases;
  }
  if (norm.includes("인건비") || norm.includes("4대보험") || norm.includes("보험료") || norm.includes("폐업") || norm.includes("재기") || norm.includes("노무")) {
    return getBlogCategoryBySlug("operations")!.aliases;
  }
  if (norm.includes("테크") || norm.includes("IT") || norm.includes("디지털") || norm.includes("AI")) {
    return getBlogCategoryBySlug("digital-work")!.aliases;
  }
  return [category];
}

export function estimateReadingMinutes(content: string): number {
  const plain = (content || "").replace(/\s+/g, "");
  return Math.max(2, Math.round(plain.length / 450));
}

const BLOG_TAG_DICTIONARY: Array<{ tag: string; slug: string; patterns: RegExp[] }> = [
  { tag: "정부지원금·바우처", slug: "gov-subsidy", patterns: [/정부\s*지원금/, /지원금/, /바우처/, /보조금/, /장려금/, /국비\s*지원/, /전기요금\s*특별지원/, /고효율\s*설비/, /두루누리/, /희망리턴/] },
  { tag: "부가가치세", slug: "vat", patterns: [/부가가치세/, /부가세/, /간이과세/, /매입세액/, /세금계산서/] },
  { tag: "종합소득세·법인", slug: "income-tax", patterns: [/종합소득세/, /필요경비/, /1인\s*법인/, /프리랜서/, /절세/] },
  { tag: "노란우산공제", slug: "yellow-umbrella", patterns: [/노란우산/] },
  { tag: "정책자금·대출", slug: "policy-fund", patterns: [/정책자금/, /경영안정자금/, /소진공/, /대환대출/, /저금리/] },
  { tag: "1인사업자·4대보험", slug: "labor-insurance", patterns: [/4대보험/, /두루누리/, /주휴수당/, /고용보험/, /건강보험/, /산재보험/] },
  { tag: "폐업·임대차", slug: "restart-support", patterns: [/폐업/, /점포\s*철거/, /희망리턴/, /새출발기금/, /임대차/] },
  { tag: "AI·경영자동화", slug: "smart-store-ai", patterns: [/스마트상점/, /키오스크/, /AI/i, /자동화/, /소상공인365/, /ERP/i, /스마트플레이스/] },
  { tag: "복지·생활지원금", slug: "welfare-support", patterns: [/청년\s*월세/, /월세\s*특별지원/, /부모급여/, /아동수당/, /문화누리/, /긴급복지/, /기초생활/, /주거급여/, /생계급여/, /내일배움카드/, /청년\s*도약계좌/, /민생회복/, /근로장려금/, /자녀장려금/] },
];

export function extractArticleTags(article: Pick<Article, "title" | "category" | "summary">): Array<{ tag: string; slug: string }> {
  const haystack = `${article.title} ${article.category} ${article.summary || ""}`;
  const matched = BLOG_TAG_DICTIONARY.filter((item) => item.patterns.some((rx) => rx.test(haystack))).map(
    ({ tag, slug }) => ({ tag, slug })
  );
  if (matched.length === 0) {
    return [{ tag: "소상공인 실무", slug: "small-business" }];
  }
  return matched.slice(0, 4);
}

export function getTagDictionary() {
  return BLOG_TAG_DICTIONARY;
}

/**
 * 기사 목록 페이지네이션 및 카테고리 필터링 조회 (Thin Content 및 DRAFT 완전 차단)
 */
export function getArticles(options: GetArticlesOptions = {}): PaginatedArticles {
  const page = Math.max(1, options.page || 1);
  const limit = Math.max(1, options.limit || 10);
  const offset = (page - 1) * limit;
  const category = options.category;

  let total = 0;
  let articles: Article[] = [];

  const clauses = ["status = 'PUBLISHED'", "LENGTH(content) >= 1000"];
  const params: Array<string | number> = [];
  if (category && category !== "all") {
    const aliases = getCategoryAliases(category);
    const isDigital = category === "digital-work" || category.includes("디지털");
    const isSubsidy = category === "subsidy" || category.includes("지원금") || category.includes("바우처");
    if (isDigital) {
      clauses.push(
        `(category IN (${aliases.map(() => "?").join(",")}) OR title LIKE '%스마트상점%' OR title LIKE '%키오스크%' OR title LIKE '%AI%' OR title LIKE '%ICT%' OR title LIKE '%디지털%')`
      );
      params.push(...aliases);
    } else if (isSubsidy) {
      clauses.push(
        `(category IN (${aliases.map(() => "?").join(",")}) OR title LIKE '%지원금%' OR title LIKE '%바우처%' OR title LIKE '%보조금%' OR title LIKE '%장려금%' OR title LIKE '%전기요금%' OR title LIKE '%고효율 설비%' OR title LIKE '%희망리턴패키지%' OR title LIKE '%점포 철거%' OR title LIKE '%점포철거%' OR title LIKE '%두루누리%' OR title LIKE '%청년월세%' OR title LIKE '%청년 월세%' OR title LIKE '%청년도약계좌%' OR title LIKE '%내일배움카드%' OR title LIKE '%부모급여%' OR title LIKE '%아동수당%' OR title LIKE '%긴급복지%' OR title LIKE '%주거급여%' OR title LIKE '%생계급여%' OR title LIKE '%기초연금%' OR title LIKE '%문화누리%' OR title LIKE '%민생회복%' OR title LIKE '%국비 지원%' OR title LIKE '%국비지원%')`
      );
      params.push(...aliases);
    } else {
      clauses.push(`category IN (${aliases.map(() => "?").join(",")})`);
      params.push(...aliases);
    }
  } else if (options.blogOnly) {
    const allowed = getAllLegacyCategoryAliases();
    clauses.push(`category IN (${allowed.map(() => "?").join(",")})`);
    params.push(...allowed);
  }
  const query = options.search?.trim().toLocaleLowerCase("ko-KR");
  if (query) {
    clauses.push("(LOWER(title) LIKE ? OR LOWER(COALESCE(summary, '')) LIKE ? OR LOWER(content) LIKE ?)");
    const pattern = `%${query}%`;
    params.push(pattern, pattern, pattern);
  }
  const where = clauses.join(" AND ");
  total = (db.prepare(`SELECT COUNT(*) as count FROM articles WHERE ${where}`).get(...params) as { count: number }).count;
  articles = db.prepare(`SELECT * FROM articles WHERE ${where} ORDER BY createdAt DESC, id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset) as Article[];

  return {
    articles,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
  };
}

export const BANNED_SLUGS = new Set(["subsidy-welfare"]);

/**
 * Slug 기반 단일 기사 상세 조회 (SEO용 메타데이터 생성 및 상세 렌더링에 사용)
 * - URL 디코딩(decodeURIComponent)과 원본 슬러그 양방향 매칭 지원
 */
export function getArticleBySlug(slug: string): Article | null {
  if (!slug) return null;
  const rawSlug = slug.trim();
  let decodedSlug = rawSlug;
  try {
    decodedSlug = decodeURIComponent(rawSlug);
  } catch {
    // 디코딩 실패 시 rawSlug 유지
  }

  if (
    BANNED_SLUGS.has(rawSlug) ||
    BANNED_SLUGS.has(decodedSlug) ||
    rawSlug.includes("column") ||
    decodedSlug.includes("column") ||
    rawSlug.includes("opinion") ||
    decodedSlug.includes("opinion")
  ) {
    return null;
  }

  // 디코딩 슬러그 우선 조회 및 원본 인코딩 슬러그 듀얼 매칭
  const stmt = db.prepare("SELECT * FROM articles WHERE slug = ? OR slug = ? LIMIT 1");
  const article = stmt.get(decodedSlug, rawSlug) as Article | undefined;
  if (!article) return null;

  // 혹시라도 칼럼/사설 글이 감지되면 DB에서 영구 삭제하고 404(null) 반환
  if (
    article.title.includes("칼럼") ||
    article.title.includes("사설") ||
    article.title.includes("오피니언")
  ) {
    return null;
  }

  return article;
}

/**
 * ID 기반 단일 기사 상세 조회 (article/[id] 라우트 대응)
 */
export function getArticleById(id: number | string): Article | null {
  const numId = Number(id);
  if (isNaN(numId)) return null;
  const stmt = db.prepare("SELECT * FROM articles WHERE id = ? LIMIT 1");
  const article = stmt.get(numId) as Article | undefined;
  return article || null;
}

/**
 * 동일 카테고리 내 관련 기사 3선 조회 (독자 체류 시간 극대화 및 이탈 방지)
 */
export function getRelatedArticles(currentSlug: string, category: string, limit: number = 3): Article[] {
  // 1. 같은 카테고리 내 현재 기사를 제외한 최신 기사 조회 (PUBLISHED 및 고품질 필터링)
  const stmt = db.prepare(`
    SELECT * FROM articles 
    WHERE status = 'PUBLISHED' AND LENGTH(content) >= 1000 AND category = ? AND slug != ? 
    ORDER BY createdAt DESC, id DESC 
    LIMIT ?
  `);
  let related = stmt.all(category, currentSlug, limit) as Article[];

  // 2. 만약 해당 카테고리 기사가 부족한 경우, 다른 최신 기사로 보충
  if (related.length < limit) {
    const needed = limit - related.length;
    const existingSlugs = [currentSlug, ...related.map((a) => a.slug)];
    const placeholders = existingSlugs.map(() => "?").join(",");
    const fallbackStmt = db.prepare(`
      SELECT * FROM articles 
      WHERE status = 'PUBLISHED' AND LENGTH(content) >= 1000 AND slug NOT IN (${placeholders})
      ORDER BY createdAt DESC, id DESC 
      LIMIT ?
    `);
    const fallbacks = fallbackStmt.all(...existingSlugs, needed) as Article[];
    related = [...related, ...fallbacks];
  }

  return related;
}

/**
 * 신규 기사 저장 (송출 파이프라인 연동용)
 */
export function createArticle(input: CreateArticleInput): Article {
  if (!isPublishingEnabled()) {
    throw new Error("PUBLISHING_DISABLED: article writes are disabled in read-only mode.");
  }

  const stmt = db.prepare(`
    INSERT INTO articles (
      title, slug, content, summary, category, 
      metaTitle, metaDescription, thumbnailUrl, sourceUrl, faq, ctaType, imageTheme, highlightBadge, card_title, createdAt
    ) VALUES (
      @title, @slug, @content, @summary, @category, 
      @metaTitle, @metaDescription, @thumbnailUrl, @sourceUrl, @faq,
      COALESCE(@ctaType, 'general'),
      @imageTheme,
      @highlightBadge,
      @card_title,
      COALESCE(@createdAt, CURRENT_TIMESTAMP)
    )
  `);

  const info = stmt.run({
    title: input.title,
    slug: input.slug,
    content: input.content,
    summary: input.summary || null,
    category: input.category,
    metaTitle: input.metaTitle || input.title,
    metaDescription: input.metaDescription || input.summary || null,
    thumbnailUrl: input.thumbnailUrl || null,
    sourceUrl: input.sourceUrl || null,
    faq: typeof input.faq === "object" && input.faq !== null ? JSON.stringify(input.faq) : (input.faq || null),
    ctaType: input.ctaType || "general",
    imageTheme: input.imageTheme || null,
    highlightBadge: input.highlightBadge || null,
    card_title: input.card_title || null,
    createdAt: input.createdAt || null,
  });

  const getStmt = db.prepare("SELECT * FROM articles WHERE id = ?");
  return getStmt.get(info.lastInsertRowid) as Article;
}

/**
 * 기존 기사 필드 일괄 업데이트 (롱폼 재가공 및 DB 갱신용)
 */
export function updateArticle(
  id: number,
  data: Partial<CreateArticleInput>
): void {
  if (!isPublishingEnabled()) {
    throw new Error("PUBLISHING_DISABLED: article writes are disabled in read-only mode.");
  }

  const fields: string[] = [];
  const params: Record<string, unknown> = { id };

  if (data.title !== undefined) {
    fields.push("title = @title");
    params.title = data.title;
  }
  if (data.slug !== undefined) {
    fields.push("slug = @slug");
    params.slug = data.slug;
  }
  if (data.content !== undefined) {
    fields.push("content = @content");
    params.content = data.content;
  }
  if (data.summary !== undefined) {
    fields.push("summary = @summary");
    params.summary = data.summary;
  }
  if (data.category !== undefined) {
    fields.push("category = @category");
    params.category = data.category;
  }
  if (data.metaTitle !== undefined) {
    fields.push("metaTitle = @metaTitle");
    params.metaTitle = data.metaTitle;
  }
  if (data.metaDescription !== undefined) {
    fields.push("metaDescription = @metaDescription");
    params.metaDescription = data.metaDescription;
  }
  if (data.thumbnailUrl !== undefined) {
    fields.push("thumbnailUrl = @thumbnailUrl");
    params.thumbnailUrl = data.thumbnailUrl;
  }
  if (data.faq !== undefined) {
    fields.push("faq = @faq");
    params.faq = typeof data.faq === "object" && data.faq !== null ? JSON.stringify(data.faq) : data.faq;
  }
  if (data.ctaType !== undefined) {
    fields.push("ctaType = @ctaType");
    params.ctaType = data.ctaType;
  }
  if (data.imageTheme !== undefined) {
    fields.push("imageTheme = @imageTheme");
    params.imageTheme = data.imageTheme;
  }
  if (data.highlightBadge !== undefined) {
    fields.push("highlightBadge = @highlightBadge");
    params.highlightBadge = data.highlightBadge;
  }
  if (data.card_title !== undefined) {
    fields.push("card_title = @card_title");
    params.card_title = data.card_title;
  }

  if (fields.length === 0) return;

  fields.push("updatedAt = CURRENT_TIMESTAMP");

  const query = `UPDATE articles SET ${fields.join(", ")} WHERE id = @id`;
  db.prepare(query).run(params);
}

import { ALLOWED_CATEGORIES } from "./ai";

export const CORE_CATEGORIES = ["정책·지원금", "금융·경제", "테크·IT", "사회·문화"] as const;

/**
 * 당일(또는 최근 24시간) 카테고리별 발행된 기사 건수 조회 (균등 쿼터 배정용)
 */
export function getCategoryCountsToday(): Record<string, number> {
  const result: Record<string, number> = {
    "정책·지원금": 0,
    "금융·경제": 0,
    "테크·IT": 0,
    "사회·문화": 0,
  };

  try {
    const stmt = db.prepare(`
      SELECT category, COUNT(*) as cnt 
      FROM articles 
      WHERE createdAt >= datetime('now', '-24 hours')
      GROUP BY category
    `);
    const rows = stmt.all() as { category: string; cnt: number }[];
    for (const r of rows) {
      if (r.category in result) {
        result[r.category] = r.cnt;
      }
    }
  } catch (err) {
    console.warn("[DB] 당일 카테고리 통계 조회 예외:", err);
  }

  return result;
}

/**
 * DB 전체 카테고리별 총 누적 기사 수 조회 (카테고리 균형도 평가용)
 */
export function getCategoryTotalCounts(): Record<string, number> {
  const result: Record<string, number> = {
    "정책·지원금": 0,
    "금융·경제": 0,
    "테크·IT": 0,
    "사회·문화": 0,
  };

  try {
    const stmt = db.prepare(`
      SELECT category, COUNT(*) as cnt 
      FROM articles 
      GROUP BY category
    `);
    const rows = stmt.all() as { category: string; cnt: number }[];
    for (const r of rows) {
      result[r.category] = r.cnt;
    }
  } catch (err) {
    console.warn("[DB] 카테고리 전체 통계 조회 예외:", err);
  }

  return result;
}

/**
 * 등록된 카테고리 목록 조회 (5대 핵심 카테고리 고정 노출 보장)
 */
export function getAllCategories(): string[] {
  return [...PRIMARY_CATEGORIES];
}

/** Returns only keywords observed in the Google Trends Korea feed. */
export async function getObservedTrendsAsync(limit = 8): Promise<Array<{ keyword: string; category: string; discoveredAt: string }>> {
  const sql = isNeonConfigured() ? getNeonSql() : null;
  if (!sql) return [];
  const safeLimit = Math.max(1, Math.min(20, Math.floor(limit)));
  const rows = await sql`
    SELECT keyword, category, discovered_at AS "discoveredAt"
    FROM pipeline_keywords
    WHERE source ILIKE '%Google Trends Korea RSS%'
    ORDER BY discovered_at DESC
    LIMIT ${safeLimit}
  `;
  return rows.map((row) => ({
    keyword: String(row.keyword),
    category: String(row.category || ""),
    discoveredAt: String(row.discoveredAt),
  }));
}

/**
 * DB에 저장된 모든 sourceUrl 목록 조회 (중복 필터링을 위한 Set 반환)
 */
export function getAllSourceUrls(): Set<string> {
  const stmt = db.prepare("SELECT sourceUrl FROM articles WHERE sourceUrl IS NOT NULL");
  const rows = stmt.all() as { sourceUrl: string }[];
  return new Set(rows.map((r) => r.sourceUrl.trim()));
}

/**
 * 특정 sourceUrl이 이미 DB에 존재하는지 확인
 */
export function articleExistsBySourceUrl(sourceUrl: string): boolean {
  if (!sourceUrl) return false;
  const stmt = db.prepare("SELECT 1 FROM articles WHERE sourceUrl = ? LIMIT 1");
  return Boolean(stmt.get(sourceUrl.trim()));
}

/**
 * 특정 slug가 이미 DB에 존재하는지 확인
 */
export function isSlugExists(slug: string): boolean {
  if (!slug) return false;
  const stmt = db.prepare("SELECT 1 FROM articles WHERE slug = ? LIMIT 1");
  return Boolean(stmt.get(slug.trim()));
}

/**
 * 특정 ID의 기사 삭제
 */
export function deleteArticleById(id: number): boolean {
  if (!isPublishingEnabled()) {
    throw new Error("PUBLISHING_DISABLED: article writes are disabled in read-only mode.");
  }

  if (!id) return false;
  const stmt = db.prepare("DELETE FROM articles WHERE id = ?");
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * DB 내 본문 중복 여부 판별 (동일 본문 또는 80% 이상 유사한 본문 중복 원천 차단)
 */
export function isDuplicateArticleContent(content: string, excludeId?: number): boolean {
  if (!content) return false;
  const clean = content
    .replace(/^#+.*$/gm, "")
    .replace(/[|:\-_*~`]/g, " ")
    .replace(/\s+/g, "")
    .trim();
  if (clean.length < 50) return false;

  const sample1 = clean.slice(0, 150);
  const sample2 = clean.slice(150, 300);

  const stmt = db.prepare(`
    SELECT id, content FROM articles 
    ${excludeId ? "WHERE id != ?" : ""}
    ORDER BY id DESC LIMIT 100
  `);
  const rows = (excludeId ? stmt.all(excludeId) : stmt.all()) as { id: number; content: string }[];

  for (const r of rows) {
    if (r.content === content) return true;
    const rClean = r.content
      .replace(/^#+.*$/gm, "")
      .replace(/[|:\-_*~`]/g, " ")
      .replace(/\s+/g, "")
      .trim();
    if (rClean.length < 50) continue;

    if (rClean.includes(sample1) || (sample2.length > 50 && rClean.includes(sample2))) {
      return true;
    }
  }
  return false;
}

/**
 * 동일 카테고리 내 최근 기사 제목과의 유사도 판별 (동일 이슈 중복 발행 원천 차단)
 */
export function isDuplicateArticleTitle(
  title: string,
  category: string,
  threshold = 0.48,
  excludeId?: number
): boolean {
  if (!title) return false;
  const clean = (t: string) => t.replace(/[^가-힣a-zA-Z0-9]/g, "").toLowerCase();
  const cTarget = clean(title);
  if (!cTarget || cTarget.length < 6) return false;

  const stmt = db.prepare(`
    SELECT id, title FROM articles 
    WHERE category = ? 
    ${excludeId ? "AND id != ?" : ""}
    ORDER BY id DESC LIMIT 40
  `);
  const recents = (excludeId ? stmt.all(category, excludeId) : stmt.all(category)) as {
    id: number;
    title: string;
  }[];

  const getBigrams = (s: string) => {
    const set = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
    return set;
  };
  const bTarget = getBigrams(cTarget);
  if (bTarget.size === 0) return false;

  for (const r of recents) {
    const cOther = clean(r.title);
    if (cOther === cTarget) return true;
    const bOther = getBigrams(cOther);
    if (bOther.size === 0) continue;

    let intersection = 0;
    for (const b of bTarget) {
      if (bOther.has(b)) intersection++;
    }
    const dice = (2 * intersection) / (bTarget.size + bOther.size);
    if (dice >= threshold) {
      return true;
    }
  }
  return false;
}

/**
 * 중복 없는 고유한 영문 슬러그 생성 (중복 시 타임스탬프 또는 난수 추가)
 */
export function ensureUniqueSlug(baseSlug: string): string {
  let cleanSlug = baseSlug
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70);

  if (!cleanSlug) {
    cleanSlug = "article";
  }

  // 중복이 없으면 그대로 사용
  if (!isSlugExists(cleanSlug)) {
    return cleanSlug;
  }

  // 중복 시 타임스탬프 부착
  const timestamp = Date.now().toString(36);
  const candidate = `${cleanSlug}-${timestamp}`;
  if (!isSlugExists(candidate)) {
    return candidate;
  }

  // 극단적 중복 시 추가 난수 부착
  const random = Math.floor(Math.random() * 10000);
  return `${cleanSlug}-${timestamp}-${random}`;
}

/**
 * sitemap 생성 및 사전 렌더링용 전체 slug 목록 조회
 */
export function getAllArticleSlugs(): { slug: string; updatedAt: string }[] {
  const stmt = db.prepare(`
    SELECT slug, updatedAt FROM articles 
    WHERE status = 'PUBLISHED'
      AND LENGTH(content) >= 1000
      AND slug != 'subsidy-welfare' 
      AND slug NOT LIKE '%opinion%' 
      AND slug NOT LIKE '%column%'
      AND title NOT LIKE '%[칼럼]%'
      AND title NOT LIKE '%[사설]%'
      AND title NOT LIKE '%[오피니언]%'
      AND title NOT LIKE '%칼럼%'
    ORDER BY createdAt DESC
  `);
  return stmt.all() as { slug: string; updatedAt: string }[];
}

/**
 * 최근 발행된 기사들의 썸네일 URL Set을 조회하여 신규 기사와의 썸네일 중복(Collision)을 원천 방지
 */
export function getRecentThumbnailUrls(limit: number = 60): Set<string> {
  const stmt = db.prepare(
    "SELECT thumbnailUrl FROM articles WHERE thumbnailUrl IS NOT NULL ORDER BY id DESC LIMIT ?"
  );
  const rows = stmt.all(limit) as { thumbnailUrl: string }[];
  return new Set(rows.map((r) => r.thumbnailUrl).filter(Boolean));
}

/**
 * 초기 테스트 및 데모용 시드 데이터 적재
 */
export function seedArticlesIfNeeded(): void {
  const countStmt = db.prepare("SELECT COUNT(*) as count FROM articles");
  const { count } = countStmt.get() as { count: number };

  if (count > 0) return;

  const sampleArticles: CreateArticleInput[] = [
    {
      title: "2026 청년 주택드림 청약통장 자격 요건 및 신청 방법 총정리",
      slug: "youth-housing-dream-account-2026-guide",
      category: "정책·지원금",
      summary: "1. 만 19~34세 무주택 청년을 대상으로 연 소득 5,000만원 이하 시 최대 연 4.5% 금리 혜택을 제공합니다.\n2. 청약 당첨 시 분양가의 최대 80%까지 최저 연 2.2% 고정 저리 대출(주택드림대출)이 연계 지원됩니다.\n3. 전국 주요 시중은행 모바일 뱅킹 앱 또는 영업점에서 소득확인증명서 제출을 통해 즉시 가입 가능합니다.",
      content: `
청년 계층의 주거 안정과 내 집 마련 자산 형성을 원스톱으로 지원하는 '2026 청년 주택드림 청약통장'의 핵심 개편 내용과 신청 절차를 친절하게 정리해 드립니다.

## 누가 받을 수 있나? (지원 대상 및 자격 요건)

기존 청년 우대형 청약통장 대비 소득 기준이 대폭 완화되어 보다 폭넓은 청년층이 혜택을 누릴 수 있습니다.

- **연령 기준:** 만 19세 이상 ~ 만 34세 이하 청년 (병역 복무 기간 최대 6년 인정 시 최고 만 40세까지)
- **소득 요건:** 직전 연도 신고 소득 5,000만 원 이하 (근로소득, 사업소득, 프리랜서 포함)
- **주택 소유 여부:** 가입 시점 기준 무주택자 (세대주 여부 무관)

## 무엇이 얼마나 달라지나? (핵심 변경 혜택 및 지원 내용)

단순 이자율 혜택을 넘어, 실제 아파트 청약 당첨 시 초저리 장기 분양 대출로 직결되는 파격적인 혜택이 주어집니다.

1. **우대 금리 제공:** 납입 기간 2년 이상 시 최대 연 4.5%의 높은 우대 금리 적용
2. **소득공제 및 비과세:** 연간 납입액(최대 300만 원)의 40% 소득공제 및 이자소득 500만 원까지 비과세
3. **주택드림 연계 대출:** 본 통장으로 청약 당첨 시, 분양가 6억 원 이하·전용면적 85㎡ 이하 주택에 대해 최저 연 2.2% 금리로 최장 40년 만기 주택담보대출 지원

## 어떻게 신청하나? (신청 방법, 일정, 주의사항)

- **신청 장소:** KB국민, 신한, 하나, 우리, NH농협, IBK기업 등 전국 주택청약 수탁은행 영업점 또는 공식 모바일 뱅킹 앱
- **준비 서류:** 주민등록등본, 직전년도 소득확인증명서(청년우대형 청약통장용), 신분증
- **기존 가입자 전환:** 기존 '청년우대형 청약통장' 가입자는 별도 신청 없이 자동 전환되며, 일반 '주택청약종합저축' 가입자는 자격 충족 시 전환 신청을 통해 기존 납입 횟수와 납입액을 100% 승계받을 수 있습니다.
      `.trim(),
      metaTitle: "2026 청년 주택드림 청약통장 자격 요건 및 신청 방법 총정리 | 정책 가이드",
      metaDescription: "최대 4.5% 금리와 최저 2.2% 연계 대출을 지원하는 2026 청년 주택드림 청약통장 신청 자격과 소득 기준, 전환 방법을 상세히 안내합니다.",
      thumbnailUrl: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80",
      sourceUrl: "https://www.molit.go.kr",
      createdAt: new Date().toISOString(),
    },
    {
      title: "구글 딥마인드, 차세대 에이전트 AI 프레임워크 공개 및 엔터프라이즈 도입 가속화",
      slug: "google-deepmind-next-gen-agent-framework",
      category: "테크·IT",
      summary: "1. 구글 딥마인드가 자율 판단과 도구 호출 능력을 대폭 강화한 차세대 에이전트 프레임워크를 공개했습니다.\n2. 복잡한 워크플로우를 서브에이전트 협업으로 분할 처리하여 태스크 완료율을 40% 이상 개선했습니다.\n3. 기업용 클라우드 환경과의 통합 가이드를 함께 배포하여 산업 전반의 AI 적용 속도가 빨라질 전망입니다.",
      content: `
구글 딥마인드가 인공지능 에이전트의 실시간 문제 해결 및 도구 조작 능력을 혁신적으로 향상시킨 새로운 아키텍처를 공식 발표했습니다.

## 핵심 기술 변화: 다중 에이전트 협업 시스템

기존 단일 LLM 중심의 명령 수행 방식에서 벗어나, 이번 프레임워크는 작업을 계획하는 플래너 에이전트와 도구를 직접 실행하는 워커 에이전트로 역할을 명확히 분리했습니다.

- **자율 계획 수립(Autonomous Planning):** 복잡한 목표를 수신하면 3단계 이상의 하위 계획을 수립하고 조건 분기를 처리합니다.
- **실시간 도구 피드백 루프:** 코드 실행, 브라우저 탐색, DB 쿼리 등의 결과를 실시간 피드백 받아 오류 발생 시 즉시 우회 전략을 마련합니다.
- **저지연 최적화:** 토큰 소모를 줄이면서도 추론 속도를 2배 이상 끌어올렸습니다.

## 엔터프라이즈 환경에서의 시사점

이번 기술 공개는 단순 챗봇을 넘어 소프트웨어 엔지니어링, 데이터 분석, 금융 모델링 등 고도의 전문 분야에서 에이전트가 실질적인 협업자로 안착할 수 있는 토대를 마련했다는 평가를 받고 있습니다.
      `.trim(),
      metaTitle: "구글 딥마인드 차세대 에이전트 AI 프레임워크 공개 | AI 뉴스",
      metaDescription: "구글 딥마인드가 발표한 자율 판단과 멀티 에이전트 협업 중심의 차세대 AI 프레임워크 핵심 요약 및 엔터프라이즈 분석.",
      thumbnailUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
      sourceUrl: "https://deepmind.google/discover/blog/",
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      title: "글로벌 기준금리 동향과 2026 하반기 금융 시장 투자 전망",
      slug: "global-interest-rate-financial-market-outlook-2026",
      category: "금융·경제",
      summary: "1. 주요국 중앙은행들의 통화정책 완화 기조 속에 금리 인하 사이클이 본격화되고 있습니다.\n2. 예금 및 채권 수익률 변화에 대응하여 고정 수익형 자산과 배당주 중심의 포트폴리오 재편이 주목받고 있습니다.\n3. 부동산 PF 시장 및 가계대출 건전성 지표가 향후 금융권 건전성의 핵심 변수로 지목됩니다.",
      content: `
글로벌 주요 중앙은행들의 금리 인하 기조와 함께 하반기 가계 및 기업 금융 환경에 큰 변화가 예상되고 있습니다.

## 누가 영향받나? (적용 대상 및 시장 참여자)

- **대출 이용자:** 변동금리 주택담보대출 및 신용대출을 보유한 차주의 이자 상환 부담 경감
- **예금 생활자:** 고금리 예적금 만기 도래에 따른 대체 투자처 발굴 필요성 대두
- **기업 자금조달:** 회사채 발행 금리 하락으로 설비 투자 및 차환 발행 여건 개선

## 무엇이 얼마나 달라지나? (핵심 금융 환경 변화)

기존의 고금리 긴축 국면에서 점진적인 유동성 공급 국면으로 전환되면서 자산 배분 전략의 획기적인 수정이 요구됩니다.

- **대출 금리 인하 체감:** 기준금리 인하에 발맞추어 코픽스(COFIX) 연동 대출금리 점진적 안정세
- **포트폴리오 다변화:** 단기 파킹통장에서 장기 우량 국채 및 배당 성장 ETF로의 자금 이동 가속화

## 어떻게 대응하나? (금융 소비자를 위한 행동 요령)

1. **대출 갈아타기(대환) 점검:** 온라인 원스톱 대환대출 인프라를 활용하여 더 낮은 금리의 상품으로 적극적인 교체 검토
2. **중도상환수수료 감면 조건 확인:** 만기 전 상환 시 수수료 면제 시점을 확인하여 대출 다이어트 실행
3. **분산 투자 원칙 준수:** 특정 자산 몰빵을 지양하고 금리 변동성에 대비한 리스크 관리 병행
      `.trim(),
      metaTitle: "글로벌 기준금리 동향과 2026 하반기 금융 시장 투자 전망 | 금융 브리핑",
      metaDescription: "금리 인하 사이클 도래에 따른 대출 이자 경감 효과와 하반기 자산 관리 및 갈아타기 전략을 심층 점검합니다.",
      thumbnailUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
      sourceUrl: "https://example.com/financial-outlook-2026",
      createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    },
  ];

  for (const article of sampleArticles) {
    createArticle(article);
  }
}

/**
 * Neon PostgreSQL 및 SQLite 듀얼 호환 비동기 상세 조회
 */
export async function getArticleBySlugAsync(slug: string): Promise<Article | null> {
  if (isNeonConfigured()) {
    const sql = getNeonSql();
    if (sql) {
      try {
        const rawSlug = slug.trim();
        let decodedSlug = rawSlug;
        try {
          decodedSlug = decodeURIComponent(rawSlug);
        } catch {}

        const rows = await sql`
          SELECT 
            id, title, slug, content, summary, category, status,
            meta_title as "metaTitle", meta_description as "metaDescription",
            thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
            cta_type as "ctaType", image_theme as "imageTheme",
            highlight_badge as "highlightBadge", card_title,
            created_at as "createdAt", updated_at as "updatedAt"
          FROM articles 
          WHERE slug = ${decodedSlug} OR slug = ${rawSlug}
          LIMIT 1
        `;
        if (rows && rows.length > 0) {
          return rows[0] as unknown as Article;
        }
      } catch (err) {
        console.warn("[Neon DB] getArticleBySlugAsync 실패, SQLite 폴백:", err);
      }
    }
  }
  return getArticleBySlug(slug);
}

/**
 * Neon PostgreSQL 및 SQLite 듀얼 호환 비동기 목록 조회
 */
export async function getArticlesAsync(options: GetArticlesOptions = {}): Promise<PaginatedArticles> {
  if (isNeonConfigured()) {
    const sql = getNeonSql();
    if (sql) {
      try {
        const page = Math.max(1, options.page || 1);
        const limit = Math.max(1, options.limit || 10);
        const offset = (page - 1) * limit;
        const category = options.category;
        const searchPattern = options.search?.trim() ? `%${options.search.trim()}%` : null;

        let total = 0;
        let rows: unknown[] = [];

        if (category && category !== "all") {
          const aliases = getCategoryAliases(category);
          const isDigital = category === "digital-work" || category.includes("디지털");
          const isSubsidy = category === "subsidy" || category.includes("지원금") || category.includes("바우처");
          const subsidyTitlePatterns = [
            "%지원금%", "%바우처%", "%보조금%", "%장려금%", "%전기요금%", "%고효율 설비%",
            "%희망리턴패키지%", "%점포 철거%", "%점포철거%", "%두루누리%",
            "%청년월세%", "%청년 월세%", "%청년도약계좌%", "%내일배움카드%",
            "%부모급여%", "%아동수당%", "%긴급복지%", "%주거급여%", "%생계급여%",
            "%기초연금%", "%문화누리%", "%민생회복%", "%국비 지원%", "%국비지원%",
          ];
          const countRes = isDigital
            ? await sql`
                SELECT COUNT(*)::int as count 
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND (category = ANY(${aliases}) OR title ILIKE '%스마트상점%' OR title ILIKE '%키오스크%' OR title ILIKE '%AI%' OR title ILIKE '%ICT%' OR title ILIKE '%디지털%')
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
              `
            : isSubsidy
            ? await sql`
                SELECT COUNT(*)::int as count 
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND (category = ANY(${aliases}) OR title ILIKE ANY(${subsidyTitlePatterns}))
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
              `
            : await sql`
                SELECT COUNT(*)::int as count 
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND category = ANY(${aliases})
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
              `;
          total = countRes[0]?.count || 0;
          rows = isDigital
            ? await sql`
                SELECT 
                  id, title, slug, content, summary, category, status,
                  meta_title as "metaTitle", meta_description as "metaDescription",
                  thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
                  cta_type as "ctaType", image_theme as "imageTheme",
                  highlight_badge as "highlightBadge", card_title,
                  created_at as "createdAt", updated_at as "updatedAt"
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND (category = ANY(${aliases}) OR title ILIKE '%스마트상점%' OR title ILIKE '%키오스크%' OR title ILIKE '%AI%' OR title ILIKE '%ICT%' OR title ILIKE '%디지털%')
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
                ORDER BY created_at DESC, id DESC 
                LIMIT ${limit} OFFSET ${offset}
              `
            : isSubsidy
            ? await sql`
                SELECT 
                  id, title, slug, content, summary, category, status,
                  meta_title as "metaTitle", meta_description as "metaDescription",
                  thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
                  cta_type as "ctaType", image_theme as "imageTheme",
                  highlight_badge as "highlightBadge", card_title,
                  created_at as "createdAt", updated_at as "updatedAt"
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND (category = ANY(${aliases}) OR title ILIKE ANY(${subsidyTitlePatterns}))
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
                ORDER BY created_at DESC, id DESC 
                LIMIT ${limit} OFFSET ${offset}
              `
            : await sql`
                SELECT 
                  id, title, slug, content, summary, category, status,
                  meta_title as "metaTitle", meta_description as "metaDescription",
                  thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
                  cta_type as "ctaType", image_theme as "imageTheme",
                  highlight_badge as "highlightBadge", card_title,
                  created_at as "createdAt", updated_at as "updatedAt"
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND category = ANY(${aliases})
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
                ORDER BY created_at DESC, id DESC 
                LIMIT ${limit} OFFSET ${offset}
              `;
        } else {
          const allowed = options.blogOnly ? getAllLegacyCategoryAliases() : null;
          const countRes = allowed
            ? await sql`
                SELECT COUNT(*)::int as count 
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND category = ANY(${allowed})
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
              `
            : await sql`
                SELECT COUNT(*)::int as count 
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
              `;
          total = countRes[0]?.count || 0;
          rows = allowed
            ? await sql`
                SELECT 
                  id, title, slug, content, summary, category, status,
                  meta_title as "metaTitle", meta_description as "metaDescription",
                  thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
                  cta_type as "ctaType", image_theme as "imageTheme",
                  highlight_badge as "highlightBadge", card_title,
                  created_at as "createdAt", updated_at as "updatedAt"
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND category = ANY(${allowed})
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
                ORDER BY created_at DESC, id DESC 
                LIMIT ${limit} OFFSET ${offset}
              `
            : await sql`
                SELECT 
                  id, title, slug, content, summary, category, status,
                  meta_title as "metaTitle", meta_description as "metaDescription",
                  thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
                  cta_type as "ctaType", image_theme as "imageTheme",
                  highlight_badge as "highlightBadge", card_title,
                  created_at as "createdAt", updated_at as "updatedAt"
                FROM articles 
                WHERE status = 'PUBLISHED'
                  AND LENGTH(content) >= 1000
                  AND (${searchPattern}::text IS NULL OR title ILIKE ${searchPattern} OR COALESCE(summary, '') ILIKE ${searchPattern} OR content ILIKE ${searchPattern})
                ORDER BY created_at DESC, id DESC 
                LIMIT ${limit} OFFSET ${offset}
              `;
        }

        return {
          articles: rows as Article[],
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        };
      } catch (err) {
        console.warn("[Neon DB] getArticlesAsync 실패, SQLite 폴백:", err);
      }
    }
  }
  return getArticles(options);
}

/**
 * Neon PostgreSQL 및 SQLite 듀얼 호환 비동기 신규 기사 저장
 */
export async function createArticleAsync(input: CreateArticleInput): Promise<Article> {
  if (!isPublishingEnabled() || !isNeonConfigured()) {
    throw new Error("PUBLISHING_DISABLED: persistent PostgreSQL storage is required to create articles.");
  }

  const sql = getNeonSql();
  if (!sql) throw new Error("NEON_STORAGE_UNAVAILABLE");

  try {
    const rows = await sql`
      INSERT INTO articles (
        title, slug, content, summary, category,
        meta_title, meta_description, thumbnail_url, source_url,
        faq, cta_type, image_theme, highlight_badge, card_title,
        status, created_at
      ) VALUES (
        ${input.title}, ${input.slug}, ${input.content}, ${input.summary || null},
        ${input.category}, ${input.metaTitle || input.title},
        ${input.metaDescription || input.summary || null}, ${input.thumbnailUrl || `/api/thumb?slug=${encodeURIComponent(input.slug)}`},
        ${input.sourceUrl || null}, ${input.faq || null}, ${input.ctaType || "general"},
        ${input.imageTheme || null}, ${input.highlightBadge || null},
        ${input.card_title || null}, 'PUBLISHED', ${input.createdAt || new Date().toISOString()}
      )
      ON CONFLICT (slug) DO NOTHING
      RETURNING
        id, title, slug, content, summary, category,
        meta_title as "metaTitle", meta_description as "metaDescription",
        thumbnail_url as "thumbnailUrl", source_url as "sourceUrl", faq,
        cta_type as "ctaType", image_theme as "imageTheme",
        highlight_badge as "highlightBadge", card_title,
        status, created_at as "createdAt", updated_at as "updatedAt"
    `;
    if (rows.length > 0) return rows[0] as unknown as Article;

    const existing = await sql`
      SELECT id, title, slug, content, summary, category, status,
        created_at as "createdAt", updated_at as "updatedAt"
      FROM articles WHERE slug = ${input.slug} LIMIT 1
    `;
    const row = existing[0] as unknown as Article | undefined;
    if (
      row && row.title === input.title && row.content === input.content &&
      row.category === input.category && row.status === "PUBLISHED"
    ) {
      return row;
    }
    throw new Error("ARTICLE_SLUG_CONFLICT: the slug is already used by different content.");
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("ARTICLE_SLUG_CONFLICT")) throw error;
    console.error("[Neon DB] Article persistence failed; no SQLite fallback was attempted.");
    throw new Error("NEON_ARTICLE_WRITE_FAILED");
  }
}

/**
 * Neon PostgreSQL 및 SQLite 듀얼 호환 비동기 연관 기사 조회
 */
export async function getRelatedArticlesAsync(
  currentSlug: string,
  category: string,
  limit: number = 3
): Promise<Article[]> {
  if (isNeonConfigured()) {
    const sql = getNeonSql();
    if (sql) {
      try {
        let related = (await sql`
          SELECT 
            id, title, slug, content, summary, category,
            meta_title as "metaTitle", meta_description as "metaDescription",
            thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
            cta_type as "ctaType", image_theme as "imageTheme",
            highlight_badge as "highlightBadge", card_title,
            created_at as "createdAt", updated_at as "updatedAt"
          FROM articles 
          WHERE status = 'PUBLISHED' AND LENGTH(content) >= 1000 AND category = ${category} AND slug != ${currentSlug}
          ORDER BY created_at DESC, id DESC 
          LIMIT ${limit}
        `) as unknown as Article[];

        if (related.length < limit) {
          const needed = limit - related.length;
          const excludedSlugs = [currentSlug, ...related.map((a) => a.slug)];
          const fallbacks = (await sql`
            SELECT 
              id, title, slug, content, summary, category,
              meta_title as "metaTitle", meta_description as "metaDescription",
              thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
              cta_type as "ctaType", image_theme as "imageTheme",
              highlight_badge as "highlightBadge", card_title,
              created_at as "createdAt", updated_at as "updatedAt"
            FROM articles 
            WHERE status = 'PUBLISHED' AND LENGTH(content) >= 1000 AND NOT (slug = ANY(${excludedSlugs}))
            ORDER BY created_at DESC, id DESC 
            LIMIT ${needed}
          `) as unknown as Article[];
          related = [...related, ...fallbacks];
        }

        if (related.length > 0) {
          return related;
        }
      } catch (err) {
        console.warn("[Neon DB] getRelatedArticlesAsync 실패, SQLite 폴백:", err);
      }
    }
  }
  return getRelatedArticles(currentSlug, category, limit);
}

/**
 * Neon PostgreSQL 및 SQLite 듀얼 호환 비동기 ID 기반 단일 기사 조회
 */
export async function getArticleByIdAsync(id: number | string): Promise<Article | null> {
  const numId = Number(id);
  if (isNaN(numId)) return null;

  if (isNeonConfigured()) {
    const sql = getNeonSql();
    if (sql) {
      try {
        const rows = await sql`
          SELECT 
            id, title, slug, content, summary, category, status,
            meta_title as "metaTitle", meta_description as "metaDescription",
            thumbnail_url as "thumbnailUrl", source_url as "sourceUrl",
            cta_type as "ctaType", image_theme as "imageTheme",
            highlight_badge as "highlightBadge", card_title,
            created_at as "createdAt", updated_at as "updatedAt"
          FROM articles 
          WHERE id = ${numId}
          LIMIT 1
        `;
        if (rows && rows.length > 0) {
          return rows[0] as unknown as Article;
        }
      } catch (err) {
        console.warn("[Neon DB] getArticleByIdAsync 실패, SQLite 폴백:", err);
      }
    }
  }
  return getArticleById(id);
}

/**
 * Neon PostgreSQL 및 SQLite 듀얼 호환 비동기 전체 기사 슬러그 목록 조회
 */
export async function getAllArticleSlugsAsync(blogOnly = false): Promise<{ slug: string; updatedAt: string }[]> {
  if (isNeonConfigured()) {
    const sql = getNeonSql();
    if (sql) {
      try {
        const allowed = getAllLegacyCategoryAliases();
        const rows = blogOnly
          ? await sql`
              SELECT slug, updated_at as "updatedAt" 
              FROM articles 
              WHERE status = 'PUBLISHED'
                AND LENGTH(content) >= 1000
                AND category = ANY(${allowed})
                AND slug != 'subsidy-welfare' 
                AND slug NOT LIKE '%opinion%' 
                AND slug NOT LIKE '%column%'
                AND title NOT LIKE '%[칼럼]%'
                AND title NOT LIKE '%[사설]%'
                AND title NOT LIKE '%[오피니언]%'
                AND title NOT LIKE '%칼럼%'
              ORDER BY created_at DESC
            `
          : await sql`
              SELECT slug, updated_at as "updatedAt" 
              FROM articles 
              WHERE status = 'PUBLISHED'
                AND LENGTH(content) >= 1000
                AND slug != 'subsidy-welfare' 
                AND slug NOT LIKE '%opinion%' 
                AND slug NOT LIKE '%column%'
                AND title NOT LIKE '%[칼럼]%'
                AND title NOT LIKE '%[사설]%'
                AND title NOT LIKE '%[오피니언]%'
                AND title NOT LIKE '%칼럼%'
              ORDER BY created_at DESC
            `;
        if (rows && rows.length > 0) {
          return rows.map((r: Record<string, unknown>) => ({
            slug: String(r.slug),
            updatedAt: String(r.updatedAt || new Date().toISOString()),
          }));
        }
      } catch (err) {
        console.warn("[Neon DB] getAllArticleSlugsAsync 실패, SQLite 폴백:", err);
      }
    }
  }
  return getAllArticleSlugs();
}

export async function getArticlesByTagAsync(
  tagSlug: string,
  options: { page?: number; limit?: number } = {}
): Promise<{ tagLabel: string; listing: PaginatedArticles }> {
  const dictEntry = BLOG_TAG_DICTIONARY.find((t) => t.slug === tagSlug);
  const page = Math.max(1, options.page || 1);
  const limit = Math.max(1, options.limit || 12);

  const allRes = await getArticlesAsync({ page: 1, limit: 200, blogOnly: true });
  const matched = dictEntry
    ? allRes.articles.filter((a) => {
        const haystack = `${a.title} ${a.category} ${a.summary || ""}`;
        return dictEntry.patterns.some((rx) => rx.test(haystack));
      })
    : allRes.articles;

  const total = matched.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const offset = (page - 1) * limit;

  return {
    tagLabel: dictEntry ? dictEntry.tag : "소상공인 실무",
    listing: {
      articles: matched.slice(offset, offset + limit),
      total,
      page,
      limit,
      totalPages,
    },
  };
}

export async function getPopularArticlesAsync(limit = 5): Promise<Article[]> {
  const { articles } = await getArticlesAsync({ page: 1, limit: 60, blogOnly: true });
  // 각 카테고리별로 대표 에버그린 글을 우선 균형 있게 선택
  const picked: Article[] = [];
  const usedIds = new Set<number>();
  for (const cat of BLOG_CATEGORIES) {
    const found = articles.find((a) => {
      if (usedIds.has(a.id)) return false;
      return cat.aliases.includes(a.category) || cat.name === a.category;
    });
    if (found) {
      picked.push(found);
      usedIds.add(found.id);
    }
  }
  for (const article of articles) {
    if (picked.length >= limit) break;
    if (!usedIds.has(article.id)) {
      picked.push(article);
      usedIds.add(article.id);
    }
  }
  return picked.slice(0, limit);
}
