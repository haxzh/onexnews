"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, X } from "lucide-react";

type SearchSuggestion = {
  slug: string;
  title: string;
  category: string;
  excerpt?: string;
};

type SearchResponse = {
  articles: SearchSuggestion[];
};

export default function SiteSearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (!open || normalizedQuery.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      setSearchError("");
      try {
        const response = await fetch(`/api/articles?q=${encodeURIComponent(normalizedQuery)}&limit=5`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Search suggestions are temporarily unavailable.");
        const data = await response.json() as SearchResponse;
        if (!Array.isArray(data.articles)) throw new Error("Search suggestions returned an unexpected response.");
        setSuggestions(data.articles);
        setSearchError("");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setSearchError(error instanceof Error ? error.message : "Search suggestions are temporarily unavailable.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/55"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="site-search-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onClose();
            return;
          }
          if (event.key !== "Tab" || !dialogRef.current) return;

          const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not(:disabled), input:not(:disabled)',
          ));
          if (!items.length) return;
          const first = items[0];
          const last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
        className="relative z-10 border-b border-[#e5e7eb] bg-white px-5 pb-8 pt-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center justify-between">
            <h2 id="site-search-title" className="font-serif text-2xl font-bold text-[#111827] dark:text-slate-100">
              Search ONEXNEWS
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="grid h-10 w-10 place-items-center border border-[#d1d5db] text-[#0b1f3a] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <X size={19} />
            </button>
          </div>

          <form action="/news" role="search" className="flex items-center gap-3 pb-3">
            <Search size={20} className="shrink-0 text-[#6b7280] dark:text-slate-300" />
            <input
              ref={inputRef}
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search stories, topics, and media"
              aria-label="Search stories, topics, and media"
              autoComplete="off"
              className="site-search-input min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-lg text-[#111827] shadow-none outline-none ring-0 placeholder:text-[#6b7280] focus:border-0 focus:outline-none focus-visible:outline-none focus:shadow-none focus-visible:shadow-none dark:text-slate-100 dark:placeholder:text-slate-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-xs font-semibold text-[#1d4ed8] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:text-blue-300"
              >
                Clear
              </button>
            )}
          </form>

          <div className="mt-5" aria-live="polite">
            {query.trim().length < 2 ? (
              <p className="text-sm text-[#6b7280] dark:text-slate-400">Enter at least 2 characters to see matching stories.</p>
            ) : isLoading ? (
              <p className="text-sm text-[#6b7280] dark:text-slate-400">Searching published stories…</p>
            ) : searchError ? (
              <p role="alert" className="text-sm text-red-700 dark:text-red-300">{searchError}</p>
            ) : suggestions.length ? (
              <ul className="divide-y divide-[#e5e7eb] dark:divide-slate-700">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.slug}>
                    <Link
                      href={`/article/${suggestion.slug}`}
                      onClick={onClose}
                      className="group flex items-start justify-between gap-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
                    >
                      <span>
                        <span className="block text-[10px] font-bold uppercase tracking-[.15em] text-[#1d4ed8] dark:text-blue-300">
                          {suggestion.category}
                        </span>
                        <span className="mt-1 block font-serif text-lg font-semibold text-[#111827] group-hover:text-[#1d4ed8] dark:text-slate-100 dark:group-hover:text-blue-300">
                          {suggestion.title}
                        </span>
                        {suggestion.excerpt && (
                          <span className="mt-1 line-clamp-1 block text-sm text-[#6b7280] dark:text-slate-400">
                            {suggestion.excerpt}
                          </span>
                        )}
                      </span>
                      <ArrowUpRight size={17} className="mt-1 shrink-0 text-[#6b7280] group-hover:text-[#1d4ed8] dark:text-slate-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#6b7280] dark:text-slate-400">No matching published stories yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
