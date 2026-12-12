import { neon, Pool as NeonPool, NeonQueryFunction } from "@neondatabase/serverless";
import { Pool as PgPool } from "pg";

/**
 * PostgreSQL / Neon 데이터베이스 커넥터
 *
 * Vercel Serverless 및 로컬 환경에서 동작하며:
 * - *.neon.tech 호스트: @neondatabase/serverless (HTTP + WebSocket) 사용
 * - 기타 PostgreSQL 호스트 (Supabase, Vercel Postgres, Prisma Direct, RDS 등): pg Pool 사용
 * - 미설정 시 null 반환 (SQLite Fallback 유지)
 */

export type SqlQueryFunction = NeonQueryFunction<false, false>;

let cachedUrl: string | null = null;
let neonSql: NeonQueryFunction<false, false> | null = null;
let neonPool: NeonPool | null = null;
let schemaReadyUrl: string | null = null;
let schemaInitPromise: Promise<boolean> | null = null;

function safeEncodeUserInfoPart(part: string): string {
  try {
    return encodeURIComponent(decodeURIComponent(part));
  } catch {
    return encodeURIComponent(part);
  }
}

function tryConvertLibpqDsnToUrl(raw: string): string | null {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return null;
  if (!/\bhost\s*=/i.test(raw) || !/\buser\s*=/i.test(raw)) return null;

  const kv: Record<string, string> = {};
  const tokenRegex = /([a-z_][a-z0-9_]*)\s*=\s*(?:'([^']*)'|"([^"]*)"|(\S+))/gi;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(raw)) !== null) {
    kv[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }

  const host = kv.host?.trim();
  const user = kv.user;
  const password = kv.password ?? "";
  const dbname = (kv.dbname ?? kv.database ?? "").trim();
  if (!host || !user) return null;

  const port = kv.port?.trim() ? `:${kv.port.trim()}` : "";
  const dbPath = dbname ? `/${encodeURIComponent(dbname)}` : "";
  const sslParam = kv.sslmode?.trim() ? `?sslmode=${encodeURIComponent(kv.sslmode.trim())}` : "";
  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}${port}${dbPath}${sslParam}`;
}

export function normalizeNeonDatabaseUrl(raw?: string): string | null {
  let url = raw?.trim();
  if (!url) return null;

  // .env 줄 전체(export KEY=VALUE)나 앞뒤 따옴표·psql 접두사 복사 실수 정제
  url = url.replace(/^export\s+/i, "").trim();
  url = url.replace(/^(?:DATABASE_URL|POSTGRES_URL|POSTGRES_PRISMA_URL|POSTGRES_URL_NON_POOLING)\s*=\s*/i, "").trim();
  url = url.replace(/^['"]+|['"]+$/g, "").trim();
  if (/^psql\s+/i.test(url)) {
    url = url.replace(/^psql\s+/i, "").replace(/^['"]+|['"]+$/g, "").trim();
  }

  const dsnUrl = tryConvertLibpqDsnToUrl(url);
  if (dsnUrl) {
    return dsnUrl;
  }

  // 중복 프로토콜(예: postgresql://postgresql://...) 단일화
  url = url.replace(/^(?:postgres(?:ql)?:\/\/)+/i, "postgresql://");

  // 비밀번호에 미인코딩 특수문자(@, #, ?, [, ], /, 공백 등)가 포함된 경우 authority 재인코딩
  if (url.startsWith("postgresql://")) {
    const rest = url.slice("postgresql://".length);
    const lastAt = rest.lastIndexOf("@");
    const needsAuthorityFix = (() => {
      try {
        new URL(url);
      } catch {
        return true;
      }
      if (lastAt <= 0) return false;
      const userInfo = rest.slice(0, lastAt);
      return /[@#?\[\]\s/]/.test(userInfo);
    })();

    if (needsAuthorityFix && lastAt > 0) {
      const userInfo = rest.slice(0, lastAt);
      const hostAndRest = rest.slice(lastAt + 1);
      const colonIdx = userInfo.indexOf(":");
      if (colonIdx > 0) {
        const user = userInfo.slice(0, colonIdx);
        const pass = userInfo.slice(colonIdx + 1);
        const rebuilt = `postgresql://${safeEncodeUserInfoPart(user)}:${safeEncodeUserInfoPart(pass)}@${hostAndRest}`;
        try {
          new URL(rebuilt);
          return rebuilt;
        } catch {
          return url;
        }
      }
    }
  }

  return url;
}

function isPlaceholderHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (!lower.includes(".")) return true;
  return (
    lower === "example.com" ||
    lower === "example.org" ||
    lower === "example.net" ||
    lower.endsWith(".example.com") ||
    lower.endsWith(".example.org") ||
    lower.endsWith(".example.net") ||
    lower.endsWith(".invalid") ||
    lower.endsWith(".test") ||
    lower.endsWith(".localhost")
  );
}

function isNeonTechHost(url: string): boolean {
  try {
    return new URL(url).hostname.toLowerCase().endsWith(".neon.tech");
  } catch {
    return false;
  }
}

function createPgPool(connectionString: string): PgPool {
  const parsed = new URL(connectionString);
  const sslMode = parsed.searchParams.get("sslmode")?.toLowerCase();
  let ssl: boolean | { rejectUnauthorized: boolean } = { rejectUnauthorized: false };
  if (sslMode === "disable") {
    ssl = false;
  } else if (sslMode === "verify-full" || sslMode === "verify-ca") {
    ssl = { rejectUnauthorized: true };
  }
  if (sslMode && sslMode !== "verify-full" && sslMode !== "verify-ca") {
    parsed.searchParams.delete("sslmode");
  }

  return new PgPool({
    connectionString: parsed.toString(),
    ssl,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
  });
}

function createPgSqlWrapper(pool: PgPool): NeonQueryFunction<false, false> {
  const tagFn = async (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ): Promise<Record<string, unknown>[]> => {
    let text = strings[0] ?? "";
    for (let i = 0; i < values.length; i++) {
      text += `$${i + 1}${strings[i + 1] ?? ""}`;
    }
    const res = await pool.query(text, values);
    return res.rows as Record<string, unknown>[];
  };
  return tagFn as unknown as NeonQueryFunction<false, false>;
}

export interface PostgresConfigDiagnostic {
  configured: boolean;
  code:
    | "OK"
    | "EMPTY"
    | "URL_PARSE_ERROR"
    | "UNSUPPORTED_PROTOCOL"
    | "MISSING_HOSTNAME"
    | "PLACEHOLDER_HOST"
    | "MISSING_CREDENTIALS"
    | "MISSING_DATABASE_NAME";
  detail: string;
}

/** 비밀정보(호스트·계정·비밀번호·전체 URL)를 노출하지 않고 형식 오류 원인만 반환 */
export function getPostgresConfigDiagnostic(): PostgresConfigDiagnostic {
  const url = normalizeNeonDatabaseUrl(process.env.DATABASE_URL);
  if (!url) {
    return { configured: false, code: "EMPTY", detail: "DATABASE_URL 환경변수가 비어 있습니다." };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(url);
    const hasAt = url.includes("@");
    const hasSpace = /\s/.test(url);
    const hasDsnEquals = /\b(?:host|dbname|user)\s*=/i.test(url);
    return {
      configured: false,
      code: "URL_PARSE_ERROR",
      detail: `URL 파싱 실패 (프로토콜(://) ${hasScheme ? "있음" : "없음"}, @ 구분자 ${hasAt ? "있음" : "없음"}, 공백 ${hasSpace ? "있음" : "없음"}, DSN ${hasDsnEquals ? "있음" : "없음"}, 길이 ${url.length}자)`,
    };
  }

  if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") {
    return {
      configured: false,
      code: "UNSUPPORTED_PROTOCOL",
      detail: `프로토콜이 '${parsed.protocol}'입니다. Direct PostgreSQL 주소(postgresql:// 또는 postgres://)가 필요합니다.`,
    };
  }

  if (!parsed.hostname) {
    return { configured: false, code: "MISSING_HOSTNAME", detail: "DB 호스트 주소가 비어 있습니다." };
  }

  if (isPlaceholderHostname(parsed.hostname)) {
    return {
      configured: false,
      code: "PLACEHOLDER_HOST",
      detail: "로컬/예시 호스트(localhost 또는 example 도메인)는 프로덕션에서 허용되지 않습니다.",
    };
  }

  if (!parsed.username || !parsed.password) {
    return {
      configured: false,
      code: "MISSING_CREDENTIALS",
      detail: "연결 문자열에 DB 사용자명 또는 비밀번호가 포함되어 있지 않습니다.",
    };
  }

  if (parsed.pathname.length <= 1) {
    return {
      configured: false,
      code: "MISSING_DATABASE_NAME",
      detail: "연결 문자열 끝에 데이터베이스 이름(/postgres 등)이 빠져 있습니다.",
    };
  }

  return { configured: true, code: "OK", detail: "정상 PostgreSQL 연결 문자열입니다." };
}

export function isNeonConfigured(): boolean {
  return getPostgresConfigDiagnostic().configured;
}

export const isPostgresConfigured = isNeonConfigured;

function resetCacheIfUrlChanged(url: string): void {
  if (cachedUrl !== url) {
    cachedUrl = url;
    neonSql = null;
    neonPool = null;
    schemaReadyUrl = null;
    schemaInitPromise = null;
  }
}

export function getNeonSql(): NeonQueryFunction<false, false> | null {
  if (!isNeonConfigured()) return null;
  const url = normalizeNeonDatabaseUrl(process.env.DATABASE_URL)!;
  resetCacheIfUrlChanged(url);

  if (!neonSql) {
    if (isNeonTechHost(url)) {
      neonSql = neon(url);
    } else {
      const pool = getNeonPool() as unknown as PgPool | null;
      if (!pool) return null;
      neonSql = createPgSqlWrapper(pool);
    }
  }
  return neonSql;
}

export function getNeonPool(): NeonPool | null {
  if (!isNeonConfigured()) return null;
  const url = normalizeNeonDatabaseUrl(process.env.DATABASE_URL)!;
  resetCacheIfUrlChanged(url);

  if (!neonPool) {
    neonPool = isNeonTechHost(url)
      ? new NeonPool({ connectionString: url })
      : (createPgPool(url) as unknown as NeonPool);
  }
  return neonPool;
}

/**
 * Neon PostgreSQL 기본 스키마 DDL
 */
export const NEON_SCHEMA_DDL = `
CREATE TABLE IF NOT EXISTS articles (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  content TEXT NOT NULL,
  summary TEXT,
  category TEXT NOT NULL,
  meta_title TEXT,
  meta_description TEXT,
  thumbnail_url TEXT,
  source_url TEXT,
  faq TEXT,
  cta_type TEXT DEFAULT 'general',
  image_theme TEXT,
  highlight_badge TEXT,
  card_title TEXT,
  status TEXT DEFAULT 'PUBLISHED',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_articles_slug ON articles(slug);
CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_created_at ON articles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);

CREATE TABLE IF NOT EXISTS publish_queue (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  payload JSONB NOT NULL,
  search_intent TEXT,
  attempts INTEGER DEFAULT 0,
  last_error TEXT,
  processing_started_at TIMESTAMPTZ,
  queued_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT
);

CREATE INDEX IF NOT EXISTS idx_publish_queue_status ON publish_queue(status);

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  duration_ms INTEGER,
  summary TEXT,
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pipeline_logs (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL,
  step INTEGER NOT NULL,
  step_name TEXT NOT NULL,
  level TEXT NOT NULL,
  message TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pipeline_keywords (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL,
  category TEXT,
  source TEXT,
  context TEXT,
  search_intent TEXT,
  trend_score INTEGER,
  search_volume INTEGER,
  is_search_volume_estimate BOOLEAN DEFAULT TRUE,
  cpc NUMERIC,
  is_cpc_estimate BOOLEAN DEFAULT TRUE,
  grade TEXT,
  score NUMERIC,
  status TEXT NOT NULL,
  criteria_json JSONB,
  discovered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  evaluated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS pipeline_rejected (
  id TEXT PRIMARY KEY,
  run_id TEXT,
  keyword TEXT NOT NULL,
  category TEXT,
  reason TEXT,
  feedback_json JSONB,
  score NUMERIC,
  rejected_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pipeline_api_errors (
  id TEXT PRIMARY KEY,
  run_id TEXT,
  endpoint TEXT,
  error_message TEXT,
  request_data JSONB,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pipeline_content_tasks (
  id TEXT PRIMARY KEY,
  keyword TEXT NOT NULL,
  status TEXT NOT NULL,
  feedback_json JSONB,
  revision_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pipeline_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT
);

ALTER TABLE articles ADD COLUMN IF NOT EXISTS faq TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS cta_type TEXT DEFAULT 'general';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS image_theme TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS highlight_badge TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS card_title TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'PUBLISHED';
ALTER TABLE publish_queue ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;
ALTER TABLE pipeline_settings ADD COLUMN IF NOT EXISTS updated_by TEXT;
`;

/**
 * PostgreSQL 데이터베이스 스키마 초기화 함수
 */
export async function initializeNeonSchema(): Promise<boolean> {
  const sql = getNeonSql();
  const pool = getNeonPool();
  if (!pool) return false;

  try {
    // Fast-path: check in 1 HTTP query if all tables and latest ALTER columns already exist
    if (sql) {
      const checkRows = await sql`
        SELECT COUNT(*)::integer AS cnt
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND (
            (table_name = 'articles' AND column_name IN ('faq', 'cta_type', 'image_theme', 'highlight_badge', 'card_title', 'status')) OR
            (table_name = 'publish_queue' AND column_name = 'scheduled_at') OR
            (table_name = 'pipeline_settings' AND column_name = 'updated_by') OR
            (table_name = 'pipeline_runs' AND column_name = 'error') OR
            (table_name = 'pipeline_logs' AND column_name = 'run_id') OR
            (table_name = 'pipeline_keywords' AND column_name = 'is_cpc_estimate') OR
            (table_name = 'pipeline_rejected' AND column_name = 'run_id') OR
            (table_name = 'pipeline_api_errors' AND column_name = 'run_id') OR
            (table_name = 'pipeline_content_tasks' AND column_name = 'revision_count')
          )
      `;
      if (Number(checkRows[0]?.cnt || 0) >= 14) {
        return true;
      }
    }

    // 세미콜론 기준으로 DDL 분할 실행
    const statements = NEON_SCHEMA_DDL
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      await pool.query(stmt);
    }
    return true;
  } catch (err) {
    console.error("[Postgres DB] 스키마 초기화 실패:", err);
    throw err;
  }
}

export async function ensureNeonSchemaReady(): Promise<boolean> {
  if (!isNeonConfigured()) return false;
  const url = normalizeNeonDatabaseUrl(process.env.DATABASE_URL)!;
  resetCacheIfUrlChanged(url);

  if (schemaReadyUrl === url) return true;
  if (!schemaInitPromise) {
    schemaInitPromise = initializeNeonSchema()
      .then((ok) => {
        if (ok) schemaReadyUrl = url;
        return ok;
      })
      .catch((err) => {
        schemaInitPromise = null;
        throw err;
      });
  }
  return schemaInitPromise;
}
