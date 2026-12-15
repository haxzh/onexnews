"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Eye, FileText, Mail, MessageSquare, TrendingUp } from "lucide-react";

type Overview = {
  articles: { total: number; published: number; drafts: number; scheduled: number; views: number };
  subscribers: number;
  pendingComments: number;
  daily: Array<{ _id: string; views: number }>;
  topStories: Array<{ _id: string; title: string; slug: string; views: number }>;
  activity: Array<{ id: string; action: string; summary: string; actor: string; createdAt: string }>;
};

const emptyOverview: Overview = {
  articles: { total: 0, published: 0, drafts: 0, scheduled: 0, views: 0 },
  subscribers: 0,
  pendingComments: 0,
  daily: [],
  topStories: [],
  activity: [],
};

export default function AnalyticsDashboard() {
  const [data, setData] = useState(emptyOverview);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/tools/overview")
      .then(async (response) => {
        const result = await response.json() as Overview & { error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load analytics.");
        if (active) setData(result);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const maxViews = Math.max(1, ...data.daily.map((day) => day.views));
  const metrics = [
    { label: "Total story views", value: data.articles.views.toLocaleString(), icon: Eye },
    { label: "Published stories", value: data.articles.published.toLocaleString(), icon: FileText },
    { label: "Active subscribers", value: data.subscribers.toLocaleString(), icon: Mail },
    { label: "Comments to review", value: data.pendingComments.toLocaleString(), icon: MessageSquare },
  ];

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Performance and activity</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Newsroom analytics</h2>
        <p className="mt-2 text-sm text-[#687282]">Article views and editorial activity over the last seven UTC days.</p>
      </div>
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <section key={metric.label} className="border border-[#e1e5ea] bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#687282]">
                {metric.label}<Icon size={16} className="text-[#536b8a]" />
              </div>
              <p className="mt-5 text-3xl font-bold tracking-tight text-[#111820]">{loading ? "—" : metric.value}</p>
            </section>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <section className="border border-[#e1e5ea] bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <BarChart3 size={17} className="text-[#536b8a]" />
            <h3 className="font-serif text-lg font-bold text-[#111820]">Daily views</h3>
          </div>
          {loading ? (
            <div role="status" className="mt-6 h-44 animate-pulse bg-[#f1f3f6]" />
          ) : data.daily.length ? (
            <div className="mt-7 flex h-48 items-end gap-3 border-b border-[#dfe3e8]">
              {data.daily.map((day) => (
                <div key={day._id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[9px] font-semibold text-[#687282]">{day.views.toLocaleString()}</span>
                  <div
                    className="w-full max-w-12 bg-[#244b80] transition-[height]"
                    style={{ height: `${Math.max(4, (day.views / maxViews) * 125)}px` }}
                    title={`${day._id}: ${day.views} views`}
                  />
                  <time className="pb-2 text-[9px] text-[#77808c]" dateTime={day._id}>
                    {new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(new Date(`${day._id}T12:00:00Z`))}
                  </time>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-8 border-y border-[#edf0f3] py-8 text-center text-sm text-[#687282]">View data will appear as readers visit articles.</p>
          )}
        </section>

        <section className="border border-[#e1e5ea] bg-white">
          <div className="flex items-center gap-2 border-b border-[#e7eaee] px-5 py-4">
            <TrendingUp size={17} className="text-[#536b8a]" />
            <h3 className="font-serif text-lg font-bold text-[#111820]">Most-read stories</h3>
          </div>
          {data.topStories.length ? (
            <ol className="divide-y divide-[#edf0f3]">
              {data.topStories.map((story, index) => (
                <li key={story._id} className="flex items-center gap-3 px-5 py-4">
                  <span className="font-serif text-xl text-[#9aa4b1]">{String(index + 1).padStart(2, "0")}</span>
                  <Link href={`/article/${encodeURIComponent(story.slug)}`} target="_blank" className="min-w-0 flex-1 text-xs font-semibold text-[#344054] hover:text-[#244b80]">{story.title}</Link>
                  <span className="shrink-0 text-[10px] text-[#77808c]">{story.views.toLocaleString()}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-[#687282]">No article views recorded yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
