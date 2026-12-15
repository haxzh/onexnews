"use client";

import { useEffect, useState } from "react";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";

type Entry = {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  actor: string;
  createdAt: string;
};

export default function ActivityLog() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/activity?page=${page}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json() as { activity?: Entry[]; pages?: number; error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load editorial activity.");
        if (controller.signal.aborted) return;
        setEntries(result.activity || []);
        setPages(result.pages || 1);
        setError("");
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Unable to load editorial activity.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page]);

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Accountability</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Editorial activity</h2>
        <p className="mt-2 text-sm text-[#687282]">A dated record of publishing and moderation changes.</p>
      </div>
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <section aria-label="Editorial activity log" className="divide-y divide-[#e7eaee] border border-[#e1e5ea] bg-white">
        {loading ? (
          <div role="status" aria-label="Loading activity" className="space-y-3 p-5">{[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse bg-[#f1f3f6]" />)}</div>
        ) : entries.length ? entries.map((entry) => (
          <article key={entry.id} className="flex gap-3 px-5 py-4">
            <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center border border-[#e1e5ea] bg-[#f7f8fa] text-[#536b8a]"><Activity size={15} /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-6 text-[#344054]">{entry.summary}</p>
              <p className="mt-1 text-[10px] text-[#8993a0]">
                {entry.actor} · {entry.action} · {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.createdAt))}
              </p>
            </div>
          </article>
        )) : <p className="px-6 py-12 text-center text-sm text-[#687282]">No editorial activity recorded yet.</p>}
      </section>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <button type="button" disabled={loading || page <= 1} onClick={() => { setLoading(true); setPage((current) => current - 1); }} className="inline-flex items-center gap-1 border border-[#d9dfe6] bg-white px-3 py-2 text-xs font-semibold text-[#465264] disabled:opacity-40"><ChevronLeft size={14} /> Newer</button>
          <span className="text-xs text-[#687282]">Page {page} of {pages}</span>
          <button type="button" disabled={loading || page >= pages} onClick={() => { setLoading(true); setPage((current) => current + 1); }} className="inline-flex items-center gap-1 border border-[#d9dfe6] bg-white px-3 py-2 text-xs font-semibold text-[#465264] disabled:opacity-40">Older <ChevronRight size={14} /></button>
        </div>
      )}
    </div>
  );
}
