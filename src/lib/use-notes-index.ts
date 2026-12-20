"use client";
import { useEffect, useState } from "react";
import type { NotesSearchIndex } from "./search";

let cached: NotesSearchIndex | null = null;
let pending: Promise<NotesSearchIndex> | null = null;

function loadIndex(): Promise<NotesSearchIndex> {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = fetch("/notes-search-index.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Search index failed to load (${res.status})`);
        return res.json() as Promise<NotesSearchIndex>;
      })
      .then((data) => {
        cached = data;
        return data;
      })
      .catch((error) => {
        pending = null;
        throw error;
      });
  }
  return pending;
}

/**
 * Loads the static, build-time search index only when a search surface is open.
 * Ordinary class, subject and chapter pages never request it.
 */
export function useNotesIndex(enabled: boolean) {
  const [index, setIndex] = useState<NotesSearchIndex | null>(cached);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled || cached) return;
    let alive = true;
    loadIndex()
      .then((data) => {
        if (alive) setIndex(data);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : "Search could not load.");
      });
    return () => {
      alive = false;
    };
  }, [enabled]);
  return { index, error };
}
