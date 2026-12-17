export type ThemeMode = "system" | "light" | "dark";
export const THEME_KEY = "cs-theme";

export function normaliseTheme(value: unknown): ThemeMode {
  if (value === "light" || value === "dark" || value === "system") return value;
  // Older profiles stored the visual name of the only theme that existed.
  if (typeof value === "string" && /midnight|navy|dark/i.test(value)) return "dark";
  return "system";
}

export function applyTheme(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", mode);
}

export function storedTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    return raw === "light" || raw === "dark" ? raw : "system";
  } catch {
    return "system";
  }
}
