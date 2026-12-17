/** Only same-origin absolute paths are allowed as post-auth redirect targets.
 *  Blocks protocol-relative ("//evil"), backslash tricks ("/\\evil"), and absolute URLs. */
export function safeNext(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  if (raw.includes("\n") || raw.includes("\r")) return fallback;
  return raw;
}
