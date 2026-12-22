"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// The search palette is the only client code loaded on public notes pages, and it
// is fetched on demand: Ctrl+K (or Cmd+K) or a "cs:search" event.
const CommandPalette = dynamic(() => import("./CommandPalette"), { ssr: false });

export default function CommandPaletteLoader() {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (armed) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setArmed(true);
      }
    };
    const onOpen = () => setArmed(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("cs:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("cs:search", onOpen);
    };
  }, [armed]);

  return armed ? <CommandPalette /> : null;
}
