"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getArticleCategories, getVisibleArticleCategories } from "@/lib/article-categories";
import { getOptimizedArticleImageUrl, type ArticleCoverValue } from "@/lib/article-cover";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Clock3,
  Eye,
  FileText,
  ImagePlus,
  MessageSquareText,
  PenSquare,
  Plus,
  Send,
} from "lucide-react";
import { AdminBadge, AdminButton, AdminCard, AdminEmptyState, AdminSkeleton } from "@/components/admin/admin-ui";

type Article = {
  _id: string;
  title: string;
  status: "draft" | "published" | "scheduled";
  views: number;
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  categories?: string[];
  tags?: string[];
  author?: string;
  updatedAt: string;
  publishedAt?: string;
  featured: boolean;
  coverImage?: ArticleCoverValue;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function statusTone(status: Article["status"]) {
  if (status === "published") return "success" as const;
  if (status === "scheduled") return "default" as const;
  return "warning" as const;
}

export default function AdminDashboard() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/articles")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load articles.");
        if (active) setArticles(Array.isArray(data.articles) ? data.articles : []);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load articles.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const published = articles.filter((article) => article.status === "published").length;
  const drafts = articles.filter((article) => article.status === "draft").length;
  const scheduled = articles.filter((article) => article.status === "scheduled").length;
  const views = articles.reduce((total, article) => total + (article.views || 0), 0);

  const categoryMap = new Map<string, number>();
  for (const article of articles) {
    for (const category of getArticleCategories(article)) {
      categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
    }
  }
  const categoryCounts = [...categoryMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const topStories = [...articles]
    .filter((article) => article.status === "published")
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 4);

  const stats = [
    { label: "Total stories", value: articles.length.toLocaleString(), detail: "Across your newsroom", icon: FileText, iconClass: "bg-blue-50 text-blue-700" },
    { label: "Published", value: published.toLocaleString(), detail: "Live on your website", icon: Send, iconClass: "bg-emerald-50 text-emerald-700" },
    { label: "Drafts", value: drafts.toLocaleString(), detail: scheduled ? `${scheduled} scheduled` : "Ready for editing", icon: Clock3, iconClass: "bg-amber-50 text-amber-700" },
    { label: "Article views", value: views.toLocaleString(), detail: "Across loaded stories", icon: Eye, iconClass: "bg-violet-50 text-violet-700" },
  ];

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[.16em] text-[var(--admin-accent)]">Editorial workspace</p>
          <h2 className="text-3xl font-bold tracking-[-.04em] text-[var(--admin-text)] sm:text-[38px]">Your newsroom, at a glance.</h2>
          <p className="mt-2 text-sm text-[var(--admin-text-muted)]">Manage stories, track performance, and keep your coverage moving.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/media" className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 text-xs font-semibold text-[var(--admin-text)] shadow-sm transition hover:bg-[var(--admin-card-subtle)]">
            <ImagePlus size={15} /> Upload media
          </Link>
          <Link href="/admin/comments" className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 text-xs font-semibold text-[var(--admin-text)] shadow-sm transition hover:bg-[var(--admin-card-subtle)]">
            <MessageSquareText size={15} /> Review comments
          </Link>
          <Link href="/admin/articles/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--admin-accent)] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--admin-accent-hover)]">
            <Plus size={15} /> New article
          </Link>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      <section aria-label="Newsroom statistics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <AdminCard key={stat.label} className="p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-[var(--admin-shadow-lg)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--admin-text-muted)]">{stat.label}</p>
                  {loading ? (
                    <AdminSkeleton className="mt-4 h-8 w-24" />
                  ) : error ? (
                    <p className="mt-3 text-sm font-medium text-[var(--admin-text-faint)]">Unavailable</p>
                  ) : (
                    <p className="mt-3 text-[30px] font-bold leading-none tracking-[-.04em] text-[var(--admin-text)]">{stat.value}</p>
                  )}
                  <p className="mt-2 text-[11px] text-[var(--admin-text-faint)]">{stat.detail}</p>
                </div>
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${stat.iconClass}`}>
                  <Icon size={18} />
                </span>
              </div>
            </AdminCard>
          );
        })}
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.8fr)]">
        <AdminCard className="min-w-0">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--admin-border)] px-5 py-4 sm:px-6">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Recent stories</h3>
              <p className="mt-1 text-xs text-[var(--admin-text-muted)]">Latest changes from your editorial desk.</p>
            </div>
            <Link href="/admin/articles" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--admin-accent)] hover:underline">
              All stories <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div role="status" aria-label="Loading recent stories" className="space-y-4 p-5 sm:p-6">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <AdminSkeleton className="h-12 w-[72px] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <AdminSkeleton className="h-3 w-3/4" />
                    <AdminSkeleton className="mt-2 h-2.5 w-1/2" />
                  </div>
                  <AdminSkeleton className="h-6 w-16" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-5 text-sm text-[var(--admin-text-muted)]">Recent stories could not be displayed.</div>
          ) : articles.length === 0 ? (
            <AdminEmptyState
              icon={<BookOpen size={20} />}
              title="Start your newsroom"
              description="Your first article will appear here once you create it."
              action={
                <Link href="/admin/articles/new">
                  <AdminButton variant="primary"><Plus size={15} /> Write an article</AdminButton>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {articles.slice(0, 6).map((article) => {
                const imageUrl = getOptimizedArticleImageUrl(article.coverImage, 220);
                const categories = getVisibleArticleCategories(article);
                return (
                  <div key={article._id} className="flex min-w-0 items-center gap-3 px-4 py-3.5 transition hover:bg-[var(--admin-card-subtle)] sm:px-6">
                    <Link href={`/admin/articles/${article._id}`} aria-label={`Edit ${article.title}`} className="relative h-12 w-[72px] shrink-0 overflow-hidden rounded-lg bg-[var(--admin-card-subtle)]">
                      {imageUrl ? <Image src={imageUrl} alt="" fill sizes="72px" unoptimized className="object-cover" /> : <span className="grid h-full place-items-center text-[var(--admin-text-faint)]"><FileText size={17} /></span>}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/articles/${article._id}`} className="line-clamp-1 text-sm font-semibold text-[var(--admin-text)] hover:text-[var(--admin-accent)]">
                        {article.title}
                      </Link>
                      <p className="mt-1 truncate text-[11px] text-[var(--admin-text-muted)]">
                        {article.author || "ONEXNEWS Desk"} <span className="px-1 text-[var(--admin-text-faint)]">·</span> {categories.join(", ")} <span className="px-1 text-[var(--admin-text-faint)]">·</span> {formatDate(article.updatedAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <AdminBadge tone={statusTone(article.status)} className="capitalize">{article.status}</AdminBadge>
                      <Link href={`/admin/articles/${article._id}`} aria-label={`Edit ${article.title}`} className="hidden h-8 w-8 place-items-center rounded-lg text-[var(--admin-text-faint)] hover:bg-[var(--admin-border)] hover:text-[var(--admin-text)] sm:grid">
                        <PenSquare size={15} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AdminCard>

        <div className="grid gap-5">
          <AdminCard>
            <div className="flex items-start justify-between border-b border-[var(--admin-border)] px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Coverage by category</h3>
                <p className="mt-1 text-xs text-[var(--admin-text-muted)]">Stories across your sections.</p>
              </div>
              <BarChart3 size={17} className="text-[var(--admin-text-faint)]" />
            </div>
            {loading ? (
              <div role="status" aria-label="Loading categories" className="space-y-4 p-5">
                {[0, 1, 2, 3].map((item) => <AdminSkeleton key={item} className="h-8 w-full" />)}
              </div>
            ) : error ? (
              <p className="p-5 text-sm text-[var(--admin-text-muted)]">Category totals are unavailable.</p>
            ) : categoryCounts.length === 0 ? (
              <div className="p-5 text-sm text-[var(--admin-text-muted)]">Categories appear here when articles are added.</div>
            ) : (
              <div className="space-y-4 p-5">
                {categoryCounts.map(([category, count]) => (
                  <div key={category}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-[var(--admin-text)]">{category}</span>
                      <span className="shrink-0 text-[var(--admin-text-muted)]">{count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--admin-border)]">
                      <div className="h-full rounded-full bg-[var(--admin-accent)]" style={{ width: `${Math.max(6, (count / Math.max(1, categoryCounts[0][1])) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>

          <AdminCard>
            <div className="flex items-start justify-between border-b border-[var(--admin-border)] px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Top performing</h3>
                <p className="mt-1 text-xs text-[var(--admin-text-muted)]">Published stories with the most views.</p>
              </div>
              <Eye size={17} className="text-[var(--admin-text-faint)]" />
            </div>
            {loading ? (
              <div role="status" aria-label="Loading top stories" className="space-y-4 p-5">
                {[0, 1, 2].map((item) => <AdminSkeleton key={item} className="h-8 w-full" />)}
              </div>
            ) : error ? (
              <p className="p-5 text-sm text-[var(--admin-text-muted)]">Story performance is unavailable.</p>
            ) : topStories.length === 0 ? (
              <div className="p-5 text-sm text-[var(--admin-text-muted)]">Published stories will appear here.</div>
            ) : (
              <ol className="divide-y divide-[var(--admin-border)]">
                {topStories.map((article, index) => (
                  <li key={article._id} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[var(--admin-card-subtle)] text-[11px] font-bold text-[var(--admin-text-muted)]">{String(index + 1).padStart(2, "0")}</span>
                    <Link href={`/admin/articles/${article._id}`} className="min-w-0 flex-1 line-clamp-1 text-xs font-semibold text-[var(--admin-text)] hover:text-[var(--admin-accent)]">{article.title}</Link>
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[var(--admin-text-muted)]"><Eye size={12} /> {(article.views || 0).toLocaleString()}</span>
                  </li>
                ))}
              </ol>
            )}
            <div className="border-t border-[var(--admin-border)] px-5 py-3">
              <Link href="/admin/analytics" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--admin-accent)] hover:underline">
                View analytics <ArrowUpRight size={13} />
              </Link>
            </div>
          </AdminCard>
        </div>
      </section>
    </div>
  );
}
