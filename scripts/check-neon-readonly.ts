import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import { getNeonSql, isNeonConfigured } from "../src/lib/neonDb";

type Row = Record<string, unknown>;

const tables: Record<string, string[]> = {
  articles: [
    "id", "title", "slug", "content", "summary", "category", "meta_title",
    "meta_description", "thumbnail_url", "source_url", "faq", "cta_type",
    "image_theme", "highlight_badge", "card_title", "status", "created_at", "updated_at",
  ],
  publish_queue: [
    "id", "status", "payload", "search_intent", "attempts", "last_error",
    "processing_started_at", "queued_at", "scheduled_at", "published_at",
    "rejected_at", "rejection_reason",
  ],
  pipeline_runs: ["id", "status", "duration_ms", "summary", "error", "created_at"],
  pipeline_logs: ["id", "run_id", "step", "step_name", "level", "message", "details", "created_at"],
  pipeline_keywords: [
    "id", "keyword", "category", "source", "context", "search_intent", "trend_score",
    "search_volume", "is_search_volume_estimate", "cpc", "is_cpc_estimate", "grade", "score",
    "status", "criteria_json", "discovered_at", "evaluated_at",
  ],
  pipeline_rejected: ["id", "run_id", "keyword", "category", "reason", "feedback_json", "score", "rejected_at"],
  pipeline_api_errors: ["id", "run_id", "endpoint", "error_message", "request_data", "created_at"],
  pipeline_content_tasks: ["id", "keyword", "status", "feedback_json", "revision_count", "created_at", "updated_at"],
  pipeline_settings: ["key", "value", "updated_at", "updated_by"],
};

function loadLocalEnvironment(): void {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || match[1] in process.env) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

function normalizeTimestamp(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.getTime();
  const raw = String(value);
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw.replace(" ", "T")}Z`;
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? null : parsed;
}

function readP0(): { rows: Row[]; counts: { total: number; published: number; draft: number }; hash: string } {
  const file = path.join(process.cwd(), "data", "news-p0.db");
  if (!fs.existsSync(file)) throw new Error("P0 SQLite source is missing.");
  const hash = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    const counts = db.prepare(`
      SELECT COUNT(*) AS total,
        SUM(CASE WHEN status = 'PUBLISHED' THEN 1 ELSE 0 END) AS published,
        SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) AS draft
      FROM articles
    `).get() as { total: number; published: number; draft: number };
    const rows = db.prepare("SELECT * FROM articles ORDER BY id").all() as Row[];
    return { rows, counts, hash };
  } finally {
    db.close();
  }
}

function equivalentDate(source: unknown, target: unknown): boolean {
  return normalizeTimestamp(source) === normalizeTimestamp(target);
}

function safeErrorMetadata(error: unknown): Record<string, string> {
  if (!error || typeof error !== "object") return { type: typeof error };
  const value = error as Record<string, unknown>;
  const metadata: Record<string, string> = {
    type: value.constructor && typeof value.constructor === "function"
      ? String((value.constructor as { name?: string }).name || "object")
      : "object",
  };
  metadata.properties = Object.keys(value).sort().join(",");
  for (const key of ["name", "code", "errno", "severity"]) {
    const field = value[key];
    if (typeof field === "string" && /^[A-Za-z0-9_-]{1,20}$/.test(field)) metadata[key] = field;
    else if (typeof field === "number") metadata[key] = String(field);
  }
  for (const [prefix, nested] of [["cause", value.cause], ["source", value.sourceError]] as const) {
    if (!nested || typeof nested !== "object") continue;
    const nestedValue = nested as Record<string, unknown>;
    const nestedName = nestedValue.name;
    const nestedCode = nestedValue.code;
    if (typeof nestedName === "string" && /^[A-Za-z0-9_-]{1,30}$/.test(nestedName)) {
      metadata[`${prefix}Name`] = nestedName;
    }
    if (typeof nestedCode === "string" && /^[A-Za-z0-9_-]{1,20}$/.test(nestedCode)) {
      metadata[`${prefix}Code`] = nestedCode;
    }
  }
  return metadata;
}

function sourceArticleMatches(source: Row, target: Row): boolean {
  const fields: Array<[string, string]> = [
    ["title", "title"], ["slug", "slug"], ["content", "content"],
    ["summary", "summary"], ["category", "category"], ["metaTitle", "meta_title"],
    ["metaDescription", "meta_description"], ["thumbnailUrl", "thumbnail_url"],
    ["sourceUrl", "source_url"], ["faq", "faq"], ["ctaType", "cta_type"],
    ["imageTheme", "image_theme"], ["highlightBadge", "highlight_badge"],
    ["card_title", "card_title"], ["status", "status"],
  ];
  return fields.every(([left, right]) => (source[left] ?? null) === (target[right] ?? null)) &&
    equivalentDate(source.createdAt, target.created_at) &&
    equivalentDate(source.updatedAt, target.updated_at);
}

async function main(): Promise<void> {
  loadLocalEnvironment();
  const source = readP0();
  if (source.counts.total !== 275 || source.counts.published !== 69 || source.counts.draft !== 206) {
    throw new Error("P0 source counts do not match 275 / 69 / 206.");
  }
  console.log(JSON.stringify({
    p0: source.counts,
    p0Sha256: source.hash,
    neonConfigured: isNeonConfigured(),
  }));

  if (!isNeonConfigured()) {
    const rawUrlPresent = Boolean(process.env.DATABASE_URL?.trim());
    console.log(rawUrlPresent
      ? "Neon check skipped: DATABASE_URL does not match the required Neon URL structure. No connection was attempted."
      : "Neon check skipped: DATABASE_URL is not configured locally. No connection was attempted.");
    return;
  }

  const sql = getNeonSql();
  if (!sql) throw new Error("Neon SQL client could not be initialized.");
  try {
    await sql`SELECT 1 AS connected`;
    console.log("Neon read-only connection: OK");

    const names = Object.keys(tables);
    const schemaResult = await sql`
      SELECT table_name, column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema() AND table_name = ANY(${names}::text[])
    `;
    const found = new Map<string, Set<string>>();
    for (const row of schemaResult as Array<{ table_name: string; column_name: string }>) {
      if (!found.has(row.table_name)) found.set(row.table_name, new Set());
      found.get(row.table_name)!.add(row.column_name);
    }
    const schema = names.map((name) => ({
      table: name,
      exists: found.has(name),
      missingColumns: found.has(name) ? tables[name].filter((column) => !found.get(name)!.has(column)) : [],
    }));
    console.log(`Neon tables: ${JSON.stringify(schema)}`);

    let neonArticles: Row[] = [];
    const articleSchema = found.get("articles");
    if (articleSchema?.has("id") && articleSchema.has("slug")) {
      const countRows = articleSchema.has("status")
        ? await sql`SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status='PUBLISHED')::int AS published,
            COUNT(*) FILTER (WHERE status='DRAFT')::int AS draft FROM articles`
        : await sql`SELECT COUNT(*)::int AS total, NULL::int AS published, NULL::int AS draft FROM articles`;
      const count = countRows[0] as Row;
      console.log(`Neon article counts: ${JSON.stringify(count)}`);

      const comparisonAvailable = tables.articles.every((column) => articleSchema.has(column));
      if (comparisonAvailable) {
        const ids = source.rows.map((row) => Number(row.id));
        const slugs = source.rows.map((row) => String(row.slug));
        const result = await sql`
          SELECT id, title, slug, content, summary, category, meta_title,
             meta_description, thumbnail_url, source_url, faq, cta_type,
             image_theme, highlight_badge, card_title, status, created_at, updated_at
           FROM articles WHERE id = ANY(${ids}::int[]) OR slug = ANY(${slugs}::text[])
        `;
        neonArticles = result as Row[];
      } else {
        console.log("P0 comparison: unavailable because the Neon articles schema is incomplete.");
      }
    } else {
      console.log("Neon article counts and P0 comparison: unavailable because articles.id/slug are missing.");
    }

    if (!articleSchema || !tables.articles.every((column) => articleSchema.has(column))) {
      return;
    }

    const byId = new Map(neonArticles.map((row) => [Number(row.id), row]));
    const bySlug = new Map(neonArticles.map((row) => [String(row.slug), row]));
    let exactMatches = 0;
    let conflicts = 0;
    let missing = 0;
    for (const row of source.rows) {
      const idMatch = byId.get(Number(row.id));
      const slugMatch = bySlug.get(String(row.slug));
      if (!idMatch && !slugMatch) {
        missing++;
      } else if (idMatch && idMatch === slugMatch && sourceArticleMatches(row, idMatch)) {
        exactMatches++;
      } else {
        conflicts++;
      }
    }
    console.log(`P0 comparison: ${JSON.stringify({ exactMatches, missing, conflicts })}`);
  } catch (error) {
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error(`Read-only preflight stopped: ${JSON.stringify(safeErrorMetadata(error))}`);
  process.exitCode = 1;
});
