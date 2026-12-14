"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, Heart, Share2 } from "lucide-react";

type EngagementState = {
  likes: number;
  bookmarks: number;
  liked: boolean;
  bookmarked: boolean;
  viewRecorded: boolean;
};

type Action = "like" | "bookmark";

function getSessionId() {
  const storageKey = "onexnews-visitor-session";
  try {
    const current = window.sessionStorage.getItem(storageKey);
    if (current) return { id: current, storageAvailable: true };
    const id = window.crypto.randomUUID();
    window.sessionStorage.setItem(storageKey, id);
    return { id, storageAvailable: true };
  } catch {
    return { id: window.crypto.randomUUID(), storageAvailable: false };
  }
}

export default function ArticleActions({ slug, title }: { slug: string; title: string }) {
  const [sessionId, setSessionId] = useState("");
  const [engagement, setEngagement] = useState<EngagementState | null>(null);
  const [pending, setPending] = useState<Action | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    const session = getSessionId();

    async function recordViewAndLoadActions() {
      try {
        const response = await fetch(`/api/articles/${encodeURIComponent(slug)}/engagement`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "view", sessionId: session.id }),
        });
        const result = await response.json() as EngagementState & { error?: string };
        if (!response.ok) throw new Error(result.error || "Article engagement is temporarily unavailable.");
        if (!cancelled) {
          setSessionId(session.id);
          setEngagement(result);
          if (!session.storageAvailable) {
            setNotice("This browser cannot retain session activity; likes and bookmarks may not persist.");
          }
        }
      } catch (error) {
        if (!cancelled) {
          setNotice(error instanceof Error ? error.message : "Article engagement is temporarily unavailable.");
        }
      }
    }

    void recordViewAndLoadActions();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function setAction(action: Action, active: boolean) {
    if (!sessionId) return;
    setPending(action);
    setNotice("");

    try {
      const response = await fetch(`/api/articles/${encodeURIComponent(slug)}/engagement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, active, sessionId }),
      });
      const result = await response.json() as EngagementState & { error?: string };
      if (!response.ok) throw new Error(result.error || "Your action could not be saved.");
      setEngagement(result);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Your action could not be saved.");
    } finally {
      setPending(null);
    }
  }

  async function shareArticle() {
    setNotice("");
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice("Article link copied.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice("Unable to share or copy the article link in this browser.");
    }
  }

  return (
    <section aria-label="Article actions" className="mx-auto mt-12 flex max-w-[700px] flex-wrap items-center gap-3 border-y border-slate-200 py-4 dark:border-slate-800">
      <button
        type="button"
        aria-label={engagement?.liked ? "Unlike article" : "Like article"}
        aria-pressed={engagement?.liked || false}
        disabled={!engagement || pending !== null}
        onClick={() => void setAction("like", !engagement?.liked)}
        className="inline-flex min-h-10 items-center gap-2 border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:border-rose-400 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:text-rose-300"
      >
        <Heart size={16} aria-hidden="true" className={engagement?.liked ? "fill-rose-600 text-rose-600" : ""} />
        {engagement?.likes.toLocaleString() ?? "—"}
      </button>
      <button
        type="button"
        aria-label={engagement?.bookmarked ? "Remove bookmark" : "Bookmark article"}
        aria-pressed={engagement?.bookmarked || false}
        disabled={!engagement || pending !== null}
        onClick={() => void setAction("bookmark", !engagement?.bookmarked)}
        className="inline-flex min-h-10 items-center gap-2 border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:border-blue-500 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:text-blue-300"
      >
        <Bookmark size={16} aria-hidden="true" className={engagement?.bookmarked ? "fill-blue-600 text-blue-600" : ""} />
        {engagement?.bookmarks.toLocaleString() ?? "—"}
      </button>
      <button
        type="button"
        onClick={() => void shareArticle()}
        className="ml-auto inline-flex min-h-10 items-center gap-2 px-3 text-sm font-semibold text-slate-700 transition hover:text-blue-700 dark:text-slate-200 dark:hover:text-blue-300"
      >
        <Share2 size={16} aria-hidden="true" />
        Share
      </button>
      {notice && (
        <p role="status" aria-live="polite" className="flex basis-full items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          {notice === "Article link copied." && <Check size={14} aria-hidden="true" />}
          {notice}
        </p>
      )}
    </section>
  );
}
