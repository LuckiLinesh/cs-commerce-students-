import type { Metadata } from "next";
import Breadcrumbs from "@/components/notes/Breadcrumbs";
import SearchExplorer from "@/components/search/SearchExplorer";

export const metadata: Metadata = {
  title: "Search notes, chapters and files — CS",
  description: "Search every Class 11 and Class 12 chapter, subject and PDF file in the CS notes library. Free downloads, no account needed.",
};

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-28 sm:px-6 md:pt-32">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Search" }]} />
      <header className="mt-6 max-w-3xl">
        <p className="eyebrow">Search</p>
        <h1 className="mt-2 font-display text-[length:var(--type-display)] leading-[1.05] text-[var(--fg)]">Search the library</h1>
        <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
          Find a chapter, subject or PDF by its real name. Filter by class, subject, file type and chapter — every filter shows how many
          real matches it has.
        </p>
      </header>
      <div className="mt-8">
        <SearchExplorer />
      </div>
    </div>
  );
}
