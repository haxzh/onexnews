"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { formatArticleDate } from "@/lib/format-article-date";
import { getVisibleArticleCategories } from "@/lib/article-categories";
import { getArticleCoverImageAlt, getOptimizedArticleImageUrl, type ArticleCoverValue } from "@/lib/article-cover";

type Story = {
  _id: string;
  slug: string;
  title: string;
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  categories?: string[];
  author?: string;
  tags?: string[];
  excerpt?: string;
  coverImage?: ArticleCoverValue;
  publishedAt?: string;
  createdAt?: string;
};

type ArchiveResponse = {
  articles: Story[];
  total: number;
  page: number;
  pages: number;
};

type Filters = {
  q: string;
  category: string;
  author: string;
  tag: string;
  from: string;
  to: string;
  sort: "recent" | "popular";
};

const categories = [
  "Education",
  "Business",
  "Real State",
  "Events",
  "Assets",
  "Photo & Gallery",
  "CSR Activity",
  "Latest News",
];

export default function StoryArchive({
  title,
  initial = {},
}: {
  title: string;
  initial?: Partial<Filters>;
}) {
  const [filters, setFilters] = useState<Filters>({
    q: initial.q || "",
    category: initial.category || "",
    author: initial.author || "",
    tag: initial.tag || "",
    from: initial.from || "",
    to: initial.to || "",
    sort: initial.sort || "recent",
  });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ArchiveResponse>({ articles: [], total: 0, page: 1, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: "12", sort: filters.sort });
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }

    fetch(`/api/articles?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json() as ArchiveResponse & { error?: string };
        if (!response.ok) throw new Error(data.error || "Unable to load stories.");
        if (!controller.signal.aborted) {
          setResult(data);
          setError("");
        }
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Unable to load stories.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters, page]);

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
  }

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function clearFilters() {
    setFilters({ q: "", category: "", author: initial.author || "", tag: initial.tag || "", from: "", to: "", sort: "recent" });
    setPage(1);
  }

  const hasFilters = Boolean(filters.q || filters.category || filters.from || filters.to || filters.sort !== "recent");

  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#111820]">
      <header className="bg-[#09234b] text-white">
        <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[.2em] text-white/60">ONEXNEWS / Newsroom</p>
          <h1 className="font-serif text-4xl font-bold tracking-[-.035em] sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/75">Search, filter and explore the stories shaping the conversation.</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-10 lg:py-11">
        <aside className="h-fit border-t-2 border-[#111820] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#e4e7eb] pb-4">
            <h2 className="text-sm font-bold">Refine stories</h2>
            {(hasFilters || filters.author !== (initial.author || "") || filters.tag !== (initial.tag || "")) && (
              <button type="button" onClick={clearFilters} className="text-[9px] font-bold uppercase tracking-[.12em] text-[#64748b] hover:text-[#09234b]">Clear</button>
            )}
          </div>
          <form onSubmit={submitFilters} className="mt-4 grid gap-4">
            <label className="block text-xs font-semibold text-[#465264]">
              Search
              <span className="relative mt-2 block">
                <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8993a0]" />
                <input value={filters.q} onChange={(event) => updateFilter("q", event.target.value)} maxLength={80} placeholder="Words or phrases" className="h-10 w-full border border-[#d9dfe6] pl-9 pr-3 text-xs outline-none focus-visible:outline-none focus:border-[#0c4794]" />
              </span>
            </label>
            <label className="block text-xs font-semibold text-[#465264]">
              Category
              <select value={filters.category} onChange={(event) => updateFilter("category", event.target.value)} className="mt-2 h-10 w-full border border-[#d9dfe6] bg-white px-3 text-xs">
                <option value="">All categories</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[#465264]">
                From
                <input type="date" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} className="mt-2 h-10 w-full min-w-0 border border-[#d9dfe6] px-2 text-xs" />
              </label>
              <label className="block text-xs font-semibold text-[#465264]">
                To
                <input type="date" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} className="mt-2 h-10 w-full min-w-0 border border-[#d9dfe6] px-2 text-xs" />
              </label>
            </div>
            <label className="block text-xs font-semibold text-[#465264]">
              Sort by
              <select value={filters.sort} onChange={(event) => updateFilter("sort", event.target.value as Filters["sort"])} className="mt-2 h-10 w-full border border-[#d9dfe6] bg-white px-3 text-xs">
                <option value="recent">Most recent</option>
                <option value="popular">Most read</option>
              </select>
            </label>
            <button type="submit" className="inline-flex h-10 items-center justify-center gap-2 bg-[#09234b] px-4 text-xs font-bold text-white transition hover:bg-[#173c6c]">
              Apply filters <ArrowRight size={14} />
            </button>
          </form>

          {(initial.author || initial.tag) && (
            <div className="mt-5 border-t border-[#e4e7eb] pt-4 text-xs text-[#687282]">
              {initial.author && <p>Author: <strong className="text-[#111820]">{initial.author}</strong></p>}
              {initial.tag && <p>Tag: <strong className="text-[#111820]">{initial.tag}</strong></p>}
            </div>
          )}
        </aside>

        <section aria-labelledby="archive-results-title" className="min-w-0">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#dfe3e8] pb-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#687282]">Browse the newsroom</p>
              <h2 id="archive-results-title" className="mt-2 font-serif text-2xl font-bold tracking-[-.02em] sm:text-3xl">
                {filters.q ? `Results for “${filters.q}”` : title}
              </h2>
            </div>
            {!loading && <span className="text-[11px] text-[#687282]">{result.total} {result.total === 1 ? "story" : "stories"}</span>}
          </div>

          {error && <p role="alert" className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {loading ? (
            <div role="status" aria-label="Loading stories" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="space-y-3"><div className="aspect-[1.42] animate-pulse bg-[#e8ebef]" /><div className="h-5 w-4/5 animate-pulse bg-[#e8ebef]" /><div className="h-3 w-2/5 animate-pulse bg-[#e8ebef]" /></div>)}
            </div>
          ) : result.articles.length ? (
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              {result.articles.map((article) => {
                const articleCategories = getVisibleArticleCategories(article);
                const coverImageUrl = getOptimizedArticleImageUrl(article.coverImage, 800);
                return (
                <article key={article._id} className="group min-w-0">
                  <Link href={`/article/${encodeURIComponent(article.slug)}`} aria-label={`Read ${article.title}`} className="relative block aspect-[1.42] overflow-hidden bg-[#e8ebef]">
                    {coverImageUrl ? <Image src={coverImageUrl} alt={getArticleCoverImageAlt(article.coverImage, article.title)} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" unoptimized className="object-cover transition duration-500 group-hover:scale-[1.03]" /> : <span className="grid h-full place-items-center font-serif text-2xl font-bold text-[#9aabc0]">ONEXNEWS</span>}
                  <span title={articleCategories.join(", ")} className="absolute left-3 top-3 max-w-[90%] truncate bg-white px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[.12em] text-[#09234b]">
                    {articleCategories[0]}{articleCategories.length > 1 ? ` +${articleCategories.length - 1}` : ""}
                  </span>
                  </Link>
                  <div className="pt-4">
                    <div className="flex flex-wrap items-center gap-x-2 text-[9px] font-bold uppercase tracking-[.12em] text-[#687282]">
                      {article.author && <Link href={`/author/${encodeURIComponent(article.author)}`} className="hover:text-[#244b80]">{article.author}</Link>}
                      {article.author && <span aria-hidden="true">/</span>}
                      <time dateTime={article.publishedAt || article.createdAt}>{formatArticleDate(article.publishedAt || article.createdAt)}</time>
                    </div>
                    <Link href={`/article/${encodeURIComponent(article.slug)}`}>
                      <h3 className="mt-2 font-serif text-xl font-bold leading-snug text-[#111820] transition group-hover:text-[#244b80]">{article.title}</h3>
                    </Link>
                    {article.excerpt && <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#687282]">{article.excerpt}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(article.tags || []).slice(0, 2).map((tag) => (
                        <Link key={tag} href={`/tag/${encodeURIComponent(tag)}`} className="text-[9px] font-medium text-[#687282] hover:text-[#244b80]">#{tag}</Link>
                      ))}
                    </div>
                    <Link href={`/article/${encodeURIComponent(article.slug)}`} className="mt-3 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[.12em] text-[#244b80]">Read story <ArrowUpRight size={13} /></Link>
                  </div>
                </article>
                  );
                })}
            </div>
          ) : (
            <div className="border border-dashed border-[#cbd2db] bg-white px-6 py-14 text-center">
              <p className="font-serif text-xl font-bold text-[#111820]">No stories found</p>
              <p className="mt-2 text-sm text-[#687282]">Try widening your date range or clearing one of the filters.</p>
            </div>
          )}

          {result.pages > 1 && (
            <nav aria-label="Story pages" className="mt-8 flex items-center justify-between border-t border-[#dfe3e8] pt-4">
              <button type="button" disabled={loading || page <= 1} onClick={() => setPage((current) => current - 1)} className="inline-flex items-center gap-1 border border-[#d9dfe6] bg-white px-3 py-2 text-xs font-semibold text-[#465264] disabled:opacity-40"><ArrowLeft size={14} /> Previous</button>
              <span className="text-xs text-[#687282]">Page {page} of {result.pages}</span>
              <button type="button" disabled={loading || page >= result.pages} onClick={() => setPage((current) => current + 1)} className="inline-flex items-center gap-1 border border-[#d9dfe6] bg-white px-3 py-2 text-xs font-semibold text-[#465264] disabled:opacity-40">Next <ArrowRight size={14} /></button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
