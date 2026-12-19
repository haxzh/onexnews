"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import "./admin.css";
import AdminThemeToggle from "@/components/admin/admin-theme-toggle";
import onexLogo from "../../assets/logoonexnews/onex logo.png";
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarClock,
  ChevronDown,
  Command,
  ClipboardList,
  FileText,
  Globe2,
  Images,
  Keyboard,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PenSquare,
  Plus,
  Search,
  Settings,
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
const searchItems = [
  ...navigation.map((item) => ({ ...item, keywords: `${item.label} ${item.href}` })),
  { href: "/admin/taxonomy", label: "Authors", icon: PenSquare, keywords: "authors writers contributors" },
  { href: "/admin/settings", label: "Newsroom settings", icon: Settings, keywords: "settings configuration" },
];

type PaletteArticle = {
  _id: string;
  title: string;
  author?: string;
  category?: string;
  tags?: string[];
};

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7fb2ff]";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const login = path === "/admin/login";
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchArticles, setSearchArticles] = useState<PaletteArticle[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");

  useEffect(() => {
    queueMicrotask(() => setCollapsed(window.localStorage.getItem("onexnews-admin-sidebar") === "collapsed"));
    queueMicrotask(() => {
      setTodayLabel(new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(new Date()));
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    queueMicrotask(() => {
      setSearchLoading(true);
      setSearchError("");
    });
    fetch("/api/admin/articles")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to search articles.");
        if (active) setSearchArticles(Array.isArray(data.articles) ? data.articles : []);
      })
      .catch((cause) => {
        if (active) setSearchError(cause instanceof Error ? cause.message : "Unable to search articles.");
      })
      .finally(() => {
        if (active) setSearchLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchOpen]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("onexnews-admin-theme");
    const applyTheme = (theme: "light" | "dark") => {
      document.documentElement.dataset.adminTheme = theme;
      document.documentElement.classList.toggle("dark", theme === "dark");
    };

    applyTheme(savedTheme === "dark" ? "dark" : "light");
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
      <div className="admin-theme grid min-h-screen place-items-center px-5">
        <div role="status" aria-label="Loading ONEXNEWS editorial workspace" className="admin-card w-full max-w-sm p-7">
          <div className="mb-8 flex items-center gap-3">
            <Image src={onexLogo} alt="" width={40} height={40} className="h-10 w-10 object-contain" />
            <div className="flex-1">
              <div className="admin-skeleton h-3 w-28" />
              <div className="admin-skeleton mt-2 h-2 w-20" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="admin-skeleton h-3 w-4/5" />
            <div className="admin-skeleton h-3 w-full" />
            <div className="admin-skeleton h-3 w-2/3" />
          </div>
          <span className="sr-only">Loading editorial workspace</span>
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
  const currentGroup = navigationGroups.find((group) =>
    group.items.some((item) => item.href === activeHref),
  )?.label || "Workspace";
  const filteredSearchItems = searchItems.filter((item) =>
    `${item.label} ${item.keywords}`.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );
  const filteredSearchArticles = searchArticles.filter((article) =>
    `${article.title} ${article.author || ""} ${article.category || ""} ${article.tags?.join(" ") || ""}`
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase()),
  ).slice(0, 6);

  return (
    <div className="admin-theme min-h-screen lg:flex">
      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-[100dvh] w-[min(88vw,280px)] flex-col overflow-hidden border-r border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] shadow-[var(--admin-shadow-lg)] transition-all duration-300 lg:sticky lg:top-0 lg:h-[100dvh] lg:translate-x-0 lg:shadow-none ${
          collapsed ? "lg:w-[76px]" : "lg:w-[256px]"
        } ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className={`relative flex h-[72px] shrink-0 items-center justify-between border-b border-[var(--admin-border)] px-4 ${collapsed ? "lg:justify-center lg:px-2" : ""}`}>
          <Link
            href="/admin"
            className={`group flex min-w-0 items-center gap-3 ${FOCUS_RING}`}
            aria-label="ONEXNEWS editorial dashboard"
          >
            <Image
              src={onexLogo}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <span className={`min-w-0 transition-all ${collapsed ? "lg:hidden" : ""}`}>
              <span className="block truncate text-[14px] font-extrabold tracking-[.08em]">ONEXNEWS</span>
              <span className="mt-1 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[.16em] text-[var(--admin-text-muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Press box
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={`grid h-9 w-9 place-items-center rounded-lg text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)] lg:hidden ${FOCUS_RING}`}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav
          className={`admin-sidebar-scroll relative min-h-0 flex-1 overflow-y-auto overscroll-contain py-5 ${collapsed ? "px-2 lg:px-2" : "px-3"}`}
          aria-label="Editorial navigation"
        >
          {navigationGroups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <p className={`px-3 pb-2 text-[9px] font-bold uppercase tracking-[.18em] text-[var(--admin-text-faint)] ${collapsed ? "lg:hidden" : ""}`}>{group.label}</p>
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
                      title={collapsed ? item.label : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-all duration-200 ${FOCUS_RING} ${collapsed ? "lg:justify-center lg:px-0" : ""} ${
                        active
                          ? "bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"
                          : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)]"
                      }`}
                    >
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${
                          active
                            ? "bg-[var(--admin-accent)] text-white"
                            : "text-[var(--admin-text-muted)] group-hover:bg-[var(--admin-border)]"
                        }`}
                      >
                        <Icon size={16} strokeWidth={1.9} />
                      </span>
                      <span className={collapsed ? "lg:hidden" : ""}>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className={`relative shrink-0 border-t border-[var(--admin-border)] p-3 ${collapsed ? "lg:px-2" : ""}`}>
          <div className={`mb-3 flex items-center gap-2 ${collapsed ? "lg:flex-col" : ""}`}>
            <AdminThemeToggle compact />
            <Link
              href="/"
              title="View website"
              aria-label="View website"
              className={`flex h-9 items-center justify-center gap-2 rounded-lg border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)] ${collapsed ? "w-9" : "flex-1"}`}
            >
              <Globe2 size={15} />
              <span className={collapsed ? "lg:hidden" : ""}>Website</span>
            </Link>
          </div>
          <div className={`flex items-center gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card-subtle)] p-2.5 ${collapsed ? "lg:justify-center lg:border-transparent lg:bg-transparent lg:p-0" : ""}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-xs font-bold text-[var(--admin-accent)]">A</span>
            <span className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <span className="block truncate text-xs font-bold">Administrator</span>
              <span className="mt-0.5 block truncate text-[10px] text-[var(--admin-text-muted)]">Editorial workspace</span>
            </span>
          </div>
          <div className={`mt-2 ${collapsed ? "lg:hidden" : ""}`}>
            <button
              type="button"
              onClick={logout}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold text-[var(--admin-text-muted)] transition hover:bg-red-50 hover:text-[var(--admin-danger)]"
            >
              <LogOut size={14} /> <span className={collapsed ? "lg:hidden" : ""}>Sign out</span>
            </button>
          </div>
          {collapsed && (
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              className="hidden h-9 w-9 place-items-center rounded-lg text-[var(--admin-text-muted)] transition hover:bg-red-50 hover:text-[var(--admin-danger)] lg:grid"
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-sm lg:hidden"
        />
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-[var(--admin-border)] bg-[color-mix(in_srgb,var(--admin-card)_92%,transparent)] backdrop-blur-xl">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-lg border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <button
              type="button"
              onClick={() => {
                const nextCollapsed = !collapsed;
                setCollapsed(nextCollapsed);
                window.localStorage.setItem("onexnews-admin-sidebar", nextCollapsed ? "collapsed" : "expanded");
              }}
              className="hidden h-9 w-9 place-items-center rounded-lg text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)] lg:grid"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>

            <div className="min-w-0">
              <p className="hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.13em] text-[var(--admin-text-faint)] sm:flex">
                ONEXNEWS <span aria-hidden="true">/</span> {currentGroup}
              </p>
              <h1 className="mt-0.5 truncate text-[15px] font-bold leading-tight tracking-tight text-[var(--admin-text)] sm:text-base">
                {pageTitle}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="ml-auto hidden h-9 w-full max-w-[290px] items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 text-left text-xs text-[var(--admin-text-faint)] transition hover:border-[var(--admin-border-strong)] hover:text-[var(--admin-text-muted)] md:flex"
              aria-haspopup="dialog"
              aria-label="Search articles, authors, and settings"
            >
              <Search size={15} />
              <span className="flex-1">Search articles, authors...</span>
              <kbd className="inline-flex items-center gap-1 rounded border border-[var(--admin-border)] px-1.5 py-0.5 text-[10px] font-medium">
                <Command size={10} /> K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="grid h-9 w-9 place-items-center rounded-lg text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] md:hidden"
            >
              <Search size={17} />
            </button>
            <span className="hidden whitespace-nowrap text-xs font-medium text-[var(--admin-text-muted)] xl:block">{todayLabel}</span>
            <Link
              href="/admin/comments"
              aria-label="Review comments"
              title="Review comments"
              className="relative grid h-9 w-9 place-items-center rounded-lg text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)]"
            >
              <Bell size={17} />
            </Link>
            <Link
              href="/admin/articles/new"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--admin-accent)] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--admin-accent-hover)] sm:px-3.5"
            >
              <Plus size={15} />
              <span className="hidden sm:inline">New article</span>
              <span className="sr-only sm:hidden">New article</span>
            </Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((current) => !current)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label="Administrator menu"
                className="flex h-9 items-center gap-1.5 rounded-full border border-[var(--admin-border)] bg-[var(--admin-card)] p-1 pr-2 transition hover:border-[var(--admin-border-strong)]"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--admin-accent-soft)] text-[11px] font-bold text-[var(--admin-accent)]">A</span>
                <ChevronDown size={13} className="text-[var(--admin-text-muted)]" />
              </button>
              {profileOpen && (
                <>
                  <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close account menu" onClick={() => setProfileOpen(false)} />
                  <div role="menu" className="absolute right-0 top-12 z-40 w-56 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-2 shadow-[var(--admin-shadow-lg)]">
                    <div className="border-b border-[var(--admin-border)] px-3 py-2.5">
                      <p className="text-xs font-bold text-[var(--admin-text)]">Administrator</p>
                      <p className="mt-1 text-[11px] text-[var(--admin-text-muted)]">ONEXNEWS editorial desk</p>
                    </div>
                    <Link role="menuitem" href="/admin/settings" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--admin-text-muted)] hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)]">
                      <Settings size={14} /> Account settings
                    </Link>
                    <Link role="menuitem" href="/" target="_blank" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--admin-text-muted)] hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)]">
                      <Globe2 size={14} /> View website
                    </Link>
                    <button role="menuitem" type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--admin-danger)] hover:bg-red-50">
                      <LogOut size={14} /> Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1560px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-9">{children}</main>
      </div>
      {searchOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/45 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSearchOpen(false);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="admin-command-title" className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] shadow-[var(--admin-shadow-lg)]">
            <h2 id="admin-command-title" className="sr-only">Search the newsroom</h2>
            <label className="flex h-14 items-center gap-3 border-b border-[var(--admin-border)] px-4">
              <Search size={18} className="text-[var(--admin-text-faint)]" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search articles, authors, settings..."
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-[var(--admin-text)] outline-none placeholder:text-[var(--admin-text-faint)]"
              />
              <kbd className="rounded border border-[var(--admin-border)] px-1.5 py-1 text-[10px] text-[var(--admin-text-faint)]">ESC</kbd>
            </label>
            <div className="max-h-[min(60vh,440px)] overflow-y-auto p-2">
              {searchError && <p role="alert" className="m-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{searchError}</p>}
              <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[.15em] text-[var(--admin-text-faint)]">Articles</p>
              {searchLoading ? (
                <div role="status" aria-label="Searching articles" className="space-y-2 px-2 pb-2">
                  {[0, 1, 2].map((item) => <div key={item} className="admin-skeleton h-11 w-full" />)}
                </div>
              ) : filteredSearchArticles.length ? filteredSearchArticles.map((article) => (
                <Link key={article._id} href={`/admin/articles/${article._id}`} onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)]">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--admin-card-subtle)] text-[var(--admin-text-muted)]"><FileText size={15} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">{article.title}</span>
                    <span className="mt-0.5 block truncate text-[10px] text-[var(--admin-text-faint)]">{article.author || "ONEXNEWS Desk"} · {article.category || "Uncategorized"}{article.tags?.length ? ` · ${article.tags.slice(0, 2).join(", ")}` : ""}</span>
                  </span>
                  <ArrowUpRight size={14} className="shrink-0 text-[var(--admin-text-faint)]" />
                </Link>
              )) : !searchLoading && searchQuery.trim() ? (
                <p className="px-3 pb-3 text-xs text-[var(--admin-text-muted)]">No matching articles found.</p>
              ) : null}
              <div className="mt-1 border-t border-[var(--admin-border)] pt-1">
              <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[.15em] text-[var(--admin-text-faint)]">Quick navigation</p>
              {filteredSearchItems.length ? filteredSearchItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={`${item.href}-${item.label}`} href={item.href} onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                  }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--admin-text-muted)] transition hover:bg-[var(--admin-card-subtle)] hover:text-[var(--admin-text)]">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><Icon size={15} /></span>
                    <span className="flex-1">{item.label}</span>
                    <ArrowUpRight size={14} className="text-[var(--admin-text-faint)]" />
                  </Link>
                );
              }) : <p className="px-3 py-5 text-center text-xs text-[var(--admin-text-muted)]">No matching sections found.</p>}
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-[var(--admin-border)] px-4 py-3 text-[10px] text-[var(--admin-text-faint)]">
              <Keyboard size={13} /> Use Ctrl K to open search <span className="ml-auto">ONEXNEWS CMS</span>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}