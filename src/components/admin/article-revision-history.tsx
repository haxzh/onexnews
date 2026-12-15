"use client";

import { useEffect, useState } from "react";
import { History, RotateCcw } from "lucide-react";

type Revision = {
  id: string;
  title: string;
  status: string;
  reason: "edit" | "schedule" | "restore";
  changedBy: string;
  createdAt: string;
};

export default function ArticleRevisionHistory({ articleId }: { articleId: string }) {
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/articles/${articleId}/revisions`)
      .then(async (response) => {
        const result = await response.json() as { revisions?: Revision[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load revision history.");
        if (active) setRevisions(result.revisions || []);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load revision history.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [articleId]);

  async function restore(revision: Revision) {
    if (!window.confirm(`Restore the saved version of “${revision.title}” as a draft?`)) return;
    setBusy(revision.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/articles/${articleId}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revisionId: revision.id }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to restore this revision.");
      setNotice("Revision restored as a draft. Reload the editor to review it.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to restore this revision.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="border border-[#e1e5ea] bg-white p-5">
      <div className="flex items-center gap-2">
        <History size={17} className="text-[#536b8a]" />
        <h2 className="font-serif text-lg font-bold text-[#111820]">Revision history</h2>
      </div>
      <p className="mt-1 text-xs leading-5 text-[#687282]">Each restore creates another revision. Restored versions are saved as drafts.</p>
      {notice && <p role="status" className="mt-3 border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mt-3 border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
      <div className="mt-4 divide-y divide-[#edf0f3]">
        {loading ? (
          <p role="status" className="py-3 text-xs text-[#687282]">Loading revisions…</p>
        ) : revisions.length === 0 ? (
          <p className="py-3 text-xs text-[#687282]">No saved revisions yet. A snapshot is created when this story is changed.</p>
        ) : revisions.map((revision) => (
          <div key={revision.id} className="py-3">
            <p className="text-xs font-semibold text-[#344054]">
              {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(revision.createdAt))}
            </p>
            <p className="mt-1 text-[10px] text-[#77808c]">
              {revision.reason} · {revision.status} · {revision.changedBy}
            </p>
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => void restore(revision)}
              className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-bold text-[#244b80] hover:underline disabled:opacity-50"
            >
              <RotateCcw size={12} /> Restore as draft
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
