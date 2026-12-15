"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { findEducationProgram } from "@/lib/education-programs";
import { getArticleCategories } from "@/lib/article-categories";
import {
  ArrowUpRight,
  Eye,
  FileText,
  PenSquare,
  Plus,
  Send,
  Clock3,
} from "lucide-react";

type Article = {
  _id: string;
  title: string;
  status: "draft" | "published";
  views: number;
  category: string;
  primaryCategory?: string;
  secondaryCategories?: string[];
  categories?: string[];
  tags?: string[];
  updatedAt: string;
  featured: boolean;
};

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
        if (active) setArticles(data.articles || []);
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
  const drafts = articles.length - published;
  const views = articles.reduce((total, article) => total + (article.views || 0), 0);
  const stats = [
    { label: "Total stories", value: articles.length, icon: FileText },
    { label: "Published", value: published, icon: Send },
    { label: "Drafts", value: drafts, icon: Clock3 },
    { label: "Article views", value: views.toLocaleString(), icon: Eye },
  ];

  return (
    <div>
      <div className="mb-8 flex flex-col justify-between gap-5 border-b border-[#dfe3e8] pb-7 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Your newsroom at a glance</p>
          <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Dashboard overview</h2>
          <p className="mt-2 text-sm text-[#687282]">Your editorial activity, publishing status and recent coverage.</p>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center justify-center gap-2 bg-[#09234b] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#173c6c]"
        >
          <Plus size={16} /> Create new story
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <section key={stat.label} className="border border-[#e1e5ea] bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#687282]">{stat.label}</span>
                <Icon size={17} className="text-[#536b8a]" />
              </div>
              <p className="mt-5 text-3xl font-bold tracking-tight text-[#111820]">
                {loading || error ? "—" : stat.value}
              </p>
            </section>
          );
        })}
      </div>

      <section className="mt-7 border border-[#e1e5ea] bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-[#e7eaee] px-5 py-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-serif text-xl font-bold text-[#111820]">Recent stories</h3>
            <p className="mt-1 text-xs text-[#77808c]">The latest updates from your newsroom.</p>
          </div>
          <Link href="/admin/articles" className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[.12em] text-[#244b80] hover:text-[#09234b]">
            View all articles <ArrowUpRight size={13} />
          </Link>
        </div>

        {error ? (
          <p role="alert" className="m-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
        ) : loading ? (
          <div className="space-y-3 p-5" aria-label="Loading articles" role="status">
            {[0, 1, 2].map((item) => <div key={item} className="h-14 animate-pulse bg-[#f1f3f6]" />)}
          </div>
        ) : articles.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <FileText className="mx-auto text-[#8b96a4]" size={28} />
            <h4 className="mt-3 font-serif text-xl font-bold text-[#111820]">Your newsroom is ready</h4>
            <p className="mt-2 text-sm text-[#687282]">Create your first story and it will appear here.</p>
            <Link href="/admin/articles/new" className="mt-5 inline-flex items-center gap-2 bg-[#09234b] px-4 py-3 text-xs font-bold text-white hover:bg-[#173c6c]">
              <Plus size={15} /> Write a story
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#edf0f3]">
            {articles.slice(0, 6).map((article) => {
              const categories = getArticleCategories(article);
              const educationProgram = categories.includes("Education") ? findEducationProgram(article.tags) : undefined;
              return (
                <Link
                  key={article._id}
                  href={`/admin/articles/${article._id}`}
                  className="group flex flex-col gap-3 px-5 py-4 transition hover:bg-[#f8f9fb] sm:flex-row sm:items-center"
                >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#111820] group-hover:text-[#244b80]">{article.title}</p>
                  <p className="mt-1 text-[10px] text-[#77808c]">
                    {categories.join(", ")}
                    {educationProgram && <> / {educationProgram}</>}
                    <span className="mx-1.5 text-[#c2c8d0]">/</span>
                    Updated {new Date(article.updatedAt).toLocaleDateString()}
                    {article.featured && <span className="ml-2 font-semibold text-[#536b8a]">Featured</span>}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.1em] ${
                    article.status === "published" ? "bg-[#edf4ef] text-[#2e6044]" : "bg-[#f5f1e8] text-[#88662b]"
                  }`}>
                    {article.status}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#77808c]"><Eye size={13} /> {article.views || 0}</span>
                  <PenSquare size={15} className="text-[#9aa4b1] transition group-hover:text-[#244b80]" />
                </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
