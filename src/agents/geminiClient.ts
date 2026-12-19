import fs from "fs";
import path from "path";
import { reserveAiCall } from "../lib/automationSettings";

/**
 * .env.local 또는 .env 파일에서 환경변수 로드
 */
function loadEnv() {
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) return;
  const envFiles = [".env.local", ".env"];
  for (const file of envFiles) {
    const fullPath = path.join(/*turbopackIgnore: true*/ process.cwd(), file);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx !== -1) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim();
          if (!process.env[key]) {
            process.env[key] = val;
          }
        }
      }
      break;
    }
  }
}

loadEnv();

export interface GeminiRequestOptions {
  model?: string;
  temperature?: number;
  responseSchema?: Record<string, unknown>;
}

const DEFAULT_LIVE_GEMINI_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
] as const;

// Confirmed retired/404 models (as of 2026-12-19) — avoid wasting quota and latency.
const KNOWN_RETIRED_GEMINI_MODELS = new Set([
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
]);

const runtimeRetiredModels = new Set<string>();

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

export function buildGeminiCandidateModels(explicitModel?: string): string[] {
  if (explicitModel) return [explicitModel];

  const rawConfiguredModel = (process.env.GEMINI_MODEL || process.env.AI_MODEL || "")
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .trim();

  const ordered: string[] = [];
  if (
    rawConfiguredModel.startsWith("gemini-") &&
    !KNOWN_RETIRED_GEMINI_MODELS.has(rawConfiguredModel) &&
    !runtimeRetiredModels.has(rawConfiguredModel)
  ) {
    ordered.push(rawConfiguredModel);
  }

  for (const model of DEFAULT_LIVE_GEMINI_MODELS) {
    if (!runtimeRetiredModels.has(model)) {
      ordered.push(model);
    }
  }

  const deduped = Array.from(new Set(ordered));
  return deduped.length > 0 ? deduped : [...DEFAULT_LIVE_GEMINI_MODELS];
}

export async function callGemini(
  prompt: string,
  options: GeminiRequestOptions = {}
): Promise<string> {
  const apiKey = [process.env.GEMINI_API_KEY, process.env.GOOGLE_API_KEY]
    .map((value) => value?.trim().replace(/^['"]|['"]$/g, "").trim())
    .find((value): value is string => Boolean(value && !/^(your_|replace_me|changeme)/i.test(value)));
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_NOT_SET");
  }

  const candidateModels = buildGeminiCandidateModels(options.model);

  const requestBody: Record<string, unknown> = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  };

  let lastError: Error | null = null;
  let lastNon404Error: Error | null = null;
  const availableFastModels = [...candidateModels];

  // Try each live candidate once, plus one retry pass on the first surviving non-404 candidate.
  const attemptQueue: string[] = [...availableFastModels];
  let extraRetryQueued = false;

  for (let attempt = 0; attempt < attemptQueue.length; attempt++) {
    const model = attemptQueue[attempt];
    const hasMoreAttempts = attempt < attemptQueue.length - 1;
    await reserveAiCall();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(16000),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const netErr = new Error(`GEMINI_NETWORK_ERROR(${model}): ${msg}`);
      lastError = netErr;
      lastNon404Error = netErr;
      if (!extraRetryQueued && !options.model) {
        attemptQueue.push(model);
        extraRetryQueued = true;
      }
      if (attempt < attemptQueue.length - 1) {
        console.warn(`[Gemini] Model '${model}' request failed (${msg}); falling back to next attempt.`);
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw lastNon404Error ?? lastError;
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        // Do not echo provider bodies (which may contain request data); reject bad credentials without retry.
        throw new Error(`GEMINI_AUTH_ERROR_${response.status}`);
      }
      const apiErr = new Error(`GEMINI_API_ERROR_${response.status}(${model})`);
      lastError = apiErr;

      if (response.status === 404) {
        runtimeRetiredModels.add(model);
        console.warn(`[Gemini] Model '${model}' returned HTTP 404; marking unavailable and skipping.`);
        if (hasMoreAttempts) {
          continue;
        }
        throw lastNon404Error ?? lastError;
      }

      lastNon404Error = apiErr;
      if (isRetryableStatus(response.status)) {
        if (!extraRetryQueued && !options.model) {
          attemptQueue.push(model);
          extraRetryQueued = true;
        }
        if (attempt < attemptQueue.length - 1) {
          console.warn(`[Gemini] Model '${model}' returned HTTP ${response.status}; falling back to next candidate.`);
          await new Promise((resolve) => setTimeout(resolve, response.status === 429 ? 1000 : 600));
          continue;
        }
      }
      throw lastNon404Error ?? lastError;
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      const emptyErr = new Error(`Gemini API returned empty response (${model})`);
      lastError = emptyErr;
      lastNon404Error = emptyErr;
      if (hasMoreAttempts) {
        console.warn(`[Gemini] Model '${model}' returned empty response; trying next candidate.`);
        continue;
      }
      throw lastNon404Error ?? lastError;
    }

    return text;
  }

  throw lastNon404Error ?? lastError ?? new Error("GEMINI_API_ERROR_500");
}
