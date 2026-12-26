import axios from 'axios';
import { CloudflareAIError, isPermanentCloudflareError } from './aiErrors.js';

const CLOUDFLARE_API_BASE =
  'https://api.cloudflare.com/client/v4/accounts';

export const DEFAULT_TEXT_MODEL = '@cf/zai-org/glm-4.7-flash';
export const DEFAULT_IMAGE_MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
export const DEFAULT_TIMEOUT_MS = 60000;
export const MAX_RETRIES = 2;

export function isCloudflareConfigured() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  return Boolean(
    accountId &&
      apiToken &&
      accountId !== 'your_cloudflare_account_id' &&
      apiToken !== 'your_cloudflare_api_token' &&
      accountId.trim().length > 0 &&
      apiToken.trim().length > 0
  );
}

export function getConfiguredTextModel() {
  return process.env.CLOUDFLARE_TEXT_MODEL || DEFAULT_TEXT_MODEL;
}

export function getConfiguredImageModel() {
  return process.env.CLOUDFLARE_IMAGE_MODEL || DEFAULT_IMAGE_MODEL;
}

function buildHeaders(apiToken) {
  return {
    Authorization: `Bearer ${apiToken.trim()}`,
    'Content-Type': 'application/json',
  };
}

export async function callCloudflareTextAI(
  prompt,
  options = {}
) {
  const {
    requestId = `cf-text-${Date.now()}`,
    signal,
    retries = MAX_RETRIES,
    timeout = options.timeout || DEFAULT_TIMEOUT_MS,
    model = getConfiguredTextModel(),
    temperature = 0.7,
    maxTokens = 4000,
  } = options;

  if (!isCloudflareConfigured()) {
    const err = new CloudflareAIError(
      'Cloudflare Workers AI is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.',
      401,
      false,
      { requestId }
    );
    console.error(`[CF-AI][${requestId}] ${err.message}`);
    throw err;
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN.trim();
  const endpoint = `${CLOUDFLARE_API_BASE}/${accountId}/ai/run/${encodeURIComponent(model)}`;

  const requestBody = {
    prompt,
    ...(temperature !== undefined && { temperature }),
    ...(maxTokens !== undefined && { max_tokens: maxTokens }),
    ...(options.seed !== undefined && { seed: options.seed }),
  };

  console.log(
    `[CF-AI][${requestId}] Text request start | model=${model} | timeout=${timeout}ms | promptLength=${prompt.length}`
  );

  const startTime = Date.now();
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) {
      const err = new CloudflareAIError('Request was cancelled.', 504, false, { requestId, attempt });
      console.error(`[CF-AI][${requestId}] Request cancelled | attempt=${attempt}`);
      throw err;
    }

    try {
      const attemptStart = Date.now();
      const response = await axios.post(endpoint, requestBody, {
        headers: buildHeaders(apiToken),
        timeout,
        signal,
        validateStatus: () => true,
      });

      const totalDuration = Date.now() - startTime;
      const attemptDuration = Date.now() - attemptStart;
      const status = response.status;

      if (status >= 200 && status < 300) {
        const data = response.data;
        if (data?.success !== false && data?.result) {
          console.log(
            `[CF-AI][${requestId}] Text response received | duration=${totalDuration}ms | attempt=${attempt}`
          );
          return { result: data.result, status, duration: totalDuration, raw: data };
        }

        const err = new CloudflareAIError(
          'Cloudflare Workers AI returned unsuccessful response.',
          502,
          true,
          { requestId, attempt, statusCode: status, details: data }
        );
        console.error(
          `[CF-AI][${requestId}] Unsuccessful response | status=${status} | attempt=${attempt}`
        );
        lastError = err;
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw err;
      }

      const errorBody = response.data?.errors || response.data?.error || response.data;
      const { message, details } = extractCloudflareErrorMessage(status, errorBody);

      if (isPermanentCloudflareError(status)) {
        const err = new CloudflareAIError(message, status, false, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Permanent error | status=${status} | attempt=${attempt} | ${message}`);
        throw err;
      }

      if (status === 429) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[CF-AI][${requestId}] Rate limited (429) | retrying in ${delay}ms | attempt=${attempt} | duration=${attemptDuration}ms`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new CloudflareAIError(message, status, true, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Rate limit exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      if (status >= 500) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[CF-AI][${requestId}] Server error (${status}) | retrying in ${delay}ms | attempt=${attempt} | duration=${attemptDuration}ms`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new CloudflareAIError(message, 503, true, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Server error exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      const err = new CloudflareAIError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
      console.error(`[CF-AI][${requestId}] API error | status=${status} | attempt=${attempt} | ${message}`);
      throw err;
    } catch (error) {
      lastError = error;

      if (signal?.aborted) {
        const err = new CloudflareAIError('Request was cancelled.', 504, false, { requestId, attempt });
        console.error(`[CF-AI][${requestId}] Request cancelled in catch | attempt=${attempt}`);
        throw err;
      }

      if (error instanceof CloudflareAIError) {
        throw error;
      }

      if (error.isAxiosError || (error.response && error.config)) {
        const status = error.response?.status;
        const errorBody = error.response?.data;
        const { message, details } = extractCloudflareErrorMessage(status, errorBody);

        if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
          const err = new CloudflareAIError(
            'Cloudflare Workers AI request timed out.',
            504,
            true,
            { requestId, attempt, code: error.code }
          );
          console.error(
            `[CF-AI][${requestId}] Request timed out | code=${error.code} | attempt=${attempt} | duration=${attemptDuration || 0}ms`
          );
          throw err;
        }

        if (isPermanentCloudflareError(status)) {
          const err = new CloudflareAIError(message, status, false, { requestId, attempt, statusCode: status, details });
          console.error(`[CF-AI][${requestId}] Permanent error | status=${status} | attempt=${attempt}`);
          throw err;
        }

        const err = new CloudflareAIError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Axios error | status=${status} | attempt=${attempt} | ${message}`);
        throw err;
      }

      console.error(`[CF-AI][${requestId}] Unexpected error | attempt=${attempt} | ${error.message}`);
      throw error;
    }
  }

  const totalDuration = Date.now() - startTime;
  console.error(`[CF-AI][${requestId}] All retries exhausted | totalDuration=${totalDuration}ms`);
  throw lastError || new CloudflareAIError('Cloudflare Workers AI text request failed.', 502, true, { requestId });
}

export async function callCloudflareImageAI(
  prompt,
  options = {}
) {
  const {
    requestId = `cf-image-${Date.now()}`,
    signal,
    retries = MAX_RETRIES,
    timeout = options.timeout || 120000,
    model = getConfiguredImageModel(),
    steps = 4,
    seed,
  } = options;

  if (!isCloudflareConfigured()) {
    const err = new CloudflareAIError(
      'Cloudflare Workers AI is not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.',
      401,
      false,
      { requestId }
    );
    console.error(`[CF-AI][${requestId}] ${err.message}`);
    throw err;
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN.trim();
  const endpoint = `${CLOUDFLARE_API_BASE}/${accountId}/ai/run/${encodeURIComponent(model)}`;

  const requestBody = {
    prompt,
    ...(steps !== undefined && { steps }),
    ...(seed !== undefined && { seed }),
  };

  console.log(
    `[CF-AI][${requestId}] Image request start | model=${model} | timeout=${timeout}ms | promptLength=${prompt.length}`
  );

  const startTime = Date.now();
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) {
      const err = new CloudflareAIError('Request was cancelled.', 504, false, { requestId, attempt });
      console.error(`[CF-AI][${requestId}] Image request cancelled | attempt=${attempt}`);
      throw err;
    }

    try {
      const attemptStart = Date.now();
      const response = await axios.post(endpoint, requestBody, {
        headers: buildHeaders(apiToken),
        responseType: 'arraybuffer',
        timeout,
        signal,
        validateStatus: () => true,
      });

      const totalDuration = Date.now() - startTime;
      const attemptDuration = Date.now() - attemptStart;
      const status = response.status;
      const contentType = String(response.headers['content-type'] || '').toLowerCase();
      const rawBuffer = Buffer.from(response.data || '');

      if (status >= 200 && status < 300) {
        if (contentType.startsWith('image/')) {
          console.log(
            `[CF-AI][${requestId}] Image response received | duration=${totalDuration}ms | attempt=${attempt} | contentType=${contentType} | bytes=${rawBuffer.length}`
          );
          return {
            imageBuffer: rawBuffer,
            contentType,
            status,
            duration: totalDuration,
            model,
          };
        }

        if (contentType.includes('application/json')) {
          let parsed;
          try {
            parsed = JSON.parse(rawBuffer.toString('utf8'));
          } catch {
            throw new CloudflareAIError(
              'Cloudflare Workers AI returned malformed JSON response for image.',
              502,
              true,
              { requestId, attempt }
            );
          }

          if (!parsed?.success || (Array.isArray(parsed.errors) && parsed.errors.length > 0)) {
            const cfMsg = parsed?.errors?.[0]?.message || 'Cloudflare Workers AI reported image generation failure.';
            const err = new CloudflareAIError(cfMsg, 502, true, { requestId, attempt, details: parsed.errors });
            console.error(`[CF-AI][${requestId}] Image generation failure | attempt=${attempt} | ${cfMsg}`);
            lastError = err;
            if (attempt < retries) {
              const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
              await new Promise((resolve) => setTimeout(resolve, delay));
              continue;
            }
            throw err;
          }

          const base64Image = parsed?.result?.image;
          if (typeof base64Image !== 'string' || !base64Image.trim()) {
            throw new CloudflareAIError(
              'Cloudflare Workers AI JSON response did not contain image data.',
              502,
              true,
              { requestId, attempt }
            );
          }

          const strippedBase64 = base64Image.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
          const imageBuffer = Buffer.from(strippedBase64, 'base64');

          console.log(
            `[CF-AI][${requestId}] Image response (base64) received | duration=${totalDuration}ms | attempt=${attempt} | bytes=${imageBuffer.length}`
          );
          return {
            imageBuffer,
            contentType: 'image/png',
            status,
            duration: totalDuration,
            model,
          };
        }

        throw new CloudflareAIError(
          `Cloudflare returned unexpected Content-Type "${contentType || 'none'}" for image generation.`,
          502,
          true,
          { requestId, attempt }
        );
      }

      const errorBody = response.data?.errors || response.data?.error || response.data;
      const { message, details } = extractCloudflareErrorMessage(status, errorBody);

      if (isPermanentCloudflareError(status)) {
        const err = new CloudflareAIError(message, status, false, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Permanent image error | status=${status} | attempt=${attempt}`);
        throw err;
      }

      if (status === 429) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[CF-AI][${requestId}] Image rate limited (429) | retrying in ${delay}ms | attempt=${attempt}`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new CloudflareAIError(message, status, true, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Image rate limit exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      if (status >= 500) {
        if (attempt < retries) {
          const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
          console.warn(
            `[CF-AI][${requestId}] Image server error (${status}) | retrying in ${delay}ms | attempt=${attempt}`
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        const err = new CloudflareAIError(message, 503, true, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Image server error exhausted | status=${status} | attempts=${attempt + 1}`);
        throw err;
      }

      const err = new CloudflareAIError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
      console.error(`[CF-AI][${requestId}] Image API error | status=${status} | attempt=${attempt} | ${message}`);
      throw err;
    } catch (error) {
      lastError = error;

      if (signal?.aborted) {
        const err = new CloudflareAIError('Request was cancelled.', 504, false, { requestId, attempt });
        console.error(`[CF-AI][${requestId}] Image request cancelled in catch | attempt=${attempt}`);
        throw err;
      }

      if (error instanceof CloudflareAIError) {
        throw error;
      }

      if (error.response && error.config) {
        const status = error.response?.status;
        const errorBody = error.response?.data;
        const { message, details } = extractCloudflareErrorMessage(status, errorBody);

        if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
          const err = new CloudflareAIError(
            'Cloudflare Workers AI image request timed out.',
            504,
            true,
            { requestId, attempt, code: error.code }
          );
          console.error(
            `[CF-AI][${requestId}] Image request timed out | code=${error.code} | attempt=${attempt}`
          );
          throw err;
        }

        if (isPermanentCloudflareError(status)) {
          const err = new CloudflareAIError(message, status, false, { requestId, attempt, statusCode: status, details });
          throw err;
        }

        const err = new CloudflareAIError(message, status || 502, true, { requestId, attempt, statusCode: status, details });
        console.error(`[CF-AI][${requestId}] Image Axios error | status=${status} | attempt=${attempt} | ${message}`);
        throw err;
      }

      console.error(`[CF-AI][${requestId}] Image unexpected error | attempt=${attempt} | ${error.message}`);
      throw error;
    }
  }

  const totalDuration = Date.now() - startTime;
  console.error(`[CF-AI][${requestId}] All image retries exhausted | totalDuration=${totalDuration}ms`);
  throw lastError || new CloudflareAIError('Cloudflare Workers AI image request failed.', 502, true, { requestId });
}

function extractCloudflareErrorMessage(status, body) {
  let message = `Cloudflare Workers AI returned HTTP ${status}`;
  let details = null;

  if (body) {
    try {
      const parsed = typeof body === 'string' ? JSON.parse(body) : body;
      if (parsed?.errors?.length > 0) {
        message = parsed.errors[0].message || message;
        details = parsed.errors;
      } else if (parsed?.error?.message) {
        message = parsed.error.message;
        details = parsed.error;
      } else if (parsed?.message) {
        message = parsed.message;
        details = parsed;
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

export { extractCloudflareErrorMessage };
