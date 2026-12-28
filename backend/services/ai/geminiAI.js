import axios from 'axios';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export const DEFAULT_GEMINI_MODEL = 'gemini-1.5-flash';
export const DEFAULT_GEMINI_TIMEOUT_MS = 60000;
export const MAX_RETRIES = 2;

export function isGeminiConfigured() {
  const apiKey = process.env.GEMINI_API_KEY;
  return Boolean(apiKey && apiKey.trim().length > 0);
}

export function getConfiguredGeminiModel() {
  return process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
}

export class GeminiError extends Error {
  constructor(message, statusCode, retryable = false, details = null) {
    super(message);
    this.name = 'GeminiError';
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.details = details;
  }
}

export function isPermanentGeminiError(statusCode) {
  return statusCode === 400 || statusCode === 401 || statusCode === 403;
}

export function isRetryableGeminiError(statusCode) {
  return statusCode === 429 || (statusCode >= 500 && statusCode < 600);
}

function extractGeminiError(status, body) {
  let message = `Gemini API returned HTTP ${status}`;
  let details = null;

  if (body) {
    try {
      const parsed = typeof body === 'string' ? JSON.parse(body) : body;
      if (parsed?.error?.message) {
        message = parsed.error.message;
        details = parsed.error;
      } else if (parsed?.error) {
        details = parsed.error;
      } else if (typeof body === 'string') {
        message += `: ${body.slice(0, 500)}`;
      }
    } catch {
      if (typeof body === 'string') {
        message += `: ${body.slice(0, 500)}`;
      }
    }
  }

  return { message, details };
}

export async function callGeminiTextAI(prompt, options = {}) {
  const {
    requestId = `gemini-text-${Date.now()}`,
    signal,
    retries = MAX_RETRIES,
    timeout = options.timeout || DEFAULT_GEMINI_TIMEOUT_MS,
    model = getConfiguredGeminiModel(),
    temperature = 0.7,
    maxTokens = 4000,
  } = options;

  if (!isGeminiConfigured()) {
    const err = new GeminiError(
      'Gemini API is not configured. Set GEMINI_API_KEY environment variable.',
      401,
      false,
      { requestId },
    );
    console.error(`[Gemini][${requestId}] ${err.message}`);
    throw err;
  }

  const apiKey = process.env.GEMINI_API_KEY.trim();
  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${apiKey}`;

  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: prompt,
          },
        ],
      },
    ],
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
    },
  };

  console.log(
    `[Gemini][${requestId}] Text request start | model=${model} | timeout=${timeout}ms | promptLength=${prompt.length}`,
  );

  const startTime = Date.now();
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) {
      const err = new GeminiError('Request was cancelled.', 504, false, { requestId, attempt });
      console.error(`[Gemini][${requestId}] Request cancelled | attempt=${attempt}`);
      throw err;
    }

    try {
      const attemptStart = Date.now();
      const response = await axios.post(endpoint, requestBody, {
        headers: { 'Content-Type': 'application/json' },
        timeout,
        signal,
        validateStatus: () => true,
      });

      const totalDuration = Date.now() - startTime;
      const attemptDuration = Date.now() - attemptStart;
      const status = response.status;

      if (status >= 200 && status < 300) {
        const data = response.data;
        const text =
          data.candidates?.[0]?.content?.parts
            ?.map((part) => part.text || '')
            .join('') || null;

        if (!text) {
          const err = new GeminiError(
            'Gemini returned an empty response.',
            502,
            true,
            { requestId, attempt, statusCode: status, details: data },
          );
          console.error(
            `[Gemini][${requestId}] Empty response | duration=${totalDuration}ms | attempt=${attempt}`,
          );
          lastError = err;
          if (attempt < retries) {
            const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue;
          }
          throw err;
        }

        console.log(
          `[Gemini][${requestId}] Text response received | duration=${totalDuration}ms | attempt=${attempt} | textLength=${text.length}`,
        );
        return { result: text, status, duration: totalDuration, raw: data };
      }

      const errorBody = response.data?.error || response.data;
      const { message, details } = extractGeminiError(status, errorBody);

      if (isPermanentGeminiError(status)) {
        const err = new GeminiError(message, status, false, { requestId, attempt, statusCode: status, details });
        console.error(`[Gemini][${requestId}] Permanent error | status=${status} | attempt=${attempt} | ${message}`);
        throw err;
      }

      if (status === 429) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[Gemini][${requestId}] Rate limited (429) | retrying in ${delay}ms | attempt=${attempt} | duration=${attemptDuration}ms`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new GeminiError(message, status, true, { requestId, attempt, statusCode: status, details });
        console.error(`[Gemini][${requestId}] Rate limit exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      if (status >= 500) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[Gemini][${requestId}] Server error (${status}) | retrying in ${delay}ms | attempt=${attempt} | duration=${attemptDuration}ms`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new GeminiError(message, 503, true, { requestId, attempt, statusCode: status, details });
        console.error(`[Gemini][${requestId}] Server error exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      const err = new GeminiError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
      console.error(`[Gemini][${requestId}] API error | status=${status} | attempt=${attempt} | ${message}`);
      throw err;
    } catch (error) {
      lastError = error;

      if (signal?.aborted) {
        const err = new GeminiError('Request was cancelled.', 504, false, { requestId, attempt });
        console.error(`[Gemini][${requestId}] Request cancelled in catch | attempt=${attempt}`);
        throw err;
      }

      if (error instanceof GeminiError) {
        throw error;
      }

      if (error.response && error.config) {
        const status = error.response?.status;
        const errorBody = error.response?.data;
        const { message, details } = extractGeminiError(status, errorBody);

        if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
          const err = new GeminiError(
            'Gemini API request timed out.',
            504,
            true,
            { requestId, attempt, code: error.code },
          );
          console.error(
            `[Gemini][${requestId}] Request timed out | code=${error.code} | attempt=${attempt}`,
          );
          throw err;
        }

        if (isPermanentGeminiError(status)) {
          const err = new GeminiError(message, status, false, { requestId, attempt, statusCode: status, details });
          console.error(`[Gemini][${requestId}] Permanent error | status=${status} | attempt=${attempt}`);
          throw err;
        }

        const err = new GeminiError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
        console.error(`[Gemini][${requestId}] Axios error | status=${status} | attempt=${attempt} | ${message}`);
        throw err;
      }

      console.error(`[Gemini][${requestId}] Unexpected error | attempt=${attempt} | ${error.message}`);
      throw error;
    }
  }

  const totalDuration = Date.now() - startTime;
  console.error(`[Gemini][${requestId}] All retries exhausted | totalDuration=${totalDuration}ms`);
  throw lastError || new GeminiError('Gemini API text request failed.', 502, true, { requestId });
}
