"use client";

import { useEffect, useState } from "react";
import { CalendarClock, CalendarDays, X } from "lucide-react";

type Article = {
  _id: string;
  title: string;
  status: "draft" | "scheduled" | "published";
  scheduledAt?: string | null;
};

export default function SchedulingBoard() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [scheduledAt, setScheduledAt] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/articles")
      .then(async (response) => {
        const result = await response.json() as { articles?: Article[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load articles.");
        if (active) setArticles((result.articles || []).filter((article) => article.status !== "published"));
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load articles.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function schedule(article: Article) {
    const value = scheduledAt[article._id];
    if (!value) {
      setError("Choose a date and time before scheduling.");
      return;
    }
    setBusy(article._id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/articles/${article._id}/schedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt: new Date(value).toISOString() }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to schedule article.");
      setArticles((current) => current.map((item) =>
        item._id === article._id ? { ...item, status: "scheduled", scheduledAt: new Date(value).toISOString() } : item,
      ));
      setNotice(`“${article.title}” is scheduled.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to schedule article.");
    } finally {
      setBusy("");
    }
  }

  async function cancelSchedule(article: Article) {
    setBusy(article._id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/articles/${article._id}/schedule`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to cancel scheduled publication.");
      setArticles((current) => current.map((item) =>
        item._id === article._id ? { ...item, status: "draft", scheduledAt: null } : item,
      ));
      setNotice(`“${article.title}” returned to drafts.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to cancel scheduled publication.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Publishing workflow</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Scheduling</h2>
        <p className="mt-2 text-sm text-[#687282]">Schedule drafts or change the publication time of an upcoming story.</p>
      </div>

      {notice && <p role="status" className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <section aria-label="Draft and scheduled articles" className="divide-y divide-[#e7eaee] border border-[#e1e5ea] bg-white">
        {loading ? (
          <div role="status" aria-label="Loading articles" className="space-y-3 p-5">
            {[0, 1, 2].map((item) => <div key={item} className="h-20 animate-pulse bg-[#f1f3f6]" />)}
          </div>
        ) : articles.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-[#687282]">There are no drafts or scheduled stories to manage.</p>
        ) : articles.map((article) => (
          <article key={article._id} className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,400px)] lg:items-center">
            <div className="min-w-0">
              <span className={`inline-flex items-center gap-1.5 px-2 py-1 text-[9px] font-bold uppercase tracking-[.12em] ${
                article.status === "scheduled" ? "bg-blue-50 text-blue-800" : "bg-[#f5f1e8] text-[#88662b]"
              }`}>
                {article.status === "scheduled" ? <CalendarClock size={12} /> : <CalendarDays size={12} />}
                {article.status}
              </span>
              <h3 className="mt-2 text-sm font-semibold text-[#111820]">{article.title}</h3>
              {article.scheduledAt && (
                <p className="mt-1 text-xs text-[#687282]">
                  Publishes {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(article.scheduledAt))}
                </p>
              )}
            </div>
            {article.status === "scheduled" ? (
              <div className="flex flex-wrap gap-2">
                <label className="sr-only" htmlFor={`schedule-${article._id}`}>New publication date for {article.title}</label>
                <input
                  id={`schedule-${article._id}`}
                  type="datetime-local"
                  value={scheduledAt[article._id] || ""}
                  onChange={(event) => setScheduledAt((current) => ({ ...current, [article._id]: event.target.value }))}
                  className="h-10 min-w-0 flex-1 border border-[#d9dfe6] px-3 text-xs"
                />
                <button
                  type="button"
                  disabled={busy === article._id || !scheduledAt[article._id]}
                  onClick={() => void schedule(article)}
                  className="h-10 bg-[#09234b] px-3 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Update
                </button>
                <button
                  type="button"
                  disabled={busy === article._id}
                  onClick={() => void cancelSchedule(article)}
                  aria-label={`Cancel schedule for ${article.title}`}
                  className="grid h-10 w-10 place-items-center border border-[#d9dfe6] text-[#596473] hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <label className="sr-only" htmlFor={`schedule-${article._id}`}>Publication date for {article.title}</label>
                <input
                  id={`schedule-${article._id}`}
                  type="datetime-local"
                  value={scheduledAt[article._id] || ""}
                  onChange={(event) => setScheduledAt((current) => ({ ...current, [article._id]: event.target.value }))}
                  className="h-10 min-w-0 flex-1 border border-[#d9dfe6] px-3 text-xs"
                />
                <button
                  type="button"
                  disabled={busy === article._id || !scheduledAt[article._id]}
                  onClick={() => void schedule(article)}
                  className="inline-flex h-10 items-center gap-2 bg-[#09234b] px-4 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <CalendarClock size={14} /> Schedule
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
