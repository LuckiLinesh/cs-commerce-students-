import type { Metadata } from "next";
import SearchExplorer from "@/components/search/SearchExplorer";

export const metadata: Metadata = {
  title: "Search | CS",
  description: "Search Class 11 and Class 12 chapters, subjects and PDF files by name.",
};

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">Search</h1>
      <div className="mt-6">
        <SearchExplorer />
      </div>
    </div>
  );
}