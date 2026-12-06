import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import type { PoolClient } from "@neondatabase/serverless";
import { getNeonPool, isNeonConfigured } from "../src/lib/neonDb";

type Row = Record<string, unknown>;

const sourceArg = process.argv.find((arg) => arg.startsWith("--source="));
const sourcePath = path.resolve(
  process.cwd(),
  sourceArg?.slice("--source=".length) || "data/news-p0.db"
);
const apply = process.argv.includes("--apply");

// Local convenience only. Never print environment values.
function loadLocalEnvironment(): void {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || match[1] in process.env) continue;
    const value = match[2].replace(/^(['"])(.*)\1$/, "$2");
    process.env[match[1]] = value;
  }
}

const schema = `
CREATE TABLE IF NOT EXISTS articles (
  id SERIAL PRIMARY KEY, title TEXT NOT NULL, slug TEXT UNIQUE NOT NULL,
  content TEXT NOT NULL, summary TEXT, category TEXT NOT NULL,
  meta_title TEXT, meta_description TEXT, thumbnail_url TEXT, source_url TEXT,
  faq TEXT, cta_type TEXT DEFAULT 'general', image_theme TEXT,
  highlight_badge TEXT, card_title TEXT, status TEXT NOT NULL DEFAULT 'PUBLISHED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_created_at ON articles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);

CREATE TABLE IF NOT EXISTS publish_queue (
  id TEXT PRIMARY KEY, status TEXT NOT NULL, payload JSONB NOT NULL,
  search_intent TEXT, attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT,
  processing_started_at TIMESTAMPTZ, queued_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  scheduled_at TIMESTAMPTZ, published_at TIMESTAMPTZ, rejected_at TIMESTAMPTZ,
  rejection_reason TEXT
);
CREATE INDEX IF NOT EXISTS idx_publish_queue_status ON publish_queue(status);
CREATE INDEX IF NOT EXISTS idx_publish_queue_schedule ON publish_queue(status, scheduled_at);

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id TEXT PRIMARY KEY, status TEXT NOT NULL, duration_ms INTEGER,
  summary TEXT, error TEXT, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pipeline_logs (
  id TEXT PRIMARY KEY, run_id TEXT NOT NULL, step INTEGER NOT NULL,
  step_name TEXT NOT NULL, level TEXT NOT NULL, message TEXT NOT NULL,
  details JSONB, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_pipeline_logs_run_created ON pipeline_logs(run_id, created_at DESC);

CREATE TABLE IF NOT EXISTS pipeline_keywords (
  id TEXT PRIMARY KEY, keyword TEXT NOT NULL, category TEXT, source TEXT,
  context TEXT, search_intent TEXT, trend_score INTEGER, search_volume INTEGER,
  is_search_volume_estimate BOOLEAN DEFAULT TRUE, cpc NUMERIC,
  is_cpc_estimate BOOLEAN DEFAULT TRUE, grade TEXT, score NUMERIC,
  status TEXT NOT NULL, criteria_json JSONB,
  discovered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, evaluated_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS pipeline_rejected (
  id TEXT PRIMARY KEY, run_id TEXT, keyword TEXT NOT NULL, category TEXT,
  reason TEXT, feedback_json JSONB, score NUMERIC,
  rejected_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pipeline_api_errors (
  id TEXT PRIMARY KEY, run_id TEXT, endpoint TEXT, error_message TEXT,
  request_data JSONB, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pipeline_content_tasks (
  id TEXT PRIMARY KEY, keyword TEXT NOT NULL, status TEXT NOT NULL,
  feedback_json JSONB, revision_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS pipeline_settings (
  key TEXT PRIMARY KEY, value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP, updated_by TEXT
);
`;

const tableSpecs: Array<{ source: string; target: string; columns: Array<[string, string, ("json" | "bool")?]> }> = [
  { source: "pipeline_runs", target: "pipeline_runs", columns: [["id", "id"], ["status", "status"], ["durationMs", "duration_ms"], ["summary", "summary"], ["error", "error"], ["createdAt", "created_at"]] },
  { source: "pipeline_logs", target: "pipeline_logs", columns: [["id", "id"], ["runId", "run_id"], ["step", "step"], ["stepName", "step_name"], ["level", "level"], ["message", "message"], ["details", "details", "json"], ["timestamp", "created_at"]] },
  { source: "pipeline_keywords", target: "pipeline_keywords", columns: [["id", "id"], ["keyword", "keyword"], ["category", "category"], ["source", "source"], ["context", "context"], ["searchIntent", "search_intent"], ["trendScore", "trend_score"], ["searchVolume", "search_volume"], ["isSearchVolumeEstimate", "is_search_volume_estimate", "bool"], ["cpc", "cpc"], ["isCpcEstimate", "is_cpc_estimate", "bool"], ["grade", "grade"], ["score", "score"], ["status", "status"], ["criteriaJson", "criteria_json", "json"], ["discoveredAt", "discovered_at"], ["evaluatedAt", "evaluated_at"]] },
  { source: "pipeline_rejected", target: "pipeline_rejected", columns: [["id", "id"], ["runId", "run_id"], ["keyword", "keyword"], ["category", "category"], ["reason", "reason"], ["feedbackJson", "feedback_json", "json"], ["score", "score"], ["rejectedAt", "rejected_at"]] },
  { source: "pipeline_api_errors", target: "pipeline_api_errors", columns: [["id", "id"], ["runId", "run_id"], ["endpoint", "endpoint"], ["errorMessage", "error_message"], ["requestData", "request_data", "json"], ["timestamp", "created_at"]] },
  { source: "pipeline_content_tasks", target: "pipeline_content_tasks", columns: [["id", "id"], ["keyword", "keyword"], ["status", "status"], ["feedbackJson", "feedback_json", "json"], ["revisionCount", "revision_count"], ["createdAt", "created_at"], ["updatedAt", "updated_at"]] },
  { source: "pipeline_settings", target: "pipeline_settings", columns: [["key", "key"], ["value", "value", "json"], ["updatedAt", "updated_at"], ["updatedBy", "updated_by"]] },
];

function asJsonValue(value: unknown): unknown {
  if (typeof value !== "string") return value ?? null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function normalizeTimestamp(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.getTime();
  const raw = String(value);
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)
    ? raw
    : `${raw.replace(" ", "T")}Z`;
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? null : parsed;
}

function readRows(db: Database.Database, table: string): Row[] {
  const exists = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table);
  return exists ? (db.prepare(`SELECT * FROM "${table}"`).all() as Row[]) : [];
}

function readSource(): { articles: Row[]; tables: Map<string, Row[]>; queue: Row[] } {
  if (!fs.existsSync(sourcePath)) throw new Error("P0 source file is missing.");
  const db = new Database(sourcePath, { readonly: true, fileMustExist: true });
  try {
    const articles = readRows(db, "articles");
    const tables = new Map(tableSpecs.map((spec) => [spec.source, readRows(db, spec.source)]));
    const queuePath = path.join(path.dirname(sourcePath), "publish-queue.json");
    const queue = fs.existsSync(queuePath)
      ? (JSON.parse(fs.readFileSync(queuePath, "utf8")) as Row[])
      : [];
    return { articles, tables, queue };
  } finally {
    db.close();
  }
}

function validateSource(articles: Row[]): void {
  const ids = new Set<number>();
  const slugs = new Set<string>();
  for (const article of articles) {
    const id = Number(article.id);
    const slug = String(article.slug || "");
    if (!Number.isInteger(id) || id < 1 || !slug) throw new Error("Source article has an invalid ID or slug.");
    if (ids.has(id) || slugs.has(slug)) throw new Error("Source contains duplicate article IDs or slugs.");
    if (!new Set(["PUBLISHED", "DRAFT"]).has(String(article.status))) {
      throw new Error("Source contains an unsupported article status.");
    }
    ids.add(id);
    slugs.add(slug);
  }
  const published = articles.filter((article) => article.status === "PUBLISHED").length;
  const drafts = articles.filter((article) => article.status === "DRAFT").length;
  if (articles.length !== 275 || published !== 69 || drafts !== 206) {
    throw new Error(`P0 source counts mismatch (total=${articles.length}, published=${published}, draft=${drafts}).`);
  }
}

function logSourceReport(source: ReturnType<typeof readSource>): void {
  console.log(`Source: ${path.relative(process.cwd(), sourcePath) || "data/news-p0.db"} (read-only)`);
  console.log(`articles: ${source.articles.length} (PUBLISHED 69, DRAFT 206)`);
  for (const spec of tableSpecs) {
    console.log(`${spec.source}: ${source.tables.get(spec.source)?.length || 0}`);
  }
  console.log(`publish_queue: ${source.queue.length}`);
}

async function insertRows(
  client: PoolClient,
  table: string,
  columns: Array<[string, string, ("json" | "bool")?]>,
  rows: Row[]
): Promise<void> {
  if (rows.length === 0) return;
  const targetColumns = columns.map(([, target]) => target);
  const placeholders = columns.map(([, , kind], index) => `$${index + 1}${kind === "json" ? "::jsonb" : ""}`);
  const statement = `INSERT INTO ${table} (${targetColumns.join(", ")}) VALUES (${placeholders.join(", ")}) ON CONFLICT DO NOTHING`;
  for (const row of rows) {
    const values = columns.map(([source, , kind]) => {
      const value = row[source];
      if (kind === "json") {
        return value === null || value === undefined ? null : JSON.stringify(asJsonValue(value));
      }
      if (kind === "bool") {
        return value === null || value === undefined ? null : Boolean(value);
      }
      return value ?? null;
    });
    await client.query(statement, values);
  }
}

async function applySnapshot(source: ReturnType<typeof readSource>): Promise<void> {
  const pool = getNeonPool();
  if (!pool) throw new Error("DATABASE_URL is not configured.");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(schema);

    const sourceIds = source.articles.map((article) => Number(article.id));
    const sourceSlugs = source.articles.map((article) => String(article.slug));
    const conflicts = await client.query(
      `SELECT id, slug, title, content, summary, category, meta_title,
        meta_description, thumbnail_url, source_url, faq, cta_type, image_theme,
        highlight_badge, card_title, status
       FROM articles WHERE id = ANY($1::int[]) OR slug = ANY($2::text[])`,
      [sourceIds, sourceSlugs]
    );
    for (const existing of conflicts.rows as Array<Row>) {
      const byId = source.articles.find((article) => Number(article.id) === Number(existing.id));
      const bySlug = source.articles.find((article) => String(article.slug) === existing.slug);
      if (!byId || !bySlug || Number(byId.id) !== Number(bySlug.id)) {
        throw new Error("Target contains an ID/slug collision with the P0 source; no rows were changed.");
      }
      const matchingFields: Array<[string, string]> = [
        ["title", "title"], ["content", "content"], ["summary", "summary"],
        ["category", "category"], ["metaTitle", "meta_title"],
        ["metaDescription", "meta_description"], ["thumbnailUrl", "thumbnail_url"],
        ["sourceUrl", "source_url"], ["faq", "faq"], ["ctaType", "cta_type"],
        ["imageTheme", "image_theme"], ["highlightBadge", "highlight_badge"],
        ["card_title", "card_title"], ["status", "status"],
      ];
      if (matchingFields.some(([sourceKey, targetKey]) => (byId[sourceKey] ?? null) !== (existing[targetKey] ?? null))) {
        throw new Error("Target contains different content for a P0 article ID/slug; no rows were changed.");
      }
      if (
        normalizeTimestamp(byId.createdAt) !== normalizeTimestamp(existing.created_at) ||
        normalizeTimestamp(byId.updatedAt) !== normalizeTimestamp(existing.updated_at)
      ) {
        throw new Error("Target has different article dates for a P0 article ID/slug; no rows were changed.");
      }
    }

    const articleColumns: Array<[string, string, ("json" | "bool")?]> = [
      ["id", "id"], ["title", "title"], ["slug", "slug"], ["content", "content"],
      ["summary", "summary"], ["category", "category"], ["metaTitle", "meta_title"],
      ["metaDescription", "meta_description"], ["thumbnailUrl", "thumbnail_url"],
      ["sourceUrl", "source_url"], ["faq", "faq"], ["ctaType", "cta_type"],
      ["imageTheme", "image_theme"], ["highlightBadge", "highlight_badge"],
      ["card_title", "card_title"], ["status", "status"],
      ["createdAt", "created_at"], ["updatedAt", "updated_at"],
    ];
    await insertRows(client, "articles", articleColumns, source.articles);
    for (const spec of tableSpecs) {
      await insertRows(client, spec.target, spec.columns, source.tables.get(spec.source) || []);
    }
    await insertRows(
      client,
      "publish_queue",
      [["id", "id"], ["status", "status"], ["payload", "payload", "json"], ["searchIntent", "search_intent"], ["attempts", "attempts"], ["error", "last_error"], ["processingStartedAt", "processing_started_at"], ["queuedAt", "queued_at"], ["scheduledAt", "scheduled_at"], ["publishedAt", "published_at"], ["rejectedAt", "rejected_at"], ["rejectionReason", "rejection_reason"]],
      source.queue
    );

    const validation = await client.query(
      "SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='PUBLISHED')::int AS published, COUNT(*) FILTER (WHERE status='DRAFT')::int AS draft, COUNT(*) FILTER (WHERE id = ANY($1::int[]))::int AS imported FROM articles WHERE id = ANY($1::int[]) OR slug = ANY($2::text[])",
      [sourceIds, sourceSlugs]
    );
    const result = validation.rows[0] as { total: number; published: number; draft: number; imported: number };
    if (result.imported !== 275 || result.published !== 69 || result.draft !== 206) {
      throw new Error("Post-migration verification failed; transaction rolled back.");
    }

    await client.query(
      "SELECT setval(pg_get_serial_sequence('articles','id'), GREATEST((SELECT COALESCE(MAX(id),1) FROM articles),1), true)"
    );
    await client.query("COMMIT");
    console.log(`Target verification: source article IDs present=${result.imported}/275; existing target rows were not overwritten.`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

async function main(): Promise<void> {
  loadLocalEnvironment();
  const source = readSource();
  validateSource(source.articles);
  logSourceReport(source);

  if (!apply) {
    console.log("DRY-RUN only. No database connection or writes were made. Use --apply only after explicit production DB approval.");
    return;
  }
  if (!isNeonConfigured()) throw new Error("DATABASE_URL is not configured; no connection was attempted.");
  await applySnapshot(source);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown migration error";
  console.error(`Migration stopped safely: ${message}`);
  process.exitCode = 1;
});
