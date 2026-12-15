"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Save, Star } from "lucide-react";

type Article = { id: string; title: string; category: string };

export default function HomepageManager() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/homepage")
      .then(async (response) => {
        const result = await response.json() as { articles?: Article[]; featuredArticleIds?: string[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load homepage stories.");
        if (!active) return;
        setArticles(result.articles || []);
        setSelected((result.featuredArticleIds || []).filter((id) => result.articles?.some((article) => article.id === id)));
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load homepage stories.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function toggle(id: string) {
    setSelected((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : current.length < 7 ? [...current, id] : current);
    setError("");
  }

  function move(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= selected.length) return;
    setSelected((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/homepage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featuredArticleIds: selected }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Homepage settings could not be saved.");
      setNotice("Homepage featured stories updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Homepage settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const selectedArticles = selected.flatMap((id) => {
    const article = articles.find((item) => item.id === id);
    return article ? [article] : [];
  });

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Editorial controls</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Homepage manager</h2>
        <p className="mt-2 text-sm text-[#687282]">Choose and order up to seven published stories for the homepage hero.</p>
      </div>

      {notice && <p role="status" className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="border border-[#e1e5ea] bg-white">
          <div className="border-b border-[#e7eaee] px-5 py-4">
            <h3 className="text-sm font-bold text-[#111820]">Published stories</h3>
            <p className="mt-1 text-xs text-[#77808c]">Selected: {selected.length}/7</p>
          </div>
          {loading ? (
            <div role="status" className="space-y-3 p-5">{[0, 1, 2].map((item) => <div key={item} className="h-14 animate-pulse bg-[#f1f3f6]" />)}</div>
          ) : articles.length ? (
            <ul className="max-h-[560px] divide-y divide-[#edf0f3] overflow-y-auto">
              {articles.map((article) => (
                <li key={article.id} className="flex items-start gap-3 px-5 py-4">
                  <input
                    id={`homepage-${article.id}`}
                    type="checkbox"
                    checked={selected.includes(article.id)}
                    disabled={!selected.includes(article.id) && selected.length >= 7}
                    onChange={() => toggle(article.id)}
                    className="mt-1 h-4 w-4 accent-[#09234b]"
                  />
                  <label htmlFor={`homepage-${article.id}`} className="min-w-0 flex-1 cursor-pointer">
                    <span className="block text-sm font-semibold text-[#111820]">{article.title}</span>
                    <span className="mt-1 block text-[10px] uppercase tracking-[.1em] text-[#77808c]">{article.category}</span>
                  </label>
                  {selected.includes(article.id) && <Star size={15} className="shrink-0 fill-[#d1a944] text-[#d1a944]" />}
                </li>
              ))}
            </ul>
          ) : !loading ? (
            <p className="px-5 py-10 text-center text-sm text-[#687282]">Publish stories before selecting homepage features.</p>
          ) : null}
        </section>

        <section className="border border-[#e1e5ea] bg-white">
          <div className="border-b border-[#e7eaee] px-5 py-4">
            <h3 className="text-sm font-bold text-[#111820]">Hero order</h3>
            <p className="mt-1 text-xs text-[#77808c]">The first story is featured first; reorder with the arrows.</p>
          </div>
          {selectedArticles.length ? (
            <ol className="divide-y divide-[#edf0f3]">
              {selectedArticles.map((article, index) => (
                <li key={article.id} className="flex items-center gap-3 px-5 py-4">
                  <span className="font-serif text-xl font-bold text-[#9aa4b1]">{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1 text-sm font-semibold text-[#111820]">{article.title}</span>
                  <button type="button" aria-label={`Move ${article.title} up`} disabled={index === 0} onClick={() => move(index, -1)} className="grid h-8 w-8 place-items-center border border-[#d9dfe6] disabled:opacity-40"><ArrowUp size={14} /></button>
                  <button type="button" aria-label={`Move ${article.title} down`} disabled={index === selectedArticles.length - 1} onClick={() => move(index, 1)} className="grid h-8 w-8 place-items-center border border-[#d9dfe6] disabled:opacity-40"><ArrowDown size={14} /></button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-[#687282]">No custom story order. The homepage uses editor-featured stories.</p>
          )}
          <div className="border-t border-[#e7eaee] p-5">
            <button type="button" disabled={saving || loading} onClick={() => void save()} className="inline-flex h-11 items-center gap-2 bg-[#09234b] px-4 text-xs font-bold text-white hover:bg-[#173c6c] disabled:opacity-50">
              <Save size={15} /> {saving ? "Saving…" : "Save homepage order"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
