import { getNeonSql, isNeonConfigured } from "./neonDb";

export interface AutomationSettings {
  enabled: boolean;
  dailyPublishLimit: number;
  dailyApiCallLimit: number;
}

export const DEFAULT_AUTOMATION_SETTINGS: AutomationSettings = {
  enabled: true,
  dailyPublishLimit: 5,
  dailyApiCallLimit: 120,
};

export async function getAutomationSettings(): Promise<AutomationSettings> {
  const sql = isNeonConfigured() ? getNeonSql() : null;
  if (!sql) return { ...DEFAULT_AUTOMATION_SETTINGS, enabled: false };
  const rows = await sql`SELECT value FROM pipeline_settings WHERE key = 'automation_config' LIMIT 1`;
  if (!rows.length) return { ...DEFAULT_AUTOMATION_SETTINGS };
  const value = (typeof rows[0].value === "string" ? JSON.parse(rows[0].value) : rows[0].value) as Partial<AutomationSettings>;
  return {
    enabled: value.enabled !== false,
    dailyPublishLimit: clampInteger(value.dailyPublishLimit, 5, 1, 20),
    dailyApiCallLimit: clampInteger(value.dailyApiCallLimit, 60, 1, 500),
  };
}

export async function updateAutomationSettings(settings: AutomationSettings, updatedBy: string): Promise<void> {
  const sql = isNeonConfigured() ? getNeonSql() : null;
  if (!sql) throw new Error("NEON_REQUIRED: automation settings require Neon.");
  const safe = {
    enabled: settings.enabled === true,
    dailyPublishLimit: clampInteger(settings.dailyPublishLimit, 5, 1, 20),
    dailyApiCallLimit: clampInteger(settings.dailyApiCallLimit, 60, 1, 500),
  };
  await sql`INSERT INTO pipeline_settings (key, value, updated_at) VALUES ('automation_config', ${JSON.stringify({ ...safe, updatedBy })}, CURRENT_TIMESTAMP) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`;
}

/** Atomically reserves one model request before network egress. */
export async function reserveAiCall(): Promise<void> {
  const sql = isNeonConfigured() ? getNeonSql() : null;
  if (!sql) throw new Error("NEON_REQUIRED: refusing an unmetered AI API call.");
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const key = `ai_call_count_${dayKey}`;
  const rows = await sql`
    WITH cfg AS (
      SELECT LEAST(500, GREATEST(1, COALESCE((
        SELECT (value->>'dailyApiCallLimit')::integer
        FROM pipeline_settings
        WHERE key = 'automation_config'
        LIMIT 1
      ), ${DEFAULT_AUTOMATION_SETTINGS.dailyApiCallLimit}))) AS daily_limit
    )
    INSERT INTO pipeline_settings (key, value, updated_at)
    VALUES (${key}, '1'::jsonb, CURRENT_TIMESTAMP)
    ON CONFLICT (key) DO UPDATE SET
      value = to_jsonb(((pipeline_settings.value #>> '{}')::integer) + 1),
      updated_at = CURRENT_TIMESTAMP
    WHERE (pipeline_settings.value #>> '{}')::integer < (SELECT daily_limit FROM cfg)
    RETURNING key
  `;
  if (!rows.length) throw new Error("DAILY_AI_CALL_LIMIT_REACHED");
}

export async function hasDailyPublishCapacity(): Promise<boolean> {
  const sql = isNeonConfigured() ? getNeonSql() : null;
  if (!sql) return false;
  const settings = await getAutomationSettings();
  const rows = await sql`SELECT COUNT(*)::integer AS count FROM articles WHERE status = 'PUBLISHED' AND created_at >= (date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul')`;
  return Number(rows[0]?.count || 0) < settings.dailyPublishLimit;
}

export async function reserveDailyPublishSlot(): Promise<boolean> {
  const sql = isNeonConfigured() ? getNeonSql() : null;
  if (!sql) return false;
  const settings = await getAutomationSettings();
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const key = `publish_count_${dayKey}`;
  const rows = await sql`
    INSERT INTO pipeline_settings (key, value, updated_at)
    SELECT ${key}, to_jsonb(COUNT(*)::integer + 1), CURRENT_TIMESTAMP FROM articles
    WHERE status = 'PUBLISHED' AND created_at >= (date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul')
    HAVING COUNT(*) < ${settings.dailyPublishLimit}
    ON CONFLICT (key) DO UPDATE SET
      value = to_jsonb((pipeline_settings.value #>> '{}')::integer + 1), updated_at = CURRENT_TIMESTAMP
    WHERE (pipeline_settings.value #>> '{}')::integer < ${settings.dailyPublishLimit}
    RETURNING key
  `;
  return rows.length === 1;
}

export async function releaseDailyPublishSlot(): Promise<void> {
  const sql = isNeonConfigured() ? getNeonSql() : null;
  if (!sql) return;
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const key = `publish_count_${dayKey}`;
  await sql`UPDATE pipeline_settings SET value = to_jsonb(GREATEST(0, (value #>> '{}')::integer - 1)), updated_at = CURRENT_TIMESTAMP WHERE key = ${key}`;
}

function clampInteger(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(min, Math.min(max, Math.floor(parsed))) : fallback;
}
