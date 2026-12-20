"use client";
import { useRef, useState } from "react";
import FileCard, { type FileCardFile } from "./FileCard";

export interface ChapterTabFile extends FileCardFile {
  description: string;
  thumb: { w: number; h: number } | null;
}

interface TabDef {
  key: string;
  slug: string;
  label: string;
  type: string | null;
}

function tabSlug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/**
 * Chapter tabs. Only Overview exists plus one tab for every file type that is
 * actually present in the chapter — no empty tabs. Overview is rendered on the
 * server first and lists every file with its download.
 */
export default function ChapterTabs({
  chapterName,
  files,
  types,
  missing,
}: {
  chapterName: string;
  files: ChapterTabFile[];
  types: string[];
  missing: string[];
}) {
  const tabs: TabDef[] = [
    { key: "overview", slug: "overview", label: "Overview", type: null },
    ...types.map((type) => ({ key: `type:${type}`, slug: tabSlug(type), label: type, type })),
  ];
  const [active, setActive] = useState("overview");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const activeTab = tabs.find((t) => t.key === active) ?? tabs[0];
  const shown = activeTab.type ? files.filter((f) => f.type === activeTab.type) : files;

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const index = tabs.findIndex((t) => t.key === active);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    const target = tabs[next];
    setActive(target.key);
    tabRefs.current[target.key]?.focus();
  }

  return (
    <div className="mt-8">
      <div
        role="tablist"
        aria-label="Chapter files"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2"
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab) => {
          const selected = tab.key === active;
          return (
            <button
              key={tab.key}
              ref={(el) => {
                tabRefs.current[tab.key] = el;
              }}
              type="button"
              role="tab"
              id={`chapter-tab-${tab.slug}`}
              aria-selected={selected}
              aria-controls={`chapter-panel-${tab.slug}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.key)}
              className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors duration-150 ${
                selected
                  ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                  : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`chapter-panel-${activeTab.slug}`}
        aria-labelledby={`chapter-tab-${activeTab.slug}`}
        tabIndex={0}
        className="mt-4 rounded-[var(--radius-card)] focus-visible:outline-offset-4"
      >
        <div className="grid gap-4">
          {shown.map((file) => (
            <FileCard
              key={file.id}
              file={file}
              labelName={chapterName}
              description={file.description}
              thumb={file.thumb}
            />
          ))}
        </div>

        {activeTab.type === null && missing.length > 0 && (
          <div className="mt-4 rounded-2xl border border-dashed border-[var(--line-strong)] p-5">
            <p className="font-medium text-[var(--fg)]">
              This file is not available right now. The other files for this chapter are still here.
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              More files for this chapter are coming: {missing.join(", ")}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
