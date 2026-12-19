"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import onexLogo from "../../../assets/logoonexnews/onex logo.png";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed.");
      router.replace("/admin");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f3f5f8] px-4 py-8 text-[#111820] sm:px-6">
      <div className="grid w-full max-w-[980px] overflow-hidden border border-[#e1e5ea] bg-white shadow-[0_24px_70px_rgba(8,27,53,.12)] lg:grid-cols-[1fr_.9fr]">
        <section className="relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#081b35] p-7 text-white sm:p-10 lg:min-h-[620px] lg:p-12">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full border border-white/10" />
          <div className="relative flex items-center gap-3">
            <Image src={onexLogo} alt="" width={44} height={44} className="h-11 w-11 object-contain" />
            <div>
              <p className="text-sm font-black tracking-[.08em]">ONEXNEWS</p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[.18em] text-white/50">Editorial desk</p>
            </div>
          </div>
          <div className="relative mt-10 max-w-md">
            <p className="mb-4 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#c5d5e8]">
              <ShieldCheck size={14} /> Secure administrator access
            </p>
            <h1 className="font-serif text-4xl font-bold leading-[1.05] tracking-[-.03em] sm:text-5xl">
              The newsroom, in your hands.
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/65">
              Sign in to prepare stories, manage media and keep ONEXNEWS moving.
            </p>
          </div>
          <p className="relative mt-10 text-[9px] font-semibold uppercase tracking-[.16em] text-white/35">
            Independent reporting. Clear perspective.
          </p>
        </section>

        <section className="flex items-center px-6 py-9 sm:px-10 lg:px-12">
          <div className="mx-auto w-full max-w-sm">
            <p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#536b8a]">Editorial workspace</p>
            <h2 className="mt-3 font-serif text-3xl font-bold tracking-[-.03em] text-[#111820]">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-[#687282]">Sign in to manage stories, images and publishing.</p>

            <form onSubmit={submit} className="mt-8 space-y-5">
              <label className="block text-xs font-bold text-[#344054]">
                Admin email
                <input
                  required
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 h-12 w-full border border-[#d9dfe6] px-4 text-sm outline-none transition focus:border-[#536b8a] focus:ring-2 focus:ring-[#536b8a]/10"
                  placeholder="editor@example.com"
                />
              </label>
              <label className="block text-xs font-bold text-[#344054]">
                Password
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 h-12 w-full border border-[#d9dfe6] px-4 text-sm outline-none transition focus:border-[#536b8a] focus:ring-2 focus:ring-[#536b8a]/10"
                  placeholder="Enter your password"
                />
              </label>
              {error && <p role="alert" className="border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">{error}</p>}
              <button
                disabled={busy}
                className="flex h-12 w-full items-center justify-center gap-2 bg-[#09234b] text-sm font-bold text-white transition hover:bg-[#173c6c] disabled:opacity-60"
              >
                <LockKeyhole size={15} /> {busy ? "Signing in..." : "Sign in to dashboard"}
              </button>
            </form>

            <p className="mt-6 border-t border-[#edf0f3] pt-5 text-[10px] leading-5 text-[#8993a0]">
              Administrator credentials are configured securely through environment variables.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
