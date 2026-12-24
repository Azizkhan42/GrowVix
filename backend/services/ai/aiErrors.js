export class CloudflareAIError extends Error {
  constructor(message, statusCode, retryable = false, details = null) {
    super(message);
    this.name = 'CloudflareAIError';
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.details = details;
  }
}

export function isPermanentCloudflareError(statusCode) {
  return statusCode === 400 || statusCode === 401 || statusCode === 403;
}

export function isRetryableCloudflareError(statusCode) {
  return statusCode === 429 || (statusCode >= 500 && statusCode < 600);
}

export function extractCloudflareError(status, body) {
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
