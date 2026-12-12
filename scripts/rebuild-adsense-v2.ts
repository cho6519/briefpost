import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { getNeonPool, isNeonConfigured } from "../src/lib/neonDb";
import { NEW_CORE_ARTICLES } from "./data/rebuildCoreArticles";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
    if (!process.env[k]) process.env[k] = v;
  }
}

const KEEP_IDS = new Set<number>([
  39, 105, 119, 123, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 222, 271,
]);

const CATEGORY_REMAP: Record<number, { category: string; sourceUrl?: string; title?: string; thumbnailUrl?: string }> = {
  // Tax (4)
  131: {
    category: "세무·절세 실무",
    sourceUrl: "https://www.8899.or.kr",
    title: "2026 소상공인 노란우산공제 소득공제 한도 개편과 절세 활용 기준",
    thumbnailUrl: "/images/editorial/pillar-tax.jpg",
  },
  137: {
    category: "세무·절세 실무",
    sourceUrl: "https://www.hometax.go.kr",
    title: "간이과세자 기준 상향 1억 400만 원 적용과 부가가치세 절세 전략",
    thumbnailUrl: "/images/covers/tax-calc.svg",
  },
  138: {
    category: "세무·절세 실무",
    sourceUrl: "https://www.hometax.go.kr",
    title: "개인사업자 종합소득세 필요경비 인정 항목과 장부 증빙 관리 기준",
    thumbnailUrl: "/images/posts/tax-income.jpg",
  },
  139: {
    category: "세무·절세 실무",
    sourceUrl: "https://www.hometax.go.kr",
    title: "사업용 신용카드 홈택스 등록 절차와 부가세 매입세액 공제 기준",
    thumbnailUrl: "/images/covers/tax-guide.svg",
  },

  // Finance (7)
  39: {
    category: "사업자 금융·정책자금",
    sourceUrl: "https://www.korea.kr/news/policyNewsView.do?newsId=148925",
    title: "중소·소상공인 고효율 설비 교체 국비 지원 자격과 신청 절차",
    thumbnailUrl: "/images/posts/energy-utility.jpg",
  },
  119: {
    category: "사업자 금융·정책자금",
    sourceUrl: "https://ols.semas.or.kr",
    title: "신용취약 소상공인 정책자금 선착순 폐지 및 정책우선도평가 개편 기준",
    thumbnailUrl: "/images/editorial/pillar-finance.jpg",
  },
  128: {
    category: "사업자 금융·정책자금",
    sourceUrl: "https://ols.semas.or.kr",
    title: "소상공인 저금리 대환대출 자격 요건과 온라인 신청 절차",
    thumbnailUrl: "/images/posts/loan-refinance.jpg",
  },
  129: {
    category: "사업자 금융·정책자금",
    sourceUrl: "https://ols.semas.or.kr",
    title: "소상공인 정책자금 직접대출 자격 조건과 서류 접수 절차",
    thumbnailUrl: "/images/covers/finance-fund.svg",
  },
  130: {
    category: "사업자 금융·정책자금",
    sourceUrl: "https://www.sbiz24.kr",
    title: "소상공인 전기요금 특별지원 신청 대상과 환급·지원 한도 기준",
    thumbnailUrl: "/images/posts/finance-voucher.jpg",
  },
  222: {
    category: "사업자 금융·정책자금",
    sourceUrl: "https://ols.semas.or.kr",
    title: "소상공인 정책자금 및 대환대출 공급 규모와 주요 변경 조건",
    thumbnailUrl: "/images/covers/finance-loan.svg",
  },
  271: {
    category: "사업자 금융·정책자금",
    sourceUrl: "https://www.sbiz24.kr",
    title: "K-소상공인 글로컬 도약 및 해외 판로 바우처 지원 요건",
    thumbnailUrl: "/images/posts/digital-local.jpg",
  },

  // Operations (8)
  123: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://www.moel.go.kr",
    title: "산업안전보건법 개정에 따른 소규모 사업장 노사 안전관리 의무",
    thumbnailUrl: "/images/covers/operations-store.svg",
  },
  132: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://www.insurancesupport.or.kr",
    title: "두루누리 사회보험료 80% 지원 자격과 국민연금·고용보험 신청 기준",
    thumbnailUrl: "/images/covers/operations-labor.svg",
  },
  133: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://hope.sbiz.or.kr",
    title: "소상공인 희망리턴패키지 원스톱 폐업지원과 점포 철거비 신청 절차",
    thumbnailUrl: "/images/posts/operations-restart.jpg",
  },
  134: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://www.work24.go.kr",
    title: "청년일자리도약장려금 소상공인·중소기업 지원 요건과 신청 방법",
    thumbnailUrl: "/images/posts/operations-labor.jpg",
  },
  135: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://www.newstartfund.or.kr",
    title: "소상공인 새출발기금 채무조정 자격 조건과 원금 감면 절차",
    thumbnailUrl: "/images/editorial/pillar-operations.svg",
  },
  140: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://www.moel.go.kr",
    title: "2026년 주휴수당 계산 기준과 5인 미만 사업장 근로기준법 적용 범위",
    thumbnailUrl: "/images/covers/operations-labor.svg",
  },
  141: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://www.hometax.go.kr",
    title: "개인사업자 폐업 시 부가가치세·종합소득세 확정신고 기한과 절차",
    thumbnailUrl: "/images/covers/tax-guide.svg",
  },
  142: {
    category: "노무·1인사업자 운영",
    sourceUrl: "https://www.sbiz.or.kr/nhrp",
    title: "소상공인 점포 철거 지원금 신청 시 필수 증빙 서류와 주의사항",
    thumbnailUrl: "/images/posts/operations-restart.jpg",
  },

  // Digital-Work (2 kept + 8 new = 10)
  105: {
    category: "AI·디지털 경영 자동화",
    sourceUrl: "https://www.sbiz24.kr",
    title: "소상공인 맞춤형 AI 도우미 서비스 지원 대상과 실무 활용 방법",
    thumbnailUrl: "/images/covers/digital-ai.svg",
  },
  136: {
    category: "AI·디지털 경영 자동화",
    sourceUrl: "https://www.sbiz.or.kr/smst/index.do",
    title: "소상공인 스마트상점 기술보급사업 신청 자격과 키오스크 국비 지원 기준",
    thumbnailUrl: "/images/covers/digital-store.svg",
  },
};

function sanitizeBodyAndSummary(raw: string): string {
  let text = raw || "";
  // 1. [30초 컷] 섹션 블록 제거
  text = text.replace(/###\s*[^\n]*30초\s*컷[^\n]*\n(?:[\s\S]*?)(?=\n##\s|$)/g, "\n");
  // 2. 빈 링크 복구
  text = text.replace(/\[소상공인\s*지식배움터[^\]]*\]\(https?:\/\/\)/g, "[소상공인 지식배움터](https://edu.sbiz.or.kr)");
  text = text.replace(/\[([^\]]*소상공인24[^\]]*)\]\(https?:\/\/\)/g, "[$1](https://www.sbiz24.kr)");
  text = text.replace(/\[([^\]]*홈택스[^\]]*)\]\(https?:\/\/\)/g, "[$1](https://www.hometax.go.kr)");
  text = text.replace(/\[([^\]]*소진공|소상공인정책자금[^\]]*)\]\(https?:\/\/\)/g, "[$1](https://ols.semas.or.kr)");
  text = text.replace(/\[([^\]]*기업마당[^\]]*)\]\(https?:\/\/\)/g, "[$1](https://www.bizinfo.go.kr)");
  text = text.replace(/\[([^\]]*고용24[^\]]*)\]\(https?:\/\/\)/g, "[$1](https://www.work24.go.kr)");
  text = text.replace(/\[([^\]]+)\]\(https?:\/\/\)/g, "$1");
  text = text.replace(/소상공인\s*지식배움터\(\)/g, "소상공인 지식배움터(edu.sbiz.or.kr)");
  text = text.replace(/\(\s*\)/g, "");
  // 3. 장식 이모지·중복 화살표 제거
  text = text.replace(/[🔍⚡🔥💡👉📌✅❌🚨🏛️⚠️]/g, "");
  text = text.replace(/\s*\(바로가기\)\s*↗/g, "");
  text = text.replace(/\s*바로가기\s*↗/g, "");
  text = text.replace(/↗\s*↗/g, "↗");
  // 4. 과도한 개행 정리
  text = text.replace(/\n{3,}/g, "\n\n").trim();
  return text;
}

async function main() {
  loadEnvLocal();
  const isExecute = process.argv.includes("--execute");
  console.log(`[Rebuild V2] Mode: ${isExecute ? "EXECUTE (WRITE)" : "DRY-RUN (READ-ONLY)"}`);

  const sqlitePath = path.join(process.cwd(), "data", "news-p0.db");
  if (!fs.existsSync(sqlitePath)) {
    throw new Error(`Missing SQLite file: ${sqlitePath}`);
  }

  // Backup directory
  const backupDir = path.join(process.cwd(), "data", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");

  if (isExecute) {
    const sqliteBackupPath = path.join(backupDir, `news-p0-pre-v2-${stamp}.db`);
    fs.copyFileSync(sqlitePath, sqliteBackupPath);
    console.log(`[Backup] SQLite backed up to ${sqliteBackupPath}`);
  }

  const sqliteDb = new Database(sqlitePath, { readonly: !isExecute });
  const existingPublished = sqliteDb
    .prepare("SELECT id, title, slug, category, content, summary, sourceUrl, thumbnailUrl FROM articles WHERE status='PUBLISHED'")
    .all() as Array<{
    id: number;
    title: string;
    slug: string;
    category: string;
    content: string;
    summary: string | null;
    sourceUrl: string | null;
    thumbnailUrl: string | null;
  }>;

  const newSlugSet = new Set(NEW_CORE_ARTICLES.map((a) => a.slug));
  const toDraftIds = existingPublished
    .filter((r) => !KEEP_IDS.has(r.id) && !newSlugSet.has(r.slug))
    .map((r) => r.id);
  const toKeepRows = existingPublished.filter((r) => KEEP_IDS.has(r.id));

  console.log(`[SQLite Audit] Existing PUBLISHED=${existingPublished.length}, Keep=${toKeepRows.length}, PruneToDraft=${toDraftIds.length}, NewToUpsert=${NEW_CORE_ARTICLES.length}`);

  if (isExecute) {
    const draftStmt = sqliteDb.prepare("UPDATE articles SET status = 'DRAFT', updatedAt = CURRENT_TIMESTAMP WHERE id = ?");
    const updateKeepStmt = sqliteDb.prepare(`
      UPDATE articles
      SET title = ?, category = ?, content = ?, summary = ?, sourceUrl = ?, thumbnailUrl = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    const upsertNewStmt = sqliteDb.prepare(`
      INSERT INTO articles (
        title, slug, content, summary, category, metaTitle, metaDescription,
        thumbnailUrl, sourceUrl, faq, ctaType, status, createdAt, updatedAt
      ) VALUES (
        @title, @slug, @content, @summary, @category, @metaTitle, @metaDescription,
        @thumbnailUrl, @sourceUrl, @faq, @ctaType, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      ON CONFLICT(slug) DO UPDATE SET
        title = excluded.title,
        content = excluded.content,
        summary = excluded.summary,
        category = excluded.category,
        metaTitle = excluded.metaTitle,
        metaDescription = excluded.metaDescription,
        thumbnailUrl = excluded.thumbnailUrl,
        sourceUrl = excluded.sourceUrl,
        faq = excluded.faq,
        ctaType = excluded.ctaType,
        status = 'PUBLISHED',
        updatedAt = CURRENT_TIMESTAMP
    `);

    const tx = sqliteDb.transaction(() => {
      for (const id of toDraftIds) {
        draftStmt.run(id);
      }
      for (const row of toKeepRows) {
        const map = CATEGORY_REMAP[row.id];
        const cleanTitle = map?.title || row.title;
        const cleanCat = map?.category || row.category;
        const cleanSource = map?.sourceUrl || row.sourceUrl;
        const cleanThumb = map?.thumbnailUrl || row.thumbnailUrl;
        const cleanContent = sanitizeBodyAndSummary(row.content);
        const cleanSummary = row.summary ? sanitizeBodyAndSummary(row.summary) : null;
        updateKeepStmt.run(cleanTitle, cleanCat, cleanContent, cleanSummary, cleanSource, cleanThumb, row.id);
      }
      for (const art of NEW_CORE_ARTICLES) {
        upsertNewStmt.run({
          title: art.title,
          slug: art.slug,
          content: art.content,
          summary: art.summary,
          category: art.category,
          metaTitle: art.metaTitle,
          metaDescription: art.metaDescription,
          thumbnailUrl: art.thumbnailUrl,
          sourceUrl: art.sourceUrl,
          faq: JSON.stringify(art.faq),
          ctaType: art.ctaType,
        });
      }
    });
    tx();
    console.log("[SQLite] Transaction committed.");
  }

  // Verify SQLite post-state
  if (isExecute) {
    const postCats = sqliteDb
      .prepare("SELECT category, COUNT(*) as count, ROUND(AVG(LENGTH(content))) as avgLen FROM articles WHERE status='PUBLISHED' GROUP BY category")
      .all();
    console.log("[SQLite Post-Migration Categories]", JSON.stringify(postCats));
    const defects = sqliteDb
      .prepare("SELECT id, title FROM articles WHERE status='PUBLISHED' AND (content LIKE '%30초 컷%' OR content LIKE '%](https://)%' OR content LIKE '%()%' OR sourceUrl LIKE '%news.google.com%')")
      .all();
    console.log("[SQLite Post-Migration Defects]", defects.length, defects);
  }
  sqliteDb.close();

  // Sync Neon PostgreSQL if configured
  if (isNeonConfigured()) {
    const pool = getNeonPool();
    if (!pool) throw new Error("Neon pool initialization failed.");

    if (isExecute) {
      const allNeon = await pool.query("SELECT * FROM articles ORDER BY id");
      const neonBackupPath = path.join(backupDir, `neon-articles-pre-v2-${stamp}.json`);
      fs.writeFileSync(neonBackupPath, JSON.stringify({ count: allNeon.rows.length, articles: allNeon.rows }, null, 2));
      console.log(`[Backup] Neon backed up (${allNeon.rows.length} rows) to ${neonBackupPath}`);

      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        if (toDraftIds.length > 0) {
          const newSlugs = NEW_CORE_ARTICLES.map((a) => a.slug);
          await client.query(
            "UPDATE articles SET status = 'DRAFT', updated_at = CURRENT_TIMESTAMP WHERE status = 'PUBLISHED' AND NOT (id = ANY($1::int[])) AND NOT (slug = ANY($2::text[]))",
            [Array.from(KEEP_IDS), newSlugs]
          );
        }
        for (const row of toKeepRows) {
          const map = CATEGORY_REMAP[row.id];
          const cleanTitle = map?.title || row.title;
          const cleanCat = map?.category || row.category;
          const cleanSource = map?.sourceUrl || row.sourceUrl;
          const cleanThumb = map?.thumbnailUrl || row.thumbnailUrl;
          const cleanContent = sanitizeBodyAndSummary(row.content);
          const cleanSummary = row.summary ? sanitizeBodyAndSummary(row.summary) : null;
          await client.query(
            `UPDATE articles
             SET title = $1, category = $2, content = $3, summary = $4, source_url = $5, thumbnail_url = $6, status = 'PUBLISHED', updated_at = CURRENT_TIMESTAMP
             WHERE id = $7`,
            [cleanTitle, cleanCat, cleanContent, cleanSummary, cleanSource, cleanThumb, row.id]
          );
        }
        for (const art of NEW_CORE_ARTICLES) {
          await client.query(
            `INSERT INTO articles (
              title, slug, content, summary, category, meta_title, meta_description,
              thumbnail_url, source_url, faq, cta_type, status, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'PUBLISHED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (slug) DO UPDATE SET
              title = EXCLUDED.title,
              content = EXCLUDED.content,
              summary = EXCLUDED.summary,
              category = EXCLUDED.category,
              meta_title = EXCLUDED.meta_title,
              meta_description = EXCLUDED.meta_description,
              thumbnail_url = EXCLUDED.thumbnail_url,
              source_url = EXCLUDED.source_url,
              faq = EXCLUDED.faq,
              cta_type = EXCLUDED.cta_type,
              status = 'PUBLISHED',
              updated_at = CURRENT_TIMESTAMP`,
            [
              art.title,
              art.slug,
              art.content,
              art.summary,
              art.category,
              art.metaTitle,
              art.metaDescription,
              art.thumbnailUrl,
              art.sourceUrl,
              JSON.stringify(art.faq),
              art.ctaType,
            ]
          );
        }
        await client.query("COMMIT");
        console.log("[Neon] Transaction committed.");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }

      const neonPost = await pool.query(
        "SELECT category, COUNT(*)::int as count FROM articles WHERE status='PUBLISHED' GROUP BY category ORDER BY category"
      );
      console.log("[Neon Post-Migration Categories]", JSON.stringify(neonPost.rows));
    } else {
      const neonPre = await pool.query(
        "SELECT status, COUNT(*)::int as count FROM articles GROUP BY status"
      );
      console.log("[Neon Dry-Run Status]", JSON.stringify(neonPre.rows));
    }
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Rebuild migration failed:", err);
  process.exit(1);
});
