import { NextResponse } from "next/server";

/** JSON response helper that never leaks stack traces or internal details. */
export function apiJson(data: Record<string, unknown>, status = 200, extraHeaders?: Record<string, string>) {
  return NextResponse.json(data, {
    status,
    headers: { "cache-control": "no-store", ...extraHeaders },
  });
}

export function readString(value: unknown, max = 500): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

export function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

/** Structured error log: one JSON line, identifier only, never credentials or tokens. */
export function logAuthEvent(fields: Record<string, unknown>) {
  console.error(JSON.stringify({ ts: new Date().toISOString(), level: "warn", msg: "auth", ...fields }));
}
