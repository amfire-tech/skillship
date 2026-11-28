/*
 * File:    frontend/src/lib/apiError.ts
 * Purpose: Turn a failed API response into a toast message that says what went
 *          wrong, plus a "ref" id that matches the backend and ai-service logs.
 * Owner:   Navanish
 */

type ErrorBody = Record<string, unknown> | null;

function firstMessage(body: ErrorBody): string | null {
  if (!body) return null;
  for (const key of ["detail", "message", "non_field_errors"]) {
    const v = body[key];
    if (typeof v === "string" && v) return v;
    if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  }
  // DRF field errors: {"count": ["Ensure this value is less than or equal to 20."]}
  for (const [field, v] of Object.entries(body)) {
    if (Array.isArray(v) && typeof v[0] === "string") return `${field}: ${v[0]}`;
  }
  return null;
}

export async function apiErrorMessage(res: Response, fallback: string): Promise<string> {
  let body: ErrorBody = null;
  try {
    body = (await res.clone().json()) as ErrorBody;
  } catch {
    // Not JSON — e.g. nginx's HTML 502/504 page when the backend is down or too slow.
  }
  const requestId = res.headers.get("X-Request-ID") ?? (body?.request_id as string | undefined) ?? null;
  // Kept in the browser console so a screenshot or copy-paste carries the full cause.
  console.error(`[api] ${res.status} ${res.url}`, { requestId, body });

  let message = firstMessage(body);
  if (!message) {
    message = res.status >= 502
      ? `Server did not respond (${res.status}). Please try again in a minute.`
      : `${fallback} (${res.status})`;
  }
  return requestId && !message.includes(requestId) ? `${message} (ref: ${requestId})` : message;
}
