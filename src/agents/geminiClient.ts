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

  const rawConfiguredModel = (process.env.GEMINI_MODEL || process.env.AI_MODEL || "")
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .trim();
  const primaryModel =
    options.model ||
    (rawConfiguredModel.startsWith("gemini-") ? rawConfiguredModel : "gemini-flash-lite-latest");
  const candidateModels = options.model
    ? [options.model]
    : Array.from(
        new Set([
          primaryModel,
          "gemini-flash-lite-latest",
          "gemini-2.5-flash-lite",
          "gemini-2.5-flash",
        ])
      );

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
  const maxAttempts = candidateModels.length + 1;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const model = candidateModels[Math.min(attempt, candidateModels.length - 1)];
    const hasMoreAttempts = attempt < maxAttempts - 1;
    await reserveAiCall();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(20000),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastError = new Error(`GEMINI_NETWORK_ERROR: ${msg}`);
      if (hasMoreAttempts) {
        console.warn(`[Gemini] Model '${model}' request failed (${msg}); falling back to next attempt.`);
        await new Promise((resolve) => setTimeout(resolve, 400));
        continue;
      }
      throw lastError;
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        // Do not echo provider bodies (which may contain request data); reject bad credentials without retry.
        throw new Error(`GEMINI_AUTH_ERROR_${response.status}`);
      }
      lastError = new Error(`GEMINI_API_ERROR_${response.status}`);
      const isRetryableOrMissing =
        response.status === 404 ||
        response.status === 429 ||
        response.status === 500 ||
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504;
      if (isRetryableOrMissing && hasMoreAttempts) {
        console.warn(`[Gemini] Model '${model}' returned HTTP ${response.status}; falling back to next candidate.`);
        if (response.status !== 404) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
        continue;
      }
      throw lastError;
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
      lastError = new Error("Gemini API returned empty response");
      if (hasMoreAttempts) {
        console.warn(`[Gemini] Model '${model}' returned empty response; trying next candidate.`);
        continue;
      }
      throw lastError;
    }

    return text;
  }

  throw lastError ?? new Error("GEMINI_API_ERROR_500");
}
