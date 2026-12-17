"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { MessageSquare, Send } from "lucide-react";

type Comment = {
  id: string;
  name: string;
  body: string;
  createdAt: string;
};

type CommentsResponse = {
  comments: Comment[];
  total: number;
  page: number;
  pages: number;
};

export default function ArticleComments({ slug }: { slug: string }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchComments = useCallback(async (requestedPage: number, signal?: AbortSignal) => {
    const response = await fetch(`/api/articles/${encodeURIComponent(slug)}/comments?page=${requestedPage}`, { signal });
    const result = await response.json() as CommentsResponse & { error?: string };
    if (!response.ok) throw new Error(result.error || "Comments are temporarily unavailable.");
    return result;
  }, [slug]);

  useEffect(() => {
    const controller = new AbortController();
    fetchComments(1, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setComments(result.comments);
        setPage(result.page);
        setPages(result.pages);
        setTotal(result.total);
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Comments are temporarily unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [fetchComments]);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`/api/articles/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, body }),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "Your comment could not be submitted.");
      setName("");
      setBody("");
      setNotice(result.message || "Your comment is awaiting moderator approval.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your comment could not be submitted.");
    } finally {
      setSubmitting(false);
    }
  }

  async function changePage(nextPage: number) {
    setLoading(true);
    setError("");
    try {
      const result = await fetchComments(nextPage);
      setComments(result.comments);
      setPage(result.page);
      setPages(result.pages);
      setTotal(result.total);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Comments are temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="article-comments-title" className="mx-auto mt-16 max-w-[700px] border-t border-slate-200 pt-8 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <MessageSquare size={19} aria-hidden="true" className="text-blue-700 dark:text-blue-300" />
        <h2 id="article-comments-title" className="font-serif text-2xl font-semibold text-slate-950 dark:text-white">
          Discussion <span className="font-sans text-sm font-medium text-slate-500">({total})</span>
        </h2>
      </div>

      <form onSubmit={submitComment} className="mt-6 grid gap-4 border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div>
          <label htmlFor="comment-name" className="text-sm font-semibold text-slate-800 dark:text-slate-200">Your name</label>
          <input
            id="comment-name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={60}
            autoComplete="name"
            className="article-comment-field mt-2 h-11 w-full border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-400 focus:ring-0 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <div>
          <label htmlFor="comment-body" className="text-sm font-semibold text-slate-800 dark:text-slate-200">Your comment</label>
          <textarea
            id="comment-body"
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            className="article-comment-field mt-2 w-full resize-y border border-slate-300 bg-white p-3 text-sm leading-6 text-slate-900 outline-none focus:border-slate-400 focus:ring-0 focus-visible:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
            Name: 2–60 characters. Comment: 10–2,000 characters. Comments appear after editorial review.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center justify-center gap-2 bg-[#0b1f3a] px-4 text-xs font-bold uppercase tracking-[.1em] text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={14} aria-hidden="true" />
            {submitting ? "Submitting…" : "Submit comment"}
          </button>
        </div>
      </form>

      {notice && <p role="status" className="mt-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">{notice}</p>}
      {error && <p role="alert" className="mt-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>}

      <div aria-live="polite" className="mt-7 divide-y divide-slate-200 dark:divide-slate-800">
        {loading ? (
          <p role="status" className="py-6 text-sm text-slate-500">Loading comments…</p>
        ) : comments.length ? (
          comments.map((comment) => (
            <article key={comment.id} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{comment.name}</h3>
                <time dateTime={comment.createdAt} className="text-xs text-slate-500 dark:text-slate-400">
                  {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(comment.createdAt))}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">{comment.body}</p>
            </article>
          ))
        ) : (
          <p className="py-6 text-sm text-slate-500 dark:text-slate-400">No approved comments yet. Start the discussion.</p>
        )}
      </div>

      {pages > 1 && (
        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            disabled={loading || page <= 1}
            onClick={() => void changePage(page - 1)}
            className="border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            Newer
          </button>
          <span className="text-xs text-slate-500">Page {page} of {pages}</span>
          <button
            type="button"
            disabled={loading || page >= pages}
            onClick={() => void changePage(page + 1)}
            className="border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          >
            Older
          </button>
        </div>
      )}
    </section>
  );
}
