"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

type SubmissionState = "idle" | "submitting" | "success" | "error";

export default function NewsletterSection({ intro }: { intro?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<SubmissionState>("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json() as { message?: string; error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn't save your subscription. Please try again.");
      setState("success");
      setMessage(result.message || "You're subscribed to the ONEXNEWS briefing.");
      setEmail("");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "We couldn't save your subscription. Please try again.");
    }
  }

  return (
    <section id="newsletter" className="scroll-mt-24 bg-[#f3f4f6] px-5 py-14 sm:px-8 sm:py-16 dark:bg-slate-900">
      <div className="mx-auto grid max-w-7xl gap-8 border-y border-[#d1d5db] py-9 md:grid-cols-[1fr_auto] md:items-center dark:border-slate-700">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#1d4ed8] dark:text-blue-300">
            The ONEXNEWS briefing
          </p>
          <h2 className="mt-3 font-serif text-3xl font-semibold tracking-[-.03em] text-[#111827] sm:text-4xl dark:text-slate-100">
            A sharper view, delivered.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#4b5563] dark:text-slate-300">
            {intro || "A concise selection of newsroom stories, delivered to your inbox."}
          </p>
        </div>

        <form onSubmit={submit} className="w-full md:w-[min(100%,440px)]">
          <label htmlFor="newsletter-email" className="sr-only">Email address</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="newsletter-email"
              type="email"
              name="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Your email address"
              disabled={state === "submitting"}
              className="h-12 min-w-0 flex-1 border border-[#9ca3af] bg-white px-4 text-sm text-[#111827] outline-none placeholder:text-[#6b7280] focus:border-[#0b1f3a] focus:ring-2 focus:ring-[#1d4ed8]/25 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={state === "submitting" || !email.trim()}
              className="inline-flex h-12 items-center justify-center gap-2 bg-[#0b1f3a] px-5 text-xs font-bold uppercase tracking-[.12em] text-white transition hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {state === "submitting" ? "Subscribing…" : "Subscribe"}
              {state === "success" ? <CheckCircle2 size={15} /> : <ArrowRight size={15} />}
            </button>
          </div>
          <p
            role={state === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`mt-3 min-h-5 text-xs ${state === "error" ? "text-red-700 dark:text-red-300" : "text-[#4b5563] dark:text-slate-300"}`}
          >
            {message || "You can unsubscribe at any time."}
          </p>
        </form>
      </div>
    </section>
  );
}
