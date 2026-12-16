"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import "./admin.css";
import {
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  ClipboardList,
  FileText,
  Globe2,
  Images,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PenSquare,
  Plus,
  Settings,
  ShieldCheck,
  Tags,
  X,
} from "lucide-react";

const navigationGroups = [
  {
    label: "Workspace",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/articles", label: "All articles", icon: FileText },
      { href: "/admin/articles/new", label: "Write a story", icon: PenSquare },
    ],
  },
  {
    label: "Publishing",
    items: [
      { href: "/admin/homepage", label: "Homepage", icon: LayoutTemplate },
      { href: "/admin/scheduling", label: "Scheduling", icon: CalendarClock },
      { href: "/admin/media", label: "Media library", icon: Images },
      { href: "/admin/taxonomy", label: "Categories & tags", icon: Tags },
    ],
  },
  {
    label: "Audience",
    items: [
      { href: "/admin/comments", label: "Comments", icon: MessageSquare },
      { href: "/admin/newsletter", label: "Subscribers", icon: Mail },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/activity", label: "Activity log", icon: ClipboardList },
    ],
  },
];

const navigation = navigationGroups.flatMap((group) => group.items);

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7fb2ff]";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const login = path === "/admin/login";
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("onexnews-admin-theme");
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = (theme: "light" | "dark") => {
      document.documentElement.dataset.adminTheme = theme;
      document.documentElement.classList.toggle("dark", theme === "dark");
    };

    if (savedTheme === "light" || savedTheme === "dark") {
      applyTheme(savedTheme);
    } else {
      applyTheme(systemTheme.matches ? "dark" : "light");
    }

    const syncSystemTheme = (event: MediaQueryListEvent) => {
      const saved = window.localStorage.getItem("onexnews-admin-theme");
      if (saved !== "light" && saved !== "dark") {
        applyTheme(event.matches ? "dark" : "light");
      }
    };
    systemTheme.addEventListener("change", syncSystemTheme);
    return () => systemTheme.removeEventListener("change", syncSystemTheme);
  }, []);

  useEffect(() => {
    if (login) return;

    let active = true;
    fetch("/api/admin/session")
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        if (!data.authenticated) router.replace("/admin/login");
        else setReady(true);
      })
      .catch(() => {
        if (active) router.replace("/admin/login");
      });

    return () => {
      active = false;
    };
  }, [login, router]);

  // Mobile drawer: Escape closes it, and the page behind does not scroll.
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setReady(false);
    router.replace("/admin/login");
    router.refresh();
  }

  if (login) return <div className="admin-theme">{children}</div>;

  if (!ready) {
    return (
      <div className="admin-theme grid min-h-screen place-items-center bg-[var(--admin-bg)]">
        <div className="flex flex-col items-center gap-5 rounded-3xl border border-[#e1e5ea] bg-white/80 px-10 py-9 shadow-[0_24px_60px_-24px_rgba(8,27,53,.35)] backdrop-blur">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#0b2a52] to-[#1d4ed8] text-xl font-black text-white shadow-lg">
            X
          </span>
          <span
            aria-hidden="true"
            className="h-6 w-6 animate-spin rounded-full border-2 border-[#d5dce8] border-t-[#1d4ed8] motion-reduce:animate-none"
          />
          <p className="text-sm font-semibold text-[#49617f]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  // Most specific match wins, so "/admin/articles/new" does not also light up "All articles".
  const activeHref = navigation
    .filter((item) =>
      item.href === "/admin" ? path === item.href : path === item.href || path.startsWith(`${item.href}/`),
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const currentPage = navigation.find((item) => item.href === activeHref);
  const pageTitle = currentPage?.label || "Editorial workspace";
  const todayLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date());

  return (
    <div className="admin-theme min-h-screen lg:flex">
      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col overflow-hidden bg-gradient-to-b from-[#061428] via-[#081b35] to-[#0b2a52] text-white shadow-2xl transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* decorative glows */}
        <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-[#1d4ed8]/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-20 h-64 w-64 rounded-full bg-[#d4a84b]/10 blur-3xl" />

        <div className="relative flex h-[84px] items-center justify-between border-b border-white/10 px-6">
          <Link
            href="/admin"
            className={`group flex items-center gap-3 ${FOCUS_RING}`}
            aria-label="ONEXNEWS editorial dashboard"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-white to-[#dbe6f7] text-[#081b35] shadow-[0_8px_20px_-6px_rgba(127,178,255,.6)] transition-transform duration-200 group-hover:scale-105">
              <span className="text-xl font-black tracking-tighter">X</span>
            </span>
            <span>
              <span className="block text-[15px] font-black tracking-[.1em]">ONEXNEWS</span>
              <span className="mt-1 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[.2em] text-white/50">
                <span className="h-1 w-1 rounded-full bg-[#d4a84b]" />
                Editorial desk
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`grid h-9 w-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white lg:hidden ${FOCUS_RING}`}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="relative min-h-0 flex-1 overflow-y-auto px-4 py-5" aria-label="Editorial navigation">
          {navigationGroups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <p className="px-3 pb-2 text-[9px] font-bold uppercase tracking-[.22em] text-white/35">{group.label}</p>
              <div className="grid gap-1">
                {group.items.map((item) => {
                  const active = item.href === activeHref;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all duration-200 ${FOCUS_RING} ${
                        active
                          ? "bg-gradient-to-r from-white/[.16] to-white/[.04] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)]"
                          : "text-white/70 hover:translate-x-0.5 hover:bg-white/[.06] hover:text-white"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-[#7fb2ff] shadow-[0_0_12px_rgba(127,178,255,.9)]"
                        />
                      )}
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${
                          active
                            ? "bg-gradient-to-br from-[#3b82f6] to-[#1d4ed8] text-white shadow-[0_6px_14px_-4px_rgba(59,130,246,.8)]"
                            : "bg-white/[.06] text-white/70 group-hover:bg-white/10 group-hover:text-white"
                        }`}
                      >
                        <Icon size={16} strokeWidth={1.9} />
                      </span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="relative border-t border-white/10 p-4">
          <div className="rounded-2xl border border-white/10 bg-white/[.05] p-3 backdrop-blur">
            <div className="flex items-center gap-3 px-1 pb-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#7fb2ff] to-[#1d4ed8] text-sm font-black text-white shadow-lg">
                A
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-bold">Administrator</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Secure session
                </span>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                className={`flex items-center justify-center gap-2 rounded-xl bg-white/[.07] px-3 py-2.5 text-xs font-semibold text-white/80 transition hover:bg-white/15 hover:text-white ${FOCUS_RING}`}
              >
                <Globe2 size={14} />
                Website
              </Link>
              <button
                type="button"
                onClick={logout}
                className={`flex items-center justify-center gap-2 rounded-xl bg-white/[.07] px-3 py-2.5 text-xs font-semibold text-white/80 transition hover:bg-rose-500/20 hover:text-rose-100 ${FOCUS_RING}`}
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-[#081b35]/60 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* ── Main column ─────────────────────────────────────────────── */}
      <div className="min-w-0 flex-1 bg-[radial-gradient(1100px_480px_at_85%_-10%,rgba(29,78,137,0.09),transparent)]">
        <header className="sticky top-0 z-20 border-b border-[#e1e5ea] bg-white/80 backdrop-blur-xl">
          <div aria-hidden="true" className="h-[3px] w-full bg-gradient-to-r from-[#081b35] via-[#1d4ed8] to-[#d4a84b]" />
          <div className="flex h-[72px] items-center gap-4 px-5 md:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full border border-[#d9dfe6] bg-white text-[#09234b] shadow-sm transition hover:bg-[#f3f5f8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>

            <div className="min-w-0">
              <p className="hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.16em] text-[#8993a0] sm:flex">
                ONEXNEWS
                <span aria-hidden="true">/</span>
                Editorial
              </p>
              <h1 className="mt-0.5 truncate font-serif text-lg font-bold leading-tight tracking-tight text-[#0b1f3a]">
                {pageTitle}
              </h1>
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <span className="hidden rounded-full border border-[#e1e5ea] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#52637d] shadow-sm md:inline-flex">
                {todayLabel}
              </span>
              <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 sm:flex">
                <ShieldCheck size={14} />
                Secure workspace
              </span>
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-full border border-[#d9dfe6] bg-white px-4 py-2 text-xs font-semibold text-[#09234b] shadow-sm transition hover:border-[#9db3d6] hover:bg-[#f3f7ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] lg:inline-flex"
              >
                View site <ArrowUpRight size={13} />
              </Link>
              <Link
                href="/admin/articles/new"
                className="group relative inline-flex h-10 items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-[#081b35] via-[#143a73] to-[#1d4ed8] px-3 text-xs font-bold text-white shadow-[0_10px_24px_-10px_rgba(29,78,216,.8)] transition-all duration-300 before:absolute before:inset-0 before:-translate-x-full before:bg-gradient-to-r before:from-transparent before:via-white/25 before:to-transparent before:transition-transform before:duration-700 hover:shadow-[0_14px_30px_-10px_rgba(29,78,216,.95)] hover:before:translate-x-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] sm:px-5"
              >
                <Plus size={15} className="relative" />
                <span className="relative hidden sm:inline">New story</span>
                <span className="sr-only sm:hidden">New story</span>
              </Link>
              <span
                aria-hidden="true"
                className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#7fb2ff] to-[#1d4ed8] text-sm font-black text-white shadow-md ring-2 ring-white"
              >
                A
              </span>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8 md:py-9">{children}</div>
      </div>
    </div>
  );
}