"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowRightLeft, Tag } from "lucide-react";

type TaxonomyItem = { _id: string; count: number };
type Taxonomy = { categories: TaxonomyItem[]; authors: TaxonomyItem[]; tags: TaxonomyItem[] };
type Kind = "category" | "author" | "tag";

const groups: Array<{ key: keyof Taxonomy; title: string; kind: Kind }> = [
  { key: "categories", title: "Categories", kind: "category" },
  { key: "authors", title: "Authors", kind: "author" },
  { key: "tags", title: "Tags", kind: "tag" },
];

export default function TaxonomyManager() {
  const [data, setData] = useState<Taxonomy>({ categories: [], authors: [], tags: [] });
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<Kind>("tag");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch("/api/admin/taxonomy", { signal });
    const result = await response.json() as Taxonomy & { error?: string };
    if (!response.ok) throw new Error(result.error || "Unable to load editorial taxonomy.");
    return result;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    reload(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((cause) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Unable to load editorial taxonomy.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);

  async function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/taxonomy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: kind, from, to }),
      });
      const result = await response.json() as { error?: string; updated?: number };
      if (!response.ok) throw new Error(result.error || "Unable to rename this item.");
      setNotice(`Renamed across ${result.updated || 0} articles.`);
      setFrom("");
      setTo("");
      setData(await reload());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to rename this item.");
    } finally {
      setSaving(false);
    }
  }

  const selectedItems = groups.find((group) => group.kind === kind)?.key;

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Content organization</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Categories, authors & tags</h2>
        <p className="mt-2 text-sm text-[#687282]">Rename an item to update all articles that use it. Article counts include drafts and published stories.</p>
      </div>

      {notice && <p role="status" className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <form onSubmit={rename} className="mb-5 grid gap-3 border border-[#e1e5ea] bg-white p-4 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="block text-xs font-bold text-[#344054]">
          Item type
          <select value={kind} onChange={(event) => { setKind(event.target.value as Kind); setFrom(""); }} className="mt-2 h-10 w-full border border-[#d9dfe6] bg-white px-2 text-xs">
            {groups.map((group) => <option key={group.kind} value={group.kind}>{group.title}</option>)}
          </select>
        </label>
        <label className="block text-xs font-bold text-[#344054]">
          Current name
          <select required value={from} onChange={(event) => setFrom(event.target.value)} className="mt-2 h-10 w-full border border-[#d9dfe6] bg-white px-2 text-xs">
            <option value="">Select an item</option>
            {(selectedItems ? data[selectedItems] : []).map((item) => <option key={item._id} value={item._id}>{item._id}</option>)}
          </select>
        </label>
        <label className="block text-xs font-bold text-[#344054]">
          New name
          <input required minLength={1} maxLength={80} value={to} onChange={(event) => setTo(event.target.value)} className="mt-2 h-10 w-full border border-[#d9dfe6] px-3 text-xs" />
        </label>
        <button type="submit" disabled={saving || loading || !from || !to.trim()} className="inline-flex h-10 items-center justify-center gap-2 bg-[#09234b] px-4 text-xs font-bold text-white disabled:opacity-50">
          <ArrowRightLeft size={14} /> {saving ? "Updating…" : "Rename"}
        </button>
      </form>

      {loading ? (
        <div role="status" aria-label="Loading taxonomy" className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-52 animate-pulse bg-[#f1f3f6]" />)}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {groups.map((group) => (
            <section key={group.key} className="border border-[#e1e5ea] bg-white">
              <div className="flex items-center justify-between border-b border-[#e7eaee] px-4 py-3">
                <h3 className="text-sm font-bold text-[#111820]">{group.title}</h3>
                <span className="text-[10px] text-[#77808c]">{data[group.key].length} total</span>
              </div>
              {data[group.key].length ? (
                <ul className="max-h-80 divide-y divide-[#edf0f3] overflow-y-auto">
                  {data[group.key].map((item) => (
                    <li key={item._id} className="flex items-center gap-2 px-4 py-2.5">
                      <Tag size={13} className="shrink-0 text-[#8993a0]" />
                      <button type="button" onClick={() => { setKind(group.kind); setFrom(item._id); }} className="min-w-0 flex-1 truncate text-left text-xs font-medium text-[#465264] hover:text-[#244b80]">{item._id}</button>
                      <span className="text-[10px] text-[#8993a0]">{item.count}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-4 py-8 text-center text-xs text-[#687282]">No {group.title.toLowerCase()} yet.</p>}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
