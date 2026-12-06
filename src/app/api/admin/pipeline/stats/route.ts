import { NextRequest, NextResponse } from "next/server";
import { pipelineStore } from "@/agents/pipelineStore";
import { getEmergencyStopStatusAsync } from "@/lib/emergencyStop";
import { verifyAdminAuth } from "@/lib/adminAuth";
import { isPublishingEnabled, isPublishingFlagEnabled } from "@/lib/publishingControl";
import {
  ensureNeonSchemaReady,
  getNeonSql,
  getPostgresConfigDiagnostic,
  isNeonConfigured,
} from "@/lib/neonDb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const auth = verifyAdminAuth(req);
    if (!auth.authorized) {
      return auth.response!;
    }

    const publishingFlagEnabled = isPublishingFlagEnabled();
    const databaseDiagnostic = getPostgresConfigDiagnostic();
    const databaseConfigured = databaseDiagnostic.configured;

    if (databaseConfigured) {
      await ensureNeonSchemaReady();
    }

    const stats = await pipelineStore.getDashboardStatsAsync();
    const queueItems = await pipelineStore.getQueueItemsAsync();
    let keywords;
    let rejectedList;
    let apiErrors;
    let failedRuns;
    let recentLogs;
    const sql = isNeonConfigured() ? getNeonSql() : null;
    if (sql) {
      const [keywordRows, rejectedRows, errorRows, runRows, logRows] = await Promise.all([
        sql`SELECT id, keyword, category, source, search_intent AS "searchIntent", trend_score AS "trendScore", search_volume AS "searchVolume", is_search_volume_estimate AS "isSearchVolumeEstimate", cpc, is_cpc_estimate AS "isCpcEstimate", grade, score, status, discovered_at AS "discoveredAt" FROM pipeline_keywords ORDER BY discovered_at DESC LIMIT 100`,
        sql`SELECT id, keyword, category, reason, feedback_json AS feedback, score, rejected_at AS "rejectedAt" FROM pipeline_rejected ORDER BY rejected_at DESC LIMIT 50`,
        sql`SELECT id, run_id AS "runId", endpoint, error_message AS "errorMessage", request_data AS "requestData", created_at AS timestamp FROM pipeline_api_errors ORDER BY created_at DESC LIMIT 50`,
        sql`SELECT id, status, duration_ms AS "durationMs", error, created_at AS "createdAt" FROM pipeline_runs WHERE status = 'FAILED' ORDER BY created_at DESC LIMIT 20`,
        sql`SELECT id, run_id AS "runId", step, step_name AS "stepName", level, message, details, created_at AS timestamp FROM pipeline_logs ORDER BY created_at DESC LIMIT 60`,
      ]);
      keywords = keywordRows.map((row) => ({ ...row, isSearchVolumeEstimate: Boolean(row.isSearchVolumeEstimate), isCpcEstimate: Boolean(row.isCpcEstimate) }));
      rejectedList = rejectedRows.map((row) => ({ ...row, feedback: typeof row.feedback === "string" ? JSON.parse(row.feedback) : row.feedback || [] }));
      apiErrors = errorRows;
      failedRuns = runRows;
      recentLogs = logRows;
    } else {
      keywords = pipelineStore.getAllKeywords(100);
      rejectedList = pipelineStore.getRejectedList(50);
      apiErrors = pipelineStore.getApiErrors(50);
      failedRuns = pipelineStore.getFailedRuns(20);
      recentLogs = pipelineStore.getRecentLogs(60);
    }
    const emergencyStop = await getEmergencyStopStatusAsync();

    return NextResponse.json({
      success: true,
      publishingEnabled: isPublishingEnabled(),
      publishingFlagEnabled,
      databaseConfigured,
      databaseDiagnostic,
      stats,
      emergencyStop,
      queueItems,
      keywords,
      rejectedList,
      apiErrors,
      failedRuns,
      recentLogs,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      {
        success: false,
        publishingEnabled: false,
        publishingFlagEnabled: isPublishingFlagEnabled(),
        databaseConfigured: isNeonConfigured(),
        databaseDiagnostic: getPostgresConfigDiagnostic(),
        error: errorMsg,
      },
      { status: 500 }
    );
  }
}
