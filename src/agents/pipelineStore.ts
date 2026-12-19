import crypto from "crypto";
import fs from "fs";
import path from "path";
import getDatabase from "../lib/db";
import {
  DashboardStats,
  HuntedKeyword,
  EvaluatedKeyword,
  PipelineExecutionLog,
  PublishQueueItem,
  RejectedArticleRecord,
  ContentTaskStatus,
  PipelineRunStatus,
} from "./types";
import { createArticleAsync } from "../lib/articles";
import { isPublishingPaused, isPublishingPausedAsync } from "../lib/emergencyStop";
import { getStockImage } from "../utils/imageMapper";
import { getCategoryCoverImage } from "../config/categories";
import { isNeonConfigured, getNeonSql } from "../lib/neonDb";
import { isPublishingEnabled } from "../lib/publishingControl";
import { reserveDailyPublishSlot, releaseDailyPublishSlot } from "../lib/automationSettings";

export class PipelineStore {
  private static instance: PipelineStore;
  private queueFilePath: string;
  private pendingWrites: Promise<unknown>[] = [];

  private constructor() {
    this.queueFilePath = path.join(process.cwd(), "data", "publish-queue.json");
  }

  private trackWrite(write: Promise<unknown>): void {
    void write.catch(() => undefined);
    this.pendingWrites.push(write);
  }

  public async flushPersistence(): Promise<void> {
    const pending = this.pendingWrites.splice(0);
    const results = await Promise.allSettled(pending);
    const failure = results.find((result) => result.status === "rejected");
    if (failure?.status === "rejected") throw failure.reason;
  }

  public async acquireAutomationLock(token: string, leaseSeconds = 75): Promise<boolean> {
    const sql = isNeonConfigured() ? getNeonSql() : null;
    if (!sql) throw new Error("NEON_REQUIRED: automation lock requires the durable Neon settings table.");
    const rows = await sql`
      INSERT INTO pipeline_settings (key, value, updated_at)
      VALUES ('automation_lock', jsonb_build_object('token', ${token}::text, 'expiresAt', (CURRENT_TIMESTAMP + (${leaseSeconds}::integer * INTERVAL '1 second'))::text), CURRENT_TIMESTAMP)
      ON CONFLICT (key) DO UPDATE SET
        value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP
      WHERE COALESCE((pipeline_settings.value->>'expiresAt')::timestamptz, '-infinity'::timestamptz) < CURRENT_TIMESTAMP
      RETURNING key
    `;
    return rows.length === 1;
  }

  public async releaseAutomationLock(token: string): Promise<void> {
    const sql = isNeonConfigured() ? getNeonSql() : null;
    if (!sql) return;
    await sql`DELETE FROM pipeline_settings WHERE key = 'automation_lock' AND value->>'token' = ${token}`;
  }

  public static getInstance(): PipelineStore {
    if (!PipelineStore.instance) {
      PipelineStore.instance = new PipelineStore();
    }
    return PipelineStore.instance;
  }

  // ==========================================
  // 1. 로그 저장
  // ==========================================
  public addLog(log: Omit<PipelineExecutionLog, "id">): void {
    const id = `log_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (!sql) throw new Error("NEON_REQUIRED");
      this.trackWrite(sql`INSERT INTO pipeline_logs (id, run_id, step, step_name, level, message, details, created_at) VALUES (${id}, ${log.runId}, ${log.step}, ${log.stepName}, ${log.level}, ${log.message}, ${log.details ? JSON.stringify(log.details) : null}, ${log.timestamp || new Date().toISOString()}) ON CONFLICT (id) DO NOTHING`);
      return;
    }
    const db = getDatabase;
    const stmt = db.prepare(`
      INSERT INTO pipeline_logs (id, runId, step, stepName, level, message, details, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      log.runId,
      log.step,
      log.stepName,
      log.level,
      log.message,
      log.details ? JSON.stringify(log.details) : null,
      log.timestamp || new Date().toISOString()
    );
  }

  public getRecentLogs(limit = 100, runId?: string): PipelineExecutionLog[] {
    const db = getDatabase;
    let rows: Array<{
      id: string;
      runId: string;
      step: number;
      stepName: string;
      level: string;
      message: string;
      details: string | null;
      timestamp: string;
    }> = [];

    if (runId) {
      const stmt = db.prepare(
        "SELECT * FROM pipeline_logs WHERE runId = ? ORDER BY timestamp DESC LIMIT ?"
      );
      rows = stmt.all(runId, limit) as typeof rows;
    } else {
      const stmt = db.prepare(
        "SELECT * FROM pipeline_logs ORDER BY timestamp DESC LIMIT ?"
      );
      rows = stmt.all(limit) as typeof rows;
    }

    return rows.map((r) => ({
      id: r.id,
      runId: r.runId,
      step: r.step,
      stepName: r.stepName,
      level: r.level as "INFO" | "WARN" | "ERROR" | "SUCCESS",
      message: r.message,
      details: r.details ? JSON.parse(r.details) : undefined,
      timestamp: r.timestamp,
    }));
  }

  // ==========================================
  // 2. 키워드 저장 & 관리
  // ==========================================
  public saveHuntedKeywords(keywords: HuntedKeyword[]): void {
    const db = getDatabase;
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO pipeline_keywords (
        id, keyword, category, source, context, searchIntent,
        trendScore, searchVolume, isSearchVolumeEstimate, cpc, isCpcEstimate,
        status, discoveredAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DISCOVERED', ?)
    `);

    const insertMany = db.transaction((list: HuntedKeyword[]) => {
      for (const k of list) {
        const id = k.id || `kw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        stmt.run(
          id,
          k.keyword,
          k.category,
          k.source,
          k.context,
          k.searchIntent,
          k.trendScore,
          k.searchVolume,
          k.isSearchVolumeEstimate ? 1 : 0,
          k.cpc,
          k.isCpcEstimate ? 1 : 0,
          k.discoveredAt || new Date().toISOString()
        );
      }
    });

    insertMany(keywords);
  }

  /** Persist automation discoveries in Neon; never write durable state to serverless disk. */
  public async saveHuntedKeywordsAsync(keywords: HuntedKeyword[]): Promise<void> {
    const sql = isNeonConfigured() ? getNeonSql() : null;
    if (!sql) throw new Error("NEON_REQUIRED: keyword discoveries require the configured Neon store.");
    await Promise.all(
      keywords.map(
        (k) => sql`
        INSERT INTO pipeline_keywords (
          id, keyword, category, source, context, search_intent, trend_score,
          search_volume, is_search_volume_estimate, cpc, is_cpc_estimate, status, discovered_at
        ) VALUES (
          ${k.id || `kw_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`},
          ${k.keyword}, ${k.category}, ${k.source}, ${k.context}, ${k.searchIntent},
          ${k.trendScore}, ${k.searchVolume}, ${k.isSearchVolumeEstimate}, ${k.cpc},
          ${k.isCpcEstimate}, 'DISCOVERED', ${k.discoveredAt || new Date().toISOString()}
        ) ON CONFLICT (id) DO UPDATE SET
          keyword = EXCLUDED.keyword, source = EXCLUDED.source, context = EXCLUDED.context,
          status = EXCLUDED.status
      `
      )
    );
  }

  public saveEvaluatedKeywords(keywords: EvaluatedKeyword[]): void {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (!sql) throw new Error("NEON_REQUIRED");
      for (const k of keywords) {
        const id = `kw_eval_${k.keyword.replace(/\\s+/g, "_")}`;
        this.trackWrite(sql`INSERT INTO pipeline_keywords (id, keyword, category, search_intent, grade, score, status, criteria_json, evaluated_at, is_search_volume_estimate) VALUES (${id}, ${k.keyword}, ${k.category}, ${k.searchIntent}, ${k.grade}, ${k.score}, 'EVALUATED', ${JSON.stringify(k.criteria)}, ${k.evaluatedAt || new Date().toISOString()}, TRUE) ON CONFLICT (id) DO UPDATE SET grade = EXCLUDED.grade, score = EXCLUDED.score, status = 'EVALUATED', criteria_json = EXCLUDED.criteria_json, evaluated_at = EXCLUDED.evaluated_at`);
      }
      return;
    }
    const db = getDatabase;
    const stmt = db.prepare(`
      INSERT INTO pipeline_keywords (
        id, keyword, category, searchIntent, grade, score,
        status, criteriaJson, evaluatedAt, isSearchVolumeEstimate
      ) VALUES (?, ?, ?, ?, ?, ?, 'EVALUATED', ?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET
        grade = excluded.grade,
        score = excluded.score,
        status = 'EVALUATED',
        criteriaJson = excluded.criteriaJson,
        evaluatedAt = excluded.evaluatedAt
    `);

    const updateMany = db.transaction((list: EvaluatedKeyword[]) => {
      for (const k of list) {
        const id = `kw_eval_${k.keyword.replace(/\s+/g, "_")}`;
        stmt.run(
          id,
          k.keyword,
          k.category,
          k.searchIntent,
          k.grade,
          k.score,
          JSON.stringify(k.criteria),
          k.evaluatedAt || new Date().toISOString()
        );
      }
    });

    updateMany(keywords);
  }

  // ==========================================
  // 3. 작업 상태 (작성대기, 검수완료, 수정필요 등)
  // ==========================================
  public updateContentTask(
    keyword: string,
    status: ContentTaskStatus,
    feedback?: string[],
    revisionCount?: number
  ): void {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (!sql) throw new Error("NEON_REQUIRED");
      const id = `task_${keyword.replace(/\\s+/g, "_")}`;
      this.trackWrite(sql`INSERT INTO pipeline_content_tasks (id, keyword, status, feedback_json, revision_count, updated_at) VALUES (${id}, ${keyword}, ${status}, ${feedback ? JSON.stringify(feedback) : null}, ${revisionCount ?? 0}, CURRENT_TIMESTAMP) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, feedback_json = EXCLUDED.feedback_json, revision_count = CASE WHEN ${revisionCount ?? null}::integer IS NOT NULL THEN EXCLUDED.revision_count ELSE pipeline_content_tasks.revision_count END, updated_at = CURRENT_TIMESTAMP`);
      return;
    }
    const db = getDatabase;
    const id = `task_${keyword.replace(/\s+/g, "_")}`;
    const stmt = db.prepare(`
      INSERT INTO pipeline_content_tasks (id, keyword, status, feedbackJson, revisionCount, updatedAt)
      VALUES (?, ?, ?, ?, COALESCE(?, 0), CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        status = excluded.status,
        feedbackJson = excluded.feedbackJson,
        revisionCount = CASE WHEN ? IS NOT NULL THEN ? ELSE revisionCount END,
        updatedAt = CURRENT_TIMESTAMP
    `);
    stmt.run(
      id,
      keyword,
      status,
      feedback ? JSON.stringify(feedback) : null,
      revisionCount ?? null,
      revisionCount ?? null,
      revisionCount ?? null
    );
  }

  // ==========================================
  // 4. 거절 및 API 오류 기록
  // ==========================================
  public saveRejectedArticle(record: RejectedArticleRecord, runId?: string): void {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (!sql) throw new Error("NEON_REQUIRED");
      this.trackWrite(sql`INSERT INTO pipeline_rejected (id, run_id, keyword, category, reason, feedback_json, score, rejected_at) VALUES (${record.id}, ${runId || null}, ${record.keyword}, ${record.category}, ${record.reason}, ${JSON.stringify(record.feedback)}, ${record.score}, ${record.rejectedAt || new Date().toISOString()}) ON CONFLICT (id) DO NOTHING`);
      this.updateContentTask(record.keyword, "REJECTED", record.feedback);
      return;
    }
    const db = getDatabase;
    const stmt = db.prepare(`
      INSERT INTO pipeline_rejected (id, runId, keyword, category, reason, feedbackJson, score, rejectedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      record.id,
      runId || null,
      record.keyword,
      record.category,
      record.reason,
      JSON.stringify(record.feedback),
      record.score,
      record.rejectedAt || new Date().toISOString()
    );

    this.updateContentTask(record.keyword, "REJECTED", record.feedback);
  }

  public recordApiError(endpoint: string, errorMessage: string, runId?: string, requestData?: unknown): void {
    const id = `err_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (!sql) throw new Error("NEON_REQUIRED");
      this.trackWrite(sql`INSERT INTO pipeline_api_errors (id, run_id, endpoint, error_message, request_data, created_at) VALUES (${id}, ${runId || null}, ${endpoint}, ${errorMessage}, ${requestData ? JSON.stringify(requestData) : null}, CURRENT_TIMESTAMP) ON CONFLICT (id) DO NOTHING`);
      return;
    }
    const db = getDatabase;
    const stmt = db.prepare(`
      INSERT INTO pipeline_api_errors (id, runId, endpoint, errorMessage, requestData, timestamp)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    stmt.run(
      id,
      runId || null,
      endpoint,
      errorMessage,
      requestData ? JSON.stringify(requestData) : null
    );
  }

  public recordPipelineRun(run: {
    id: string;
    status: PipelineRunStatus;
    durationMs?: number;
    summary?: string;
    error?: string;
  }): void {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (!sql) throw new Error("NEON_REQUIRED");
      this.trackWrite(sql`
        INSERT INTO pipeline_runs (id, status, duration_ms, summary, error)
        VALUES (${run.id}, ${run.status}, ${run.durationMs || null}, ${run.summary || null}, ${run.error || null})
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          duration_ms = EXCLUDED.duration_ms,
          summary = EXCLUDED.summary,
          error = EXCLUDED.error
        WHERE NOT (pipeline_runs.status IN ('COMPLETED', 'FAILED') AND EXCLUDED.status = 'RUNNING')
      `);
      return;
    }
    const db = getDatabase;
    const stmt = db.prepare(`
      INSERT INTO pipeline_runs (id, status, durationMs, summary, error)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        status = excluded.status,
        durationMs = excluded.durationMs,
        summary = excluded.summary,
        error = excluded.error
    `);
    stmt.run(run.id, run.status, run.durationMs || null, run.summary || null, run.error || null);
  }

  // ==========================================
  // 5. 발행 큐 (PUBLISH QUEUE) 관리
  // (중요 제한: 처음에는 오직 큐에만 PENDING으로 저장)
  // (내가 '발행' 명령을 내렸을 때만 실제 발행)
  // ==========================================
  public getQueueItems(): PublishQueueItem[] {
    try {
      if (!fs.existsSync(this.queueFilePath)) return [];
      const content = fs.readFileSync(this.queueFilePath, "utf-8");
      return JSON.parse(content) as PublishQueueItem[];
    } catch {
      return [];
    }
  }

  /**
   * Neon PostgreSQL 및 JSON 파일 듀얼 호환 비동기 큐 목록 조회
   */
  public async getQueueItemsAsync(): Promise<PublishQueueItem[]> {
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (sql) {
        try {
          const rows = await sql`
            SELECT 
              id, status, payload, search_intent as "searchIntent",
              attempts, last_error as "error",
              processing_started_at as "processingStartedAt",
              queued_at as "queuedAt",
              published_at as "publishedAt",
              rejected_at as "rejectedAt",
              rejection_reason as "rejectionReason"
            FROM publish_queue
            ORDER BY queued_at DESC
          `;
          {
            return rows.map((r: Record<string, unknown>) => ({
              id: String(r.id),
              status: r.status as PublishQueueItem["status"],
              payload: (typeof r.payload === "string" ? JSON.parse(r.payload) : r.payload) as PublishQueueItem["payload"],
              searchIntent: r.searchIntent as PublishQueueItem["searchIntent"],
              attempts: Number(r.attempts) || 0,
              error: r.error ? String(r.error) : undefined,
              processingStartedAt: r.processingStartedAt ? String(r.processingStartedAt) : undefined,
              queuedAt: r.queuedAt ? String(r.queuedAt) : new Date().toISOString(),
              publishedAt: r.publishedAt ? String(r.publishedAt) : undefined,
              rejectedAt: r.rejectedAt ? String(r.rejectedAt) : undefined,
              rejectionReason: r.rejectionReason ? String(r.rejectionReason) : undefined,
            }));
          }
        } catch (err) {
          console.error("[Neon DB] queue read failed; local files are not a durable fallback.", err);
          throw err;
        }
      }
    }
    return this.getQueueItems();
  }

  public async enqueueArticle(item: PublishQueueItem): Promise<void> {
    if (!isPublishingEnabled()) {
      throw new Error("PUBLISHING_DISABLED: queue writes are disabled in read-only mode.");
    }

    const sql = isNeonConfigured() ? getNeonSql() : null;
    if (!sql) throw new Error("NEON_REQUIRED: publish queue must be persisted in Neon.");
    await sql`
          INSERT INTO publish_queue (
            id, status, payload, search_intent, attempts, queued_at
          ) VALUES (
            ${item.id},
            ${item.status},
            ${JSON.stringify(item.payload)},
            ${item.searchIntent || null},
            ${item.attempts || 0},
            ${item.queuedAt || new Date().toISOString()}
          )
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            payload = EXCLUDED.payload,
            search_intent = EXCLUDED.search_intent
        `;
  }

  /**
   * 품질 검수를 통과하고 파이프라인이 자동 발행 대상으로 선택한 기사를 실제 articles 테이블에 저장
   * 
   * [안전장치 5대 원칙]
   * 1. 전역 긴급 중지(PUBLISHING_PAUSED) 상태 시 즉시 차단
   * 2. 원자적 선점 락 (item.status = "PROCESSING", processingStartedAt 기록)
   * 3. 멱등성 보장 및 응답 유실 복구: 기존 slug 대조 후 동일 기사 감지 시 재등록 없이 PUBLISHED로 정상 복구
   * 4. 실패 상태 전이 및 재시도: 영구 오류 즉시 FAILED, 일시 오류 3회 도달 시 FAILED 전이
   * 5. REJECTED / FAILED 항목 자동 발행 불가
   */
  public async publishQueueItem(queueId: string): Promise<{ success: boolean; articleId?: number; error?: string; recovered?: boolean }> {
    if (!isPublishingEnabled()) {
      return { success: false, error: "PUBLISHING_DISABLED: article publishing is disabled in read-only mode." };
    }

    if (isNeonConfigured()) return this.publishQueueItemNeon(queueId);

    // 1. 전역 긴급 중지 검사 (Fail-Safe)
    if (isPublishingPaused()) {
      return {
        success: false,
        error: "전역 긴급 중지 상태(PUBLISHING_PAUSED)로 인해 발행이 차단되었습니다.",
      };
    }

    const items = this.getQueueItems();
    const targetIdx = items.findIndex((i) => i.id === queueId);
    if (targetIdx === -1) {
      return { success: false, error: "큐 항목을 찾을 수 없습니다." };
    }

    const item = items[targetIdx];

    // 2. 상태 사전 검사
    if (item.status === "PUBLISHED") {
      return { success: false, error: "이미 발행 완료된 항목입니다." };
    }
    if (item.status === "REJECTED") {
      return { success: false, error: "관리자에 의해 반려(REJECTED)된 항목은 발행할 수 없습니다." };
    }
    if (item.status === "FAILED") {
      return { success: false, error: "최대 재시도 초과로 실패(FAILED)한 항목입니다. 명시적 재처리 절차가 필요합니다." };
    }

    // 3. 동시 실행 방지 락 및 Stale Lock(10분) 검사
    const STALE_LOCK_TIMEOUT_MS = 10 * 60 * 1000; // 10분
    if (item.status === "PROCESSING") {
      const startedAt = item.processingStartedAt ? new Date(item.processingStartedAt).getTime() : 0;
      const elapsed = Date.now() - startedAt;
      if (elapsed < STALE_LOCK_TIMEOUT_MS) {
        return { success: false, error: "현재 다른 프로세스에서 처리 중(PROCESSING)입니다." };
      }
      console.warn(`[Queue Stale Lock] ID '${queueId}' 항목의 PROCESSING 락(${Math.round(elapsed / 1000)}초 경과)을 복구하여 재시도합니다.`);
    }

    // 4. 원자적 PROCESSING 락 획득 및 상태 즉시 영구 저장
    item.status = "PROCESSING";
    item.processingStartedAt = new Date().toISOString();
    items[targetIdx] = item;
    fs.writeFileSync(this.queueFilePath, JSON.stringify(items, null, 2), "utf-8");

    try {
      const article = item.payload;
      const db = getDatabase;

      // 5. 멱등성 검사 및 응답 유실 복구 (Idempotency Check)
      const existingRow = db
        .prepare("SELECT id, title, slug, createdAt FROM articles WHERE slug = ?")
        .get(article.slug) as { id: number; title: string; slug: string; createdAt: string } | undefined;

      if (existingRow) {
        // 동일 기사인지 검증 (제목 일치 여부)
        if (existingRow.title === article.headline) {
          // 응답 유실 직후 재시도 상황: 중복 INSERT 없이 기존 기사 ID로 PUBLISHED 상태 복구
          item.status = "PUBLISHED";
          item.publishedAt = existingRow.createdAt || new Date().toISOString();
          delete item.error;
          items[targetIdx] = item;
          fs.writeFileSync(this.queueFilePath, JSON.stringify(items, null, 2), "utf-8");

          this.addLog({
            runId: `recovery_publish_${Date.now()}`,
            step: 7,
            stepName: "IDEMPOTENT_RECOVERY",
            level: "INFO",
            message: `응답 유실 대기열 기사 정상 복구 동기화: "${article.headline}" (DB ID: ${existingRow.id}, Slug: ${existingRow.slug})`,
            details: { articleId: existingRow.id, slug: existingRow.slug },
            timestamp: new Date().toISOString(),
          });

          return { success: true, articleId: existingRow.id, recovered: true };
        } else {
          // 슬러그는 같은데 내용이 다른 별개 기사인 경우 (영구적 slug 충돌 오류)
          throw new Error(`SLUG_COLLISION_DIFFERENT_CONTENT: 슬러그 '${article.slug}'가 다른 기사에 의해 이미 사용 중입니다.`);
        }
      }

      // 6. 실제 기사 등록 직전 긴급 중지 2차 검사
      if (isPublishingPaused()) {
        item.status = "PENDING"; // 안전하게 롤백
        items[targetIdx] = item;
        fs.writeFileSync(this.queueFilePath, JSON.stringify(items, null, 2), "utf-8");
        return {
          success: false,
          error: "전역 긴급 중지 상태(PUBLISHING_PAUSED)로 인해 기사 생성이 취소되었습니다.",
        };
      }

      const coverImage = getCategoryCoverImage(article.category, article.slug, article.headline);
      const stock = getStockImage(
        undefined,
        article.headline,
        article.category,
        article.finalMarkdownContent,
        undefined,
        article.slug
      );

      const created = await createArticleAsync({
        title: article.headline,
        slug: article.slug,
        content: article.finalMarkdownContent,
        summary: article.metaDescription,
        category: article.category,
        metaTitle: article.headline,
        metaDescription: article.metaDescription,
        thumbnailUrl: coverImage,
        sourceUrl: null,
        ctaType: "general",
        highlightBadge: article.canonicalKeyword,
        card_title: article.headline,
        imageTheme: stock.theme,
      });

      // 8. 큐 상태를 PUBLISHED로 갱신
      item.status = "PUBLISHED";
      item.publishedAt = new Date().toISOString();
      delete item.error;
      items[targetIdx] = item;
      fs.writeFileSync(this.queueFilePath, JSON.stringify(items, null, 2), "utf-8");

      // Neon PostgreSQL 대기열 상태 영속 갱신
      if (isNeonConfigured()) {
        const sql = getNeonSql();
        if (sql) {
          try {
            await sql`
              UPDATE publish_queue SET
                status = 'PUBLISHED',
                published_at = ${item.publishedAt},
                last_error = NULL
              WHERE id = ${queueId}
            `;
          } catch (e) {
            console.warn("[Neon DB] 큐 PUBLISHED 상태 동기화 경고:", e);
          }
        }
      }

      // 파이프라인 로그 및 작업 상태 갱신
      this.addLog({
        runId: `manual_publish_${Date.now()}`,
        step: 7,
        stepName: "MANUAL_PUBLISH",
        level: "SUCCESS",
        message: `파이프라인 기사 정식 발행 완료: "${article.headline}" (ID: ${created.id}, Slug: ${created.slug})`,
        details: { articleId: created.id, slug: created.slug },
        timestamp: new Date().toISOString(),
      });

      return { success: true, articleId: created.id };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      item.error = errorMsg;
      item.attempts = (item.attempts || 0) + 1;

      // 오류 유형 분류: 영구적 오류 vs 일시적 오류
      const isPermanentError =
        errorMsg.includes("SLUG_COLLISION") ||
        errorMsg.includes("NOT NULL constraint") ||
        errorMsg.includes("CHECK constraint") ||
        errorMsg.includes("품질 기준 미달");

      if (isPermanentError || item.attempts >= 3) {
        item.status = "FAILED";
        item.failedAt = new Date().toISOString();
        console.error(`[Queue Item FAILED] ID '${queueId}' (시도: ${item.attempts}회, 원인: ${errorMsg})`);
      } else {
        // 재시도 가능한 일시적 오류인 경우 PENDING으로 롤백하여 재시도 허용
        item.status = "PENDING";
      }

      items[targetIdx] = item;
      fs.writeFileSync(this.queueFilePath, JSON.stringify(items, null, 2), "utf-8");
      return { success: false, error: errorMsg };
    }
  }

  /** Neon-only atomic claim and publish path for Vercel; never writes a local queue file. */
  private async publishQueueItemNeon(queueId: string): Promise<{ success: boolean; articleId?: number; error?: string; recovered?: boolean }> {
    const sql = getNeonSql();
    if (!sql) return { success: false, error: "NEON_REQUIRED" };
    if (await isPublishingPausedAsync()) return { success: false, error: "PUBLISHING_PAUSED" };
    const claimed = await sql`
      UPDATE publish_queue SET status = 'PROCESSING', processing_started_at = CURRENT_TIMESTAMP
      WHERE id = ${queueId} AND (
        status = 'PENDING' OR
        (status = 'PROCESSING' AND processing_started_at < CURRENT_TIMESTAMP - INTERVAL '10 minutes')
      ) RETURNING payload
    `;
    if (!claimed.length) return { success: false, error: "QUEUE_NOT_CLAIMABLE" };
    const payload = (typeof claimed[0].payload === "string" ? JSON.parse(claimed[0].payload) : claimed[0].payload) as PublishQueueItem["payload"];
    let publishSlotReserved = false;
    let articleCreated = false;
    try {
      if (await isPublishingPausedAsync()) throw new Error("PUBLISHING_PAUSED");
      const existing = await sql`SELECT id, title FROM articles WHERE slug = ${payload.slug} LIMIT 1`;
      if (existing.length) {
        if (existing[0].title !== payload.headline) throw new Error("SLUG_COLLISION_DIFFERENT_CONTENT");
        await sql`UPDATE publish_queue SET status = 'PUBLISHED', published_at = CURRENT_TIMESTAMP, last_error = NULL WHERE id = ${queueId}`;
        return { success: true, articleId: Number(existing[0].id), recovered: true };
      }
      publishSlotReserved = await reserveDailyPublishSlot();
      if (!publishSlotReserved) {
        await sql`UPDATE publish_queue SET status = 'PENDING', processing_started_at = NULL, last_error = 'DAILY_PUBLISH_LIMIT_REACHED' WHERE id = ${queueId}`;
        return { success: false, error: "DAILY_PUBLISH_LIMIT_REACHED" };
      }
      const coverImage = getCategoryCoverImage(payload.category, payload.slug, payload.headline);
      const stock = getStockImage(undefined, payload.headline, payload.category, payload.finalMarkdownContent, undefined, payload.slug);
      const created = await createArticleAsync({
        title: payload.headline, slug: payload.slug, content: payload.finalMarkdownContent,
        summary: payload.metaDescription, category: payload.category,
        metaTitle: payload.headline, metaDescription: payload.metaDescription,
        thumbnailUrl: coverImage, sourceUrl: null, ctaType: "general",
        highlightBadge: payload.canonicalKeyword, card_title: payload.headline, imageTheme: stock.theme,
      });
      articleCreated = true;
      await sql`UPDATE publish_queue SET status = 'PUBLISHED', published_at = CURRENT_TIMESTAMP, last_error = NULL WHERE id = ${queueId}`;
      return { success: true, articleId: created.id };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (publishSlotReserved && !articleCreated) await releaseDailyPublishSlot();
      const failed = /SLUG_COLLISION|PUBLISHING_PAUSED|품질 기준 미달/.test(message);
      await sql`
        UPDATE publish_queue SET status = ${failed ? "FAILED" : "PENDING"}, attempts = attempts + 1,
          last_error = ${message}, processing_started_at = NULL
        WHERE id = ${queueId}
      `;
      return { success: false, error: message };
    }
  }

  /**
   * 관리자 대기열 반려(REJECT) 기능
   */
  public rejectQueueItem(queueId: string, reason: string): { success: boolean; error?: string } {
    if (!isPublishingEnabled()) {
      return { success: false, error: "PUBLISHING_DISABLED: queue writes are disabled in read-only mode." };
    }

    const items = this.getQueueItems();
    const targetIdx = items.findIndex((i) => i.id === queueId);
    if (targetIdx === -1) {
      return { success: false, error: "큐 항목을 찾을 수 없습니다." };
    }

    const item = items[targetIdx];
    if (item.status === "PUBLISHED") {
      return { success: false, error: "이미 정식 발행된 기사는 대기열에서 반려할 수 없습니다." };
    }

    const rejectionReason = reason || "관리자에 의해 대기열에서 반려됨";
    item.status = "REJECTED";
    item.rejectedAt = new Date().toISOString();
    item.rejectionReason = rejectionReason;
    items[targetIdx] = item;
    fs.writeFileSync(this.queueFilePath, JSON.stringify(items, null, 2), "utf-8");

    // Neon PostgreSQL 영속 갱신
    if (isNeonConfigured()) {
      const sql = getNeonSql();
      if (sql) {
        sql`
          UPDATE publish_queue SET
            status = 'REJECTED',
            rejected_at = CURRENT_TIMESTAMP,
            rejection_reason = ${rejectionReason}
          WHERE id = ${queueId}
        `.catch((e) => console.warn("[Neon DB] 큐 REJECTED 상태 동기화 경고:", e));
      }
    }

    // 거절 아카이브에도 영구 기록
    this.saveRejectedArticle(
      {
        id: `rej_q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        keyword: item.payload.canonicalKeyword || item.payload.headline,
        category: item.payload.category,
        reason: rejectionReason,
        feedback: [rejectionReason],
        score: item.payload.seoScore || 0,
        rejectedAt: item.rejectedAt,
      },
      `admin_reject_${Date.now()}`
    );

    this.addLog({
      runId: `admin_reject_${Date.now()}`,
      step: 7,
      stepName: "ADMIN_REJECT",
      level: "WARN",
      message: `관리자가 대기열 기사를 반려 처리함: "${item.payload.headline}" (사유: ${rejectionReason})`,
      details: { queueId, reason: rejectionReason },
      timestamp: new Date().toISOString(),
    });

    return { success: true };
  }

  public async rejectQueueItemAsync(queueId: string, reason: string): Promise<{ success: boolean; error?: string }> {
    if (!isPublishingEnabled()) return { success: false, error: "PUBLISHING_DISABLED" };
    const sql = isNeonConfigured() ? getNeonSql() : null;
    if (!sql) return this.rejectQueueItem(queueId, reason);
    const rejectionReason = reason || "관리자에 의해 대기열에서 반려됨";
    const rows = await sql`
      UPDATE publish_queue SET status = 'REJECTED', rejected_at = CURRENT_TIMESTAMP, rejection_reason = ${rejectionReason}
      WHERE id = ${queueId} AND status <> 'PUBLISHED' RETURNING payload
    `;
    if (!rows.length) return { success: false, error: "큐 항목을 찾을 수 없거나 이미 발행되었습니다." };
    const payload = (typeof rows[0].payload === "string" ? JSON.parse(rows[0].payload) : rows[0].payload) as PublishQueueItem["payload"];
    const runId = `admin_reject_${Date.now()}`;
    this.saveRejectedArticle({
      id: `rej_q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      keyword: payload.canonicalKeyword || payload.headline,
      category: payload.category,
      reason: rejectionReason,
      feedback: [rejectionReason],
      score: payload.seoScore || 0,
      rejectedAt: new Date().toISOString(),
    }, runId);
    this.addLog({ runId, step: 7, stepName: "ADMIN_REJECT", level: "WARN", message: `관리자가 대기열 기사를 반려 처리함: "${payload.headline}"`, details: { queueId, reason: rejectionReason }, timestamp: new Date().toISOString() });
    await this.flushPersistence();
    return { success: true };
  }

  /**
   * 장시간 잔존한 stale PROCESSING 항목 자동 복구
   */
  public recoverStaleProcessingItems(timeoutMs: number = 10 * 60 * 1000): {
    recoveredCount: number;
    details: Array<{ id: string; action: string }>;
  } {
    const items = this.getQueueItems();
    const now = Date.now();
    let recoveredCount = 0;
    const details: Array<{ id: string; action: string }> = [];

    const db = getDatabase;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.status !== "PROCESSING") continue;

      const startedAt = item.processingStartedAt ? new Date(item.processingStartedAt).getTime() : 0;
      if (now - startedAt < timeoutMs) continue;

      // 10분 초과: 실제 DB에 발행 완료되었는지 확인
      const existing = db
        .prepare("SELECT id FROM articles WHERE slug = ?")
        .get(item.payload.slug) as { id: number } | undefined;

      if (existing) {
        item.status = "PUBLISHED";
        item.publishedAt = item.publishedAt || new Date().toISOString();
        details.push({ id: item.id, action: "RECOVERED_TO_PUBLISHED" });
      } else {
        item.status = "PENDING";
        details.push({ id: item.id, action: "ROLLED_BACK_TO_PENDING" });
      }
      recoveredCount++;
    }

    if (recoveredCount > 0) {
      fs.writeFileSync(this.queueFilePath, JSON.stringify(items, null, 2), "utf-8");
      console.log(`[Stale Lock Recovery] ${recoveredCount}개 stale PROCESSING 항목 복구 완료:`, details);
    }

    return { recoveredCount, details };
  }

  // ==========================================
  // 6. 관리자 화면 12대 필수 지표 집계
  // ==========================================
  public getDashboardStats(): DashboardStats {
    const db = getDatabase;

    // 1. 오늘 발견한 키워드 수
    const today = new Date().toISOString().slice(0, 10);
    const todayStmt = db.prepare(
      "SELECT COUNT(*) as count FROM pipeline_keywords WHERE discoveredAt >= ?"
    );
    const todayDiscoveredKeywords = (todayStmt.get(`${today} 00:00:00`) as { count: number }).count;

    // 2. 평가 완료 키워드 수
    const evaluatedStmt = db.prepare(
      "SELECT COUNT(*) as count FROM pipeline_keywords WHERE status = 'EVALUATED' OR grade IS NOT NULL"
    );
    const evaluatedKeywordsCount = (evaluatedStmt.get() as { count: number }).count;

    // 3. S급 키워드
    const sGradeStmt = db.prepare("SELECT COUNT(*) as count FROM pipeline_keywords WHERE grade = 'S'");
    const gradeSCount = (sGradeStmt.get() as { count: number }).count;

    // 4. A급 키워드
    const aGradeStmt = db.prepare("SELECT COUNT(*) as count FROM pipeline_keywords WHERE grade = 'A'");
    const gradeACount = (aGradeStmt.get() as { count: number }).count;

    // 5. 트렌드 키워드
    const trendStmt = db.prepare("SELECT COUNT(*) as count FROM pipeline_keywords WHERE grade = 'TREND'");
    const trendKeywordsCount = (trendStmt.get() as { count: number }).count;

    // 6. 작성 대기 콘텐츠
    const pendingWritingStmt = db.prepare(
      "SELECT COUNT(*) as count FROM pipeline_content_tasks WHERE status = 'PENDING_WRITING'"
    );
    const pendingWritingCount = (pendingWritingStmt.get() as { count: number }).count;

    // 7. 검수 완료 콘텐츠
    const reviewedStmt = db.prepare(
      "SELECT COUNT(*) as count FROM pipeline_content_tasks WHERE status = 'REVIEWED' OR status = 'QUEUED'"
    );
    const reviewedCount = (reviewedStmt.get() as { count: number }).count;

    // 8. 수정 필요 콘텐츠 (REVISE)
    const reviseStmt = db.prepare(
      "SELECT COUNT(*) as count FROM pipeline_content_tasks WHERE status = 'REVISE'"
    );
    const reviseCount = (reviseStmt.get() as { count: number }).count;

    // 9. 발행 대기 콘텐츠 (큐에서 PENDING)
    const queueItems = this.getQueueItems();
    const publishQueuePendingCount = queueItems.filter((i) => i.status === "PENDING").length;

    // 10. 발행 완료 콘텐츠 (DB의 실제 발행된 articles 수)
    const articlesCountStmt = db.prepare("SELECT COUNT(*) as count FROM articles");
    const publishedCount = (articlesCountStmt.get() as { count: number }).count;

    // 11. 실패한 작업
    const failedStmt = db.prepare(
      "SELECT COUNT(*) as count FROM pipeline_runs WHERE status = 'FAILED'"
    );
    const failedTasksCount = (failedStmt.get() as { count: number }).count;

    // 12. API 오류
    const apiErrStmt = db.prepare("SELECT COUNT(*) as count FROM pipeline_api_errors");
    const apiErrorsCount = (apiErrStmt.get() as { count: number }).count;

    return {
      todayDiscoveredKeywords,
      evaluatedKeywordsCount,
      gradeSCount,
      gradeACount,
      trendKeywordsCount,
      pendingWritingCount,
      reviewedCount,
      reviseCount,
      publishQueuePendingCount,
      publishedCount,
      failedTasksCount,
      apiErrorsCount,
      lastUpdated: new Date().toISOString(),
    };
  }

  public async getDashboardStatsAsync(): Promise<DashboardStats> {
    const sql = isNeonConfigured() ? getNeonSql() : null;
    if (!sql) return this.getDashboardStats();
    const [todayKeywords, evaluated, gradeS, gradeA, trend, pendingWriting, reviewed, revise, queue, published, failed, apiErrors] = await Promise.all([
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_keywords WHERE discovered_at >= (date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Seoul') AT TIME ZONE 'Asia/Seoul')`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_keywords WHERE status = 'EVALUATED' OR grade IS NOT NULL`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_keywords WHERE grade = 'S'`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_keywords WHERE grade = 'A'`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_keywords WHERE grade = 'TREND'`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_content_tasks WHERE status = 'PENDING_WRITING'`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_content_tasks WHERE status IN ('REVIEWED','QUEUED')`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_content_tasks WHERE status = 'REVISE'`,
      sql`SELECT COUNT(*)::integer AS count FROM publish_queue WHERE status = 'PENDING'`,
      sql`SELECT COUNT(*)::integer AS count FROM articles WHERE status = 'PUBLISHED'`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_runs WHERE status = 'FAILED'`,
      sql`SELECT COUNT(*)::integer AS count FROM pipeline_api_errors`,
    ]);
    const value = (rows: Array<Record<string, unknown>>) => Number(rows[0]?.count || 0);
    return {
      todayDiscoveredKeywords: value(todayKeywords), evaluatedKeywordsCount: value(evaluated),
      gradeSCount: value(gradeS), gradeACount: value(gradeA), trendKeywordsCount: value(trend),
      pendingWritingCount: value(pendingWriting), reviewedCount: value(reviewed), reviseCount: value(revise),
      publishQueuePendingCount: value(queue), publishedCount: value(published), failedTasksCount: value(failed),
      apiErrorsCount: value(apiErrors), lastUpdated: new Date().toISOString(),
    };
  }

  // ==========================================
  // 7. 상세 데이터 목록 조회 (대시보드 뷰용)
  // ==========================================
  public getAllKeywords(limit = 100): Array<{
    id: string;
    keyword: string;
    category: string;
    source: string;
    searchIntent: string;
    trendScore: number;
    searchVolume: number | null;
    isSearchVolumeEstimate: boolean;
    cpc: number | null;
    isCpcEstimate: boolean;
    grade: string | null;
    score: number | null;
    status: string;
    discoveredAt: string;
  }> {
    const db = getDatabase;
    const stmt = db.prepare(`
      SELECT id, keyword, category, source, searchIntent, trendScore,
             searchVolume, isSearchVolumeEstimate, cpc, isCpcEstimate,
             grade, score, status, discoveredAt
      FROM pipeline_keywords
      ORDER BY discoveredAt DESC
      LIMIT ?
    `);
    const rows = stmt.all(limit) as Array<{
      id: string;
      keyword: string;
      category: string;
      source: string;
      searchIntent: string;
      trendScore: number;
      searchVolume: number | null;
      isSearchVolumeEstimate: number;
      cpc: number | null;
      isCpcEstimate: number;
      grade: string | null;
      score: number | null;
      status: string;
      discoveredAt: string;
    }>;

    return rows.map((r) => ({
      ...r,
      isSearchVolumeEstimate: Boolean(r.isSearchVolumeEstimate),
      isCpcEstimate: Boolean(r.isCpcEstimate),
    }));
  }

  public getRejectedList(limit = 50): RejectedArticleRecord[] {
    const db = getDatabase;
    const stmt = db.prepare(`
      SELECT id, keyword, category, reason, feedbackJson, score, rejectedAt
      FROM pipeline_rejected
      ORDER BY rejectedAt DESC
      LIMIT ?
    `);
    const rows = stmt.all(limit) as Array<{
      id: string;
      keyword: string;
      category: string;
      reason: string;
      feedbackJson: string | null;
      score: number;
      rejectedAt: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      keyword: r.keyword,
      category: r.category,
      reason: r.reason,
      feedback: r.feedbackJson ? JSON.parse(r.feedbackJson) : [],
      score: r.score,
      rejectedAt: r.rejectedAt,
    }));
  }

  public getApiErrors(limit = 50): Array<{
    id: string;
    runId: string | null;
    endpoint: string;
    errorMessage: string;
    requestData: unknown;
    timestamp: string;
  }> {
    const db = getDatabase;
    const stmt = db.prepare(`
      SELECT id, runId, endpoint, errorMessage, requestData, timestamp
      FROM pipeline_api_errors
      ORDER BY timestamp DESC
      LIMIT ?
    `);
    const rows = stmt.all(limit) as Array<{
      id: string;
      runId: string | null;
      endpoint: string;
      errorMessage: string;
      requestData: string | null;
      timestamp: string;
    }>;

    return rows.map((r) => ({
      ...r,
      requestData: r.requestData ? JSON.parse(r.requestData) : null,
    }));
  }

  public getFailedRuns(limit = 20): Array<{
    id: string;
    status: string;
    durationMs: number | null;
    error: string | null;
    createdAt: string;
  }> {
    const db = getDatabase;
    const stmt = db.prepare(`
      SELECT id, status, durationMs, error, createdAt
      FROM pipeline_runs
      WHERE status = 'FAILED'
      ORDER BY createdAt DESC
      LIMIT ?
    `);
    return stmt.all(limit) as Array<{
      id: string;
      status: string;
      durationMs: number | null;
      error: string | null;
      createdAt: string;
    }>;
  }
}

export const pipelineStore = PipelineStore.getInstance();
