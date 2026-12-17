"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Eye, FileText, Plus, Search, Trash2 } from "lucide-react";
import { findEducationProgram } from "@/lib/education-programs";
import { getArticleCategories, getVisibleArticleCategories } from "@/lib/article-categories";
import { getOptimizedArticleImageUrl } from "@/lib/article-cover";
import type { ArticleCoverValue } from "@/lib/article-cover";

type Article = {
  _id: string;
  title: string;
  status: "draft" | "published";
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  categories?: string[];
  tags?: string[];
  views: number;
  updatedAt: string;
  coverImage: ArticleCoverValue;
};

export default function ArticlesPage() {
  const [items, setItems] = useState<Article[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(true);
  const [deleting, setDeleting] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/articles")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load articles.");
        if (active) setItems(data.articles || []);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load articles.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const shown = useMemo(() => {
    const search = query.trim().toLowerCase();
    return items.filter((article) => {
      const matchesStatus = filter === "all" || article.status === filter;
      const matchesSearch = !search || `${article.title} ${getArticleCategories(article).join(" ")} ${article.tags?.join(" ") || ""}`.toLowerCase().includes(search);
      return matchesStatus && matchesSearch;
    });
  }, [items, filter, query]);

  async function remove(id: string) {
    if (!confirm("Delete this article permanently?")) return;
    setDeleting(id);
    setError("");

    try {
      const response = await fetch(`/api/admin/articles/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete article.");
      setItems((current) => current.filter((article) => article._id !== id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to delete article.");
    } finally {
      setDeleting("");
    }
  }

  return (
    <div>
      <div className="mb-8 flex flex-col justify-between gap-5 border-b border-[#dfe3e8] pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Content library</p>
          <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">All articles</h2>
          <p className="mt-2 text-sm text-[#687282]">Find, edit and manage every story in your newsroom.</p>
        </div>
        <Link href="/admin/articles/new" className="inline-flex items-center justify-center gap-2 bg-[#09234b] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#173c6c]">
          <Plus size={16} /> New article
        </Link>
      </div>

      <div className="mb-4 flex flex-col gap-3 border border-[#e1e5ea] bg-white p-4 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search articles</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8993a0]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title or category"
            className="h-10 w-full border border-[#e1e5ea] pl-9 pr-3 text-sm outline-none transition focus:border-[#536b8a]"
          />
        </label>
        <label>
          <span className="sr-only">Filter by article status</span>
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="h-10 w-full border border-[#e1e5ea] bg-white px-3 text-xs font-semibold outline-none focus:border-[#536b8a] sm:w-44"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </select>
        </label>
      </div>

      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <section className="overflow-hidden border border-[#e1e5ea] bg-white" aria-label="Articles">
        <div className="hidden grid-cols-[minmax(0,1fr)_150px_120px_100px] gap-4 border-b border-[#e7eaee] bg-[#f7f8fa] px-5 py-3 text-[9px] font-bold uppercase tracking-[.14em] text-[#77808c] md:grid">
          <span>Article</span><span>Category</span><span>Status</span><span className="text-right">Actions</span>
        </div>

        {busy ? (
          <div className="space-y-3 p-5" aria-label="Loading articles" role="status">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse bg-[#f1f3f6]" />)}
          </div>
        ) : error ? (
          <div className="px-6 py-12 text-center">
            <p className="font-serif text-xl font-bold text-[#111820]">Articles could not be loaded</p>
            <p className="mt-2 text-sm text-[#687282]">Check your connection and try again.</p>
          </div>
        ) : shown.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <FileText className="mx-auto text-[#8b96a4]" size={28} />
            <p className="mt-3 font-serif text-xl font-bold text-[#111820]">No articles found</p>
            <p className="mt-1 text-xs text-[#687282]">Try a different search or create a new story.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#edf0f3]">
            {shown.map((article) => {
              const categories = getVisibleArticleCategories(article);
              const educationProgram = categories.includes("Education") ? findEducationProgram(article.tags) : undefined;
              const coverImageUrl = getOptimizedArticleImageUrl(article.coverImage, 200);
              return (
                <div key={article._id} className="grid gap-3 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_150px_120px_100px] md:items-center md:gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  {coverImageUrl ? (
                    <Image src={coverImageUrl} alt="" width={72} height={48} unoptimized className="h-12 w-[72px] shrink-0 object-cover" />
                  ) : (
                    <div className="grid h-12 w-[72px] shrink-0 place-items-center bg-[#f1f3f6] text-[#7b8795]"><FileText size={17} /></div>
                  )}
                  <div className="min-w-0">
                    <Link href={`/admin/articles/${article._id}`} className="line-clamp-2 text-sm font-semibold text-[#111820] hover:text-[#244b80]">
                      {article.title}
                    </Link>
                    <p className="mt-1 text-[10px] text-[#77808c]">
                      Updated {new Date(article.updatedAt).toLocaleDateString()} <span className="mx-1.5">·</span>
                      <Eye size={11} className="inline" /> {article.views || 0} views
                    </p>
                  </div>
                </div>
                <span className="text-xs text-[#596473] md:block">
                  {categories.join(", ")}
                  {educationProgram && <span className="mt-1 block text-[10px] text-[#8993a0]">{educationProgram}</span>}
                </span>
                <span className={`w-fit px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.1em] ${
                  article.status === "published" ? "bg-[#edf4ef] text-[#2e6044]" : "bg-[#f5f1e8] text-[#88662b]"
                }`}>
                  {article.status}
                </span>
                <div className="flex items-center gap-2 md:justify-end">
                  <Link href={`/admin/articles/${article._id}`} className="border border-[#d9dfe6] px-3 py-2 text-[10px] font-bold text-[#344054] hover:border-[#536b8a] hover:text-[#09234b]">
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(article._id)}
                    disabled={deleting === article._id}
                    className="grid h-8 w-8 place-items-center border border-[#e6d6d6] text-[#9b4141] transition hover:bg-[#fff3f3] disabled:opacity-50"
                    aria-label={`Delete ${article.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
