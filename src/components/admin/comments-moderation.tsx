"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, MessageSquare, X } from "lucide-react";

type ModerationStatus = "pending" | "approved" | "rejected";
type Comment = {
  id: string;
  name: string;
  body: string;
  status: ModerationStatus;
  createdAt: string;
  article: { title: string; slug: string } | null;
};

const filters: Array<{ label: string; value: ModerationStatus | "all" }> = [
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "All comments", value: "all" },
];

export default function CommentsModeration() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [filter, setFilter] = useState<ModerationStatus | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchComments = useCallback(async (signal?: AbortSignal) => {
    const query = filter === "all" ? "" : `?status=${filter}`;
    const response = await fetch(`/api/admin/comments${query}`, { signal });
    const result = await response.json() as { comments?: Comment[]; error?: string };
    if (!response.ok) throw new Error(result.error || "Unable to load comments.");
    return result.comments || [];
  }, [filter]);

  useEffect(() => {
    const controller = new AbortController();
    fetchComments(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setComments(result);
        setError("");
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Unable to load comments.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [fetchComments]);

  async function moderate(id: string, status: "approved" | "rejected") {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/comments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to update comment.");
      setComments((current) => current.filter((comment) => comment.id !== id));
      setNotice(status === "approved" ? "Comment approved and published." : "Comment rejected.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update comment.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Reader engagement</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Comment moderation</h2>
        <p className="mt-2 text-sm text-[#687282]">Review comments before they appear publicly on stories.</p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filter comments">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`border px-3 py-2 text-xs font-semibold transition ${
              filter === item.value
                ? "border-[#09234b] bg-[#09234b] text-white"
                : "border-[#d9dfe6] bg-white text-[#465264] hover:border-[#536b8a]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice && <p role="status" className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <section aria-label="Comments to moderate" className="divide-y divide-[#e7eaee] border border-[#e1e5ea] bg-white">
        {loading ? (
          <div role="status" aria-label="Loading comments" className="space-y-3 p-5">
            {[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse bg-[#f1f3f6]" />)}
          </div>
        ) : comments.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <MessageSquare className="mx-auto text-[#8b96a4]" size={28} />
            <h3 className="mt-3 font-serif text-xl font-bold text-[#111820]">No comments in this queue</h3>
            <p className="mt-2 text-sm text-[#687282]">New submissions will appear here for review.</p>
          </div>
        ) : comments.map((comment) => (
          <article key={comment.id} className="p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
              <div>
                <h3 className="text-sm font-bold text-[#111820]">{comment.name}</h3>
                <time dateTime={comment.createdAt} className="mt-1 block text-xs text-[#77808c]">
                  {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(comment.createdAt))}
                </time>
              </div>
              <span className={`w-fit px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.1em] ${
                comment.status === "pending" ? "bg-[#f5f1e8] text-[#88662b]" :
                  comment.status === "approved" ? "bg-[#edf4ef] text-[#2e6044]" : "bg-[#fceeee] text-[#9b3838]"
              }`}>
                {comment.status}
              </span>
            </div>
            {comment.article && (
              <Link href={`/article/${encodeURIComponent(comment.article.slug)}`} target="_blank" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#244b80] hover:underline">
                {comment.article.title} <ExternalLink size={12} aria-hidden="true" />
              </Link>
            )}
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#465264]">{comment.body}</p>
            {comment.status === "pending" && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy === comment.id}
                  onClick={() => void moderate(comment.id, "approved")}
                  className="inline-flex items-center gap-2 bg-[#176b45] px-3 py-2 text-xs font-semibold text-white hover:bg-[#12583a] disabled:opacity-50"
                >
                  <Check size={14} aria-hidden="true" /> Approve
                </button>
                <button
                  type="button"
                  disabled={busy === comment.id}
                  onClick={() => void moderate(comment.id, "rejected")}
                  className="inline-flex items-center gap-2 border border-[#d9dfe6] px-3 py-2 text-xs font-semibold text-[#596473] hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                >
                  <X size={14} aria-hidden="true" /> Reject
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
