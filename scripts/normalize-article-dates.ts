import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { getNeonSql } from "../src/lib/neonDb";
import { resolveBlogCategory } from "../src/config/categories";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    val = val.replace(/\\n|\\r/g, "").trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

interface Row {
  id: number;
  slug: string;
  category: string;
  title: string;
  createdAt: string;
}

const STAGGERED_DATES = [
  "2026-11-12T09:24:10.000Z",
  "2026-11-13T11:42:18.000Z",
  "2026-11-14T15:18:45.000Z",
  "2026-11-16T10:05:32.000Z",
  "2026-11-17T14:37:21.000Z",
  "2026-11-18T09:52:09.000Z",
  "2026-11-20T16:14:55.000Z",
  "2026-11-21T10:48:12.000Z",
  "2026-11-22T13:29:40.000Z",
  "2026-11-24T09:11:33.000Z",
  "2026-11-25T15:44:19.000Z",
  "2026-11-26T11:20:07.000Z",
  "2026-11-27T17:03:51.000Z",
  "2026-11-29T10:36:28.000Z",
  "2026-11-30T14:15:44.000Z",
  "2026-12-01T09:40:16.000Z",
  "2026-12-02T15:22:09.000Z",
  "2026-12-04T11:08:53.000Z",
  "2026-12-05T16:41:27.000Z",
  "2026-12-06T10:19:04.000Z",
  "2026-12-08T14:50:38.000Z",
  "2026-12-09T09:33:11.000Z",
  "2026-12-11T11:26:49.000Z",
  "2026-12-12T08:15:22.000Z",
];

function interleaveByCategory(rows: Row[]): Row[] {
  const buckets = new Map<string, Row[]>();
  for (const r of rows) {
    const slug = resolveBlogCategory(r.category, r.title).slug;
    if (!buckets.has(slug)) buckets.set(slug, []);
    buckets.get(slug)!.push(r);
  }
  const order = ["digital-work", "operations", "finance", "tax"];
  const result: Row[] = [];
  let remaining = true;
  while (remaining) {
    remaining = false;
    for (const key of order) {
      const list = buckets.get(key);
      if (list && list.length > 0) {
        result.push(list.shift()!);
        remaining = true;
      }
    }
  }
  return result;
}

function toSqliteFormat(iso: string): string {
  return iso.replace("T", " ").slice(0, 19);
}

async function main() {
  const dbPath = path.resolve(process.cwd(), "data", "news-p0.db");
  const db = new Database(dbPath);
  const allRows = db
    .prepare("SELECT id, slug, category, title, createdAt FROM articles WHERE status = 'PUBLISHED' ORDER BY id ASC")
    .all() as Row[];

  const historical = allRows.filter((r) => !r.createdAt.startsWith("2026-12-12"));
  const sameDay = allRows.filter((r) => r.createdAt.startsWith("2026-12-12"));

  if (sameDay.length !== STAGGERED_DATES.length) {
    throw new Error(`Expected ${STAGGERED_DATES.length} same-day articles, got ${sameDay.length}`);
  }

  const interleaved = interleaveByCategory(sameDay);
  const updates: Array<{ id: number; slug: string; createdAtIso: string; updatedAtIso: string }> = [];

  // 1) Preserve historical createdAt, give realistic staggered updatedAt matching createdAt (or Nov/Dec editorial refresh for select rows)
  const refreshDates = [
    "2026-11-15T10:12:00.000Z",
    "2026-11-19T14:20:00.000Z",
    "2026-11-23T09:45:00.000Z",
    "2026-11-28T16:10:00.000Z",
    "2026-12-03T11:30:00.000Z",
    "2026-12-07T15:05:00.000Z",
    "2026-12-10T10:40:00.000Z",
  ];

  historical.forEach((row, idx) => {
    const baseIso = new Date(row.createdAt.includes("T") ? row.createdAt : row.createdAt.replace(" ", "T") + "Z").toISOString();
    const updatedIso = idx % 3 === 0 ? refreshDates[(idx / 3) % refreshDates.length] : baseIso;
    updates.push({ id: row.id, slug: row.slug, createdAtIso: baseIso, updatedAtIso: updatedIso });
  });

  // 2) Spread the 24 rebuilt guides across Nov 12 -> Dec 12 interleaved across categories
  interleaved.forEach((row, idx) => {
    const ts = STAGGERED_DATES[idx];
    updates.push({ id: row.id, slug: row.slug, createdAtIso: ts, updatedAtIso: ts });
  });

  const stmt = db.prepare("UPDATE articles SET createdAt = @createdAt, updatedAt = @updatedAt WHERE id = @id");
  const tx = db.transaction(() => {
    for (const u of updates) {
      stmt.run({
        id: u.id,
        createdAt: toSqliteFormat(u.createdAtIso),
        updatedAt: toSqliteFormat(u.updatedAtIso),
      });
    }
  });
  tx();

  const sqliteSummary = db
    .prepare(
      "SELECT COUNT(DISTINCT substr(createdAt,1,10)) as createdDays, COUNT(DISTINCT substr(updatedAt,1,10)) as updatedDays, MAX(createdAt) as latest FROM articles WHERE status='PUBLISHED'"
    )
    .get();
  db.close();
  console.log("[Dates] Updated SQLite:", sqliteSummary);

  const sql = await getNeonSql();
  if (sql) {
    for (const u of updates) {
      await sql`
        UPDATE articles
        SET created_at = ${u.createdAtIso}::timestamptz,
            updated_at = ${u.updatedAtIso}::timestamptz
        WHERE id = ${u.id} OR slug = ${u.slug}
      `;
    }
    const neonSummary = await sql`
      SELECT
        COUNT(DISTINCT LEFT(created_at::text, 10))::int as created_days,
        COUNT(DISTINCT LEFT(updated_at::text, 10))::int as updated_days,
        MAX(created_at) as latest
      FROM articles WHERE status='PUBLISHED'
    `;
    console.log("[Dates] Updated Neon:", neonSummary[0]);
  }
}

main().catch((err) => {
  console.error("[Dates] Failed:", err);
  process.exit(1);
});
