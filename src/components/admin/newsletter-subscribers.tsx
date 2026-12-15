"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, UserMinus, UserPlus } from "lucide-react";

type Subscriber = {
  id: string;
  email: string;
  status: "active" | "unsubscribed";
  source?: string;
  createdAt: string;
};

export default function NewsletterSubscribers() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "unsubscribed">("active");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSubscribers = useCallback(async (signal?: AbortSignal) => {
    const query = filter === "all" ? "" : `?status=${filter}`;
    const response = await fetch(`/api/admin/subscribers${query}`, { signal });
    const result = await response.json() as { subscribers?: Subscriber[]; error?: string };
    if (!response.ok) throw new Error(result.error || "Unable to load subscribers.");
    return result.subscribers || [];
  }, [filter]);

  useEffect(() => {
    const controller = new AbortController();
    loadSubscribers(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setSubscribers(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Unable to load subscribers.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadSubscribers]);

  async function setStatus(subscriber: Subscriber, status: Subscriber["status"]) {
    setBusy(subscriber.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/subscribers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: subscriber.id, status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Unable to update subscriber.");
      setSubscribers((current) => current.filter((item) => item.id !== subscriber.id));
      setNotice(`${subscriber.email} is now ${status}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update subscriber.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Audience</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Newsletter subscribers</h2>
        <p className="mt-2 text-sm text-[#687282]">Review signups and manage subscription status. Email delivery is not configured.</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter subscribers">
        {(["active", "unsubscribed", "all"] as const).map((value) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => { setLoading(true); setFilter(value); }} className={`border px-3 py-2 text-xs font-semibold ${filter === value ? "border-[#09234b] bg-[#09234b] text-white" : "border-[#d9dfe6] bg-white text-[#465264]"}`}>
            {value === "all" ? "All subscribers" : value}
          </button>
        ))}
      </div>

      {notice && <p role="status" className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <section aria-label="Newsletter subscriber list" className="divide-y divide-[#e7eaee] border border-[#e1e5ea] bg-white">
        {loading ? (
          <div role="status" aria-label="Loading subscribers" className="space-y-3 p-5">{[0, 1, 2].map((item) => <div key={item} className="h-14 animate-pulse bg-[#f1f3f6]" />)}</div>
        ) : subscribers.length ? subscribers.map((subscriber) => (
          <article key={subscriber.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
            <div className="grid h-9 w-9 shrink-0 place-items-center border border-[#e1e5ea] bg-[#f7f8fa] text-[#536b8a]">
              <Mail size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#111820]">{subscriber.email}</p>
              <p className="mt-1 text-[10px] text-[#77808c]">
                Joined {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(subscriber.createdAt))}
                {subscriber.source ? ` · ${subscriber.source}` : ""}
              </p>
            </div>
            <span className={`w-fit px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.1em] ${subscriber.status === "active" ? "bg-[#edf4ef] text-[#2e6044]" : "bg-[#f1f3f6] text-[#687282]"}`}>
              {subscriber.status}
            </span>
            <button type="button" disabled={busy === subscriber.id} onClick={() => void setStatus(subscriber, subscriber.status === "active" ? "unsubscribed" : "active")} className="inline-flex items-center gap-1.5 border border-[#d9dfe6] px-3 py-2 text-[10px] font-bold text-[#465264] hover:border-[#536b8a] disabled:opacity-50">
              {subscriber.status === "active" ? <><UserMinus size={13} /> Unsubscribe</> : <><UserPlus size={13} /> Reactivate</>}
            </button>
          </article>
        )) : (
          <div className="px-6 py-12 text-center text-sm text-[#687282]">No subscribers found in this list.</div>
        )}
      </section>
    </div>
  );
}
