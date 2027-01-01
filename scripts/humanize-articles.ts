/**
 * BriefPost 기존 발행 글 휴머나이즈 감사/마이그레이션 스크립트
 *
 * 기본값: --dry-run (읽기 전용 감사, 원격 DB와 외부 AI API를 전혀 호출하지 않습니다)
 *
 * 사용법:
 *   npx tsx scripts/humanize-articles.ts                     # Neon(또는 SQLite) 전체 문체 점수 감사
 *   npx tsx scripts/humanize-articles.ts --export-sample 132 # 특정 글 원문을 scratch/로 덤프
 *   npx tsx scripts/humanize-articles.ts --apply-json <file> --dry-run
 *   npx tsx scripts/humanize-articles.ts --apply-json <file> --apply-neon  # (사용자 승인 후 실행)
 */

import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { getNeonSql, isNeonConfigured } from "../src/lib/neonDb";
import { analyzeHumanize, verifyFactsPreserved } from "../src/lib/humanizeGuard";
import { cleanseHeadline } from "../src/lib/articleValidator";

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

interface ArticleRow {
  id: number;
  slug: string;
  category: string;
  title: string;
  summary: string | null;
  content: string;
  meta_title?: string | null;
  meta_description?: string | null;
}

interface RewriteEntry {
  id: number;
  title?: string;
  summary?: string;
  content: string;
  metaDescription?: string;
}

async function fetchPublishedArticles(): Promise<{ source: "neon" | "sqlite"; rows: ArticleRow[] }> {
  if (isNeonConfigured()) {
    const sql = getNeonSql();
    if (sql) {
      const rows = (await sql`
        SELECT id, slug, category, title, summary, content, meta_title, meta_description
        FROM articles
        WHERE status = 'PUBLISHED'
        ORDER BY id ASC
      `) as unknown as ArticleRow[];
      return { source: "neon", rows };
    }
  }
  const dbPath = path.join(process.cwd(), "data", "news-p0.db");
  const db = new Database(dbPath, { readonly: true });
  const rows = db
    .prepare("SELECT id, slug, category, title, summary, content, metaTitle as meta_title, metaDescription as meta_description FROM articles WHERE status = 'PUBLISHED' ORDER BY id ASC")
    .all() as ArticleRow[];
  return { source: "sqlite", rows };
}

async function main() {
  loadEnvLocal();
  const args = process.argv.slice(2);
  const applyJsonIdx = args.indexOf("--apply-json");
  const applyNeon = args.includes("--apply-neon");

  const { source, rows } = await fetchPublishedArticles();
  console.log(`[HUMANIZE] Source=${source} | Published=${rows.length}`);

  if (applyJsonIdx !== -1) {
    const jsonPath = args[applyJsonIdx + 1];
    if (!jsonPath || !fs.existsSync(jsonPath)) {
      throw new Error(`--apply-json file not found: ${jsonPath}`);
    }
    const entries = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as RewriteEntry[];
    const byId = new Map(rows.map((r) => [Number(r.id), r]));

    const approved: Array<{ before: ArticleRow; after: RewriteEntry; beforeScore: number; afterScore: number }> = [];
    for (const entry of entries) {
      const before = byId.get(Number(entry.id));
      if (!before) {
        console.warn(`[SKIP] id=${entry.id} not found`);
        continue;
      }
      const nextTitle = entry.title ? cleanseHeadline(entry.title) : before.title;
      const beforeText = `${before.title}\n\n${before.summary || ""}\n\n${before.content}`;
      const afterText = `${nextTitle}\n\n${entry.summary ?? before.summary ?? ""}\n\n${entry.content}`;
      const beforeReport = analyzeHumanize(beforeText);
      const afterReport = analyzeHumanize(afterText);
      const facts = verifyFactsPreserved(before.content, entry.content);

      if (!facts.kept) {
        console.error(
          `[FACT BLOCK] id=${entry.id} missing=${facts.missingNumbers.join(",")} added=${facts.addedNumbers.join(",")} quotes=${facts.missingQuotes.join(",")}`
        );
        continue;
      }
      if (afterReport.score >= beforeReport.score) {
        console.warn(`[NO DROP] id=${entry.id} ${beforeReport.score} -> ${afterReport.score}`);
        continue;
      }
      console.log(
        `[OK] id=${entry.id} score ${beforeReport.score} -> ${afterReport.score} (${afterReport.grade}) | facts kept | ${nextTitle}`
      );
      approved.push({
        before,
        after: { ...entry, title: nextTitle },
        beforeScore: beforeReport.score,
        afterScore: afterReport.score,
      });
    }

    console.log(`[SUMMARY] Verified=${approved.length}/${entries.length} | applyNeon=${applyNeon}`);
    if (!applyNeon) {
      console.log("[DRY-RUN] 원격 DB는 수정하지 않았습니다. 실제 반영하려면 승인 후 --apply-neon 옵션을 추가하세요.");
      return;
    }

    const sql = getNeonSql();
    if (!sql) throw new Error("NEON_NOT_CONFIGURED");
    const backupDir = path.join(process.cwd(), "data", "backups");
    fs.mkdirSync(backupDir, { recursive: true });
    const backupFile = path.join(
      backupDir,
      `neon-pre-humanize-${new Date().toISOString().replace(/[:.]/g, "-")}.json`
    );
    fs.writeFileSync(backupFile, JSON.stringify(rows, null, 2), "utf8");
    console.log(`[BACKUP] Saved ${backupFile}`);

    for (const item of approved) {
      await sql`
        UPDATE articles
        SET title = ${item.after.title ?? item.before.title},
            summary = ${item.after.summary ?? item.before.summary},
            content = ${item.after.content},
            meta_description = ${item.after.metaDescription ?? item.before.meta_description},
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ${item.before.id}
      `;
    }
    console.log(`[DONE] Updated ${approved.length} articles in Neon PostgreSQL.`);
    return;
  }

  // 기본 읽기 전용 감사
  const reportRows = rows.map((r) => {
    const rep = analyzeHumanize(`${r.title}\n\n${r.summary || ""}\n\n${r.content}`);
    return {
      id: r.id,
      title: r.title,
      score: rep.score,
      grade: rep.grade,
      banned: rep.bannedHits.length,
      mixed: rep.rhythm.some((x) => x.id === "mixed-register"),
      bold: rep.stats.boldCount,
    };
  });
  reportRows.sort((a, b) => b.score - a.score);
  const avg = (reportRows.reduce((s, x) => s + x.score, 0) / Math.max(1, reportRows.length)).toFixed(2);
  console.log(
    `[AUDIT] avg=${avg} | ai=${reportRows.filter((x) => x.grade === "ai").length} | some=${reportRows.filter((x) => x.grade === "some-tells").length} | human=${reportRows.filter((x) => x.grade === "human").length}`
  );
  for (const r of reportRows.slice(0, 15)) {
    console.log(
      `${String(r.id).padStart(3)} | ${String(r.score).padStart(5)} | ${r.grade.padEnd(10)} | ban=${r.banned} | bold=${String(r.bold).padStart(2)} | mixed=${r.mixed ? "Y" : "N"} | ${r.title}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
