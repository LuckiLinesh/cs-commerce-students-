"use client";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useStore } from "@/lib/store";
import { applyTheme, storedTheme, THEME_KEY, type ThemeMode } from "@/lib/theme";

/** Light / Dark / System switch. Saves to the device and, when signed in, to the profile. */
export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { profile, user, setProfile } = useStore();
  const [mode, setMode] = useState<ThemeMode>("system");

  useEffect(() => { setMode(storedTheme()); }, []);

  const change = (next: ThemeMode) => {
    setMode(next);
    applyTheme(next);
    try { window.localStorage.setItem(THEME_KEY, next); } catch { /* private mode */ }
    if (user) setProfile({ ...profile, theme: next });
  };

  const options: { key: ThemeMode; label: string; Icon: typeof Sun }[] = [
    { key: "light", label: "Light", Icon: Sun },
    { key: "dark", label: "Dark", Icon: Moon },
    { key: "system", label: "System", Icon: Monitor },
  ];

  return (
    <div className="segmented" role="group" aria-label="Appearance">
      {options.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={mode === key}
          aria-label={compact ? `${label} appearance` : undefined}
          title={`${label} appearance`}
          onClick={() => change(key)}
          className={compact ? "!min-w-9 !px-2" : ""}
        >
          <Icon size={15} strokeWidth={1.8} aria-hidden />
          {!compact && <span className="ml-1.5">{label}</span>}
        </button>
      ))}
    </div>
  );
}
