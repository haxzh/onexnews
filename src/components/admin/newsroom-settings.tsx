"use client";

import { FormEvent, useEffect, useState } from "react";
import { Save } from "lucide-react";

type Settings = {
  defaultAuthor: string;
  newsletterEnabled: boolean;
  newsletterIntro: string;
};

const defaults: Settings = {
  defaultAuthor: "ONEXNEWS Desk",
  newsletterEnabled: true,
  newsletterIntro: "A concise selection of newsroom stories, delivered to your inbox.",
};

export default function NewsroomSettings() {
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then(async (response) => {
        const result = await response.json() as { settings?: Settings; error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load newsroom settings.");
        if (active) setSettings({ ...defaults, ...result.settings });
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load newsroom settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Newsroom settings could not be saved.");
      setNotice("Newsroom settings saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Newsroom settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-7 border-b border-[#dfe3e8] pb-6">
        <p className="mb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Configuration</p>
        <h2 className="font-serif text-3xl font-bold tracking-[-.03em] text-[#111820] sm:text-4xl">Newsroom settings</h2>
        <p className="mt-2 text-sm text-[#687282]">Manage the default byline and public newsletter briefing.</p>
      </div>

      {notice && <p role="status" className="mb-4 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      <form onSubmit={save} className="max-w-2xl space-y-5 border border-[#e1e5ea] bg-white p-5 sm:p-7">
        <label className="block text-xs font-bold text-[#344054]">
          Default article author
          <input
            required
            minLength={2}
            maxLength={80}
            value={settings.defaultAuthor}
            onChange={(event) => setSettings((current) => ({ ...current, defaultAuthor: event.target.value }))}
            disabled={loading}
            className="mt-2 h-11 w-full border border-[#d9dfe6] bg-white px-3 text-sm text-[#111820] outline-none focus:border-[#536b8a] disabled:opacity-60"
          />
          <span className="mt-1 block text-[10px] font-normal text-[#8993a0]">Used for new stories left at the standard newsroom byline.</span>
        </label>

        <label className="flex items-start gap-3 border-y border-[#edf0f3] py-4 text-sm font-semibold text-[#344054]">
          <input
            type="checkbox"
            checked={settings.newsletterEnabled}
            onChange={(event) => setSettings((current) => ({ ...current, newsletterEnabled: event.target.checked }))}
            disabled={loading}
            className="mt-0.5 h-4 w-4 accent-[#09234b]"
          />
          <span>Show the newsletter signup on the homepage</span>
        </label>

        <label className="block text-xs font-bold text-[#344054]">
          Newsletter description
          <textarea
            maxLength={240}
            rows={3}
            value={settings.newsletterIntro}
            onChange={(event) => setSettings((current) => ({ ...current, newsletterIntro: event.target.value }))}
            disabled={loading}
            className="mt-2 w-full border border-[#d9dfe6] bg-white p-3 text-sm leading-6 text-[#111820] outline-none focus:border-[#536b8a] disabled:opacity-60"
          />
        </label>

        <button type="submit" disabled={saving || loading} className="inline-flex h-11 items-center gap-2 bg-[#09234b] px-4 text-xs font-bold text-white hover:bg-[#173c6c] disabled:opacity-50">
          <Save size={15} /> {saving ? "Saving…" : "Save settings"}
        </button>
      </form>
    </div>
  );
}
