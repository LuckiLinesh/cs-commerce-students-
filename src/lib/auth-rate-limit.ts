import type { NextRequest } from "next/server";
import { createSupabaseAdminClient } from "./supabase-server";
import { apiJson, logAuthEvent } from "./api";

/** Caller IP as seen by the platform proxy. Used only as a rate-limit key. */
export function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || request.headers.get("cf-connecting-ip")?.trim() || "unknown";
}

export interface AttemptResult {
  allowed: boolean;
  retryAfter: number;
}

/** Counts one attempt for `action` + `key` inside a fixed window, through the
 *  consume_auth_attempt Postgres function (service role only). If the limiter
 *  itself is unreachable the attempt is allowed so accounts never lock out. */
export async function consumeAttempt(action: string, key: string, limit: number, windowSeconds: number): Promise<AttemptResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { allowed: true, retryAfter: 0 };
  try {
    const { data, error } = await admin.rpc("consume_auth_attempt", {
      p_action: action,
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      logAuthEvent({ event: "rate_limit_error", action, reason: error.code || error.message });
      return { allowed: true, retryAfter: 0 };
    }
    const row = (Array.isArray(data) ? data[0] : data) as { allowed?: unknown; retry_after?: unknown } | null;
    if (!row || typeof row.allowed !== "boolean") return { allowed: true, retryAfter: 0 };
    return { allowed: row.allowed, retryAfter: Number(row.retry_after) || windowSeconds };
  } catch (err) {
    logAuthEvent({ event: "rate_limit_exception", action, reason: err instanceof Error ? err.message : String(err) });
    return { allowed: true, retryAfter: 0 };
  }
}

/** 429 with a plain message and Retry-After header. */
export function tooMany(message: string, retryAfterSeconds: number) {
  return apiJson({ error: message }, 429, { "retry-after": String(Math.max(1, Math.ceil(retryAfterSeconds))) });
}

export function waitMessage(prefix: string, retryAfterSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `${prefix} Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}
