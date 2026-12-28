import axios from 'axios';

const OPENROUTER_API_BASE = 'https://openrouter.ai/api/v1';

export const DEFAULT_OPENROUTER_MODEL = 'openrouter/auto';
export const DEFAULT_OPENROUTER_TIMEOUT_MS = 60000;
export const MAX_RETRIES = 2;

export function isOpenRouterConfigured() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  return Boolean(apiKey && apiKey.trim().length > 0);
}

export function getConfiguredOpenRouterModel() {
  return process.env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL;
}

export class OpenRouterError extends Error {
  constructor(message, statusCode, retryable = false, details = null) {
    super(message);
    this.name = 'OpenRouterError';
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.details = details;
  }
}

export function isPermanentOpenRouterError(statusCode) {
  return statusCode === 400 || statusCode === 401 || statusCode === 403;
}

export function isRetryableOpenRouterError(statusCode) {
  return statusCode === 429 || (statusCode >= 500 && statusCode < 600);
}

function extractOpenRouterError(status, body) {
  let message = `OpenRouter API returned HTTP ${status}`;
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

export async function callOpenRouterTextAI(prompt, options = {}) {
  const {
    requestId = `openrouter-text-${Date.now()}`,
    signal,
    retries = MAX_RETRIES,
    timeout = options.timeout || DEFAULT_OPENROUTER_TIMEOUT_MS,
    model = getConfiguredOpenRouterModel(),
    temperature = 0.7,
    maxTokens = 4000,
  } = options;

  if (!isOpenRouterConfigured()) {
    const err = new OpenRouterError(
      'OpenRouter API is not configured. Set OPENROUTER_API_KEY environment variable.',
      401,
      false,
      { requestId },
    );
    console.error(`[OpenRouter][${requestId}] ${err.message}`);
    throw err;
  }

  const apiKey = process.env.OPENROUTER_API_KEY.trim();
  const endpoint = `${OPENROUTER_API_BASE}/chat/completions`;

  const requestBody = {
    model,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
    temperature,
    max_tokens: maxTokens,
  };

  console.log(
    `[OpenRouter][${requestId}] Text request start | model=${model} | timeout=${timeout}ms | promptLength=${prompt.length}`,
  );

  const startTime = Date.now();
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) {
      const err = new OpenRouterError('Request was cancelled.', 504, false, { requestId, attempt });
      console.error(`[OpenRouter][${requestId}] Request cancelled | attempt=${attempt}`);
      throw err;
    }

    try {
      const attemptStart = Date.now();
      const response = await axios.post(endpoint, requestBody, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': process.env.OPENROUTER_REFERER || 'https://growvix-production.up.railway.app',
          'X-Title': 'GrowVix',
        },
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
          data.choices?.[0]?.message?.content || null;

        if (!text) {
          const err = new OpenRouterError(
            'OpenRouter returned an empty response.',
            502,
            true,
            { requestId, attempt, statusCode: status, details: data },
          );
          console.error(
            `[OpenRouter][${requestId}] Empty response | duration=${totalDuration}ms | attempt=${attempt}`,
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
          `[OpenRouter][${requestId}] Text response received | duration=${totalDuration}ms | attempt=${attempt} | textLength=${text.length}`,
        );
        return { result: text, status, duration: totalDuration, raw: data };
      }

      const errorBody = response.data?.error || response.data;
      const { message, details } = extractOpenRouterError(status, errorBody);

      if (isPermanentOpenRouterError(status)) {
        const err = new OpenRouterError(message, status, false, { requestId, attempt, statusCode: status, details });
        console.error(`[OpenRouter][${requestId}] Permanent error | status=${status} | attempt=${attempt} | ${message}`);
        throw err;
      }

      if (status === 429) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[OpenRouter][${requestId}] Rate limited (429) | retrying in ${delay}ms | attempt=${attempt} | duration=${attemptDuration}ms`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new OpenRouterError(message, status, true, { requestId, attempt, statusCode: status, details });
        console.error(`[OpenRouter][${requestId}] Rate limit exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      if (status >= 500) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[OpenRouter][${requestId}] Server error (${status}) | retrying in ${delay}ms | attempt=${attempt} | duration=${attemptDuration}ms`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new OpenRouterError(message, 503, true, { requestId, attempt, statusCode: status, details });
        console.error(`[OpenRouter][${requestId}] Server error exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      const err = new OpenRouterError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
      console.error(`[OpenRouter][${requestId}] API error | status=${status} | attempt=${attempt} | ${message}`);
      throw err;
    } catch (error) {
      lastError = error;

      if (signal?.aborted) {
        const err = new OpenRouterError('Request was cancelled.', 504, false, { requestId, attempt });
        console.error(`[OpenRouter][${requestId}] Request cancelled in catch | attempt=${attempt}`);
        throw err;
      }

      if (error instanceof OpenRouterError) {
        throw error;
      }

      if (error.response && error.config) {
        const status = error.response?.status;
        const errorBody = error.response?.data;
        const { message, details } = extractOpenRouterError(status, errorBody);

        if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
          const err = new OpenRouterError(
            'OpenRouter API request timed out.',
            504,
            true,
            { requestId, attempt, code: error.code },
          );
          console.error(
            `[OpenRouter][${requestId}] Request timed out | code=${error.code} | attempt=${attempt}`,
          );
          throw err;
        }

        if (isPermanentOpenRouterError(status)) {
          const err = new OpenRouterError(message, status, false, { requestId, attempt, statusCode: status, details });
          console.error(`[OpenRouter][${requestId}] Permanent error | status=${status} | attempt=${attempt}`);
          throw err;
        }

        const err = new OpenRouterError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
        console.error(`[OpenRouter][${requestId}] Axios error | status=${status} | attempt=${attempt} | ${message}`);
        throw err;
      }

      console.error(`[OpenRouter][${requestId}] Unexpected error | attempt=${attempt} | ${error.message}`);
      throw error;
    }
  }

  const totalDuration = Date.now() - startTime;
  console.error(`[OpenRouter][${requestId}] All retries exhausted | totalDuration=${totalDuration}ms`);
  throw lastError || new OpenRouterError('OpenRouter API text request failed.', 502, true, { requestId });
}
