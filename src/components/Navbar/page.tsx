"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu, Search, X } from "lucide-react";
import SiteSearchOverlay from "@/components/layout/site-search-overlay";
import ThemeToggle from "@/components/layout/theme-toggle";
import onexLogo from "../../assets/logoonexnews/onex logo.png";

type NavigationSection = {
  name: string;
  href: string;
  submenu?: { name: string; href: string }[];
};

// Route spelling must match the folders in src/app (spaces / capitals included).
// To bring back the Education dropdown, add:
//   submenu: EDUCATION_PROGRAMS.map((name) => ({ name, href: `/Education?q=${encodeURIComponent(name)}` }))
const sections: NavigationSection[] = [
  { name: "Latest News", href: "/latest-news" },
  { name: "Education", href: "/Education" },
  { name: "Real Estate", href: "/Real Estate" },
  { name: "Events", href: "/Events" },
  { name: "Assets", href: "/Assets" },
  { name: "Photo & Gallery", href: "/Photo & Gallery" },
  { name: "Corporate News", href: "/corporate-news" },
  { name: "CSR Activity", href: "/csr-activity" },
];

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]";

export default function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [todayLabel, setTodayLabel] = useState("");
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);

  // Date is set on the client to avoid a server/client hydration mismatch.
  useEffect(() => {
    setTodayLabel(
      new Intl.DateTimeFormat("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date()),
    );
  }, []);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  // Ctrl/Cmd + K opens search from anywhere.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMobileOpen(false);
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Drawer: scroll lock, focus trap, Escape to close, return focus.
  useEffect(() => {
    if (!mobileOpen) return;

    const menuButton = menuButtonRef.current;
    document.body.style.overflow = "hidden";
    drawerRef.current?.querySelector<HTMLElement>("button, a, summary")?.focus();

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;

      const items = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), summary"),
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
      menuButton?.focus();
    };
  }, [mobileOpen]);

  function openSearch() {
    setMobileOpen(false);
    setSearchOpen(true);
  }

  function isActiveSection(section: NavigationSection) {
    if (pathname === "/" && section.name === "Latest News") return true;
    const currentPath = decodeURIComponent(pathname).toLowerCase();
    const targetPath = decodeURIComponent(section.href.split("?")[0]).toLowerCase();
    return currentPath === targetPath || currentPath.startsWith(`${targetPath}/`);
  }

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full bg-white/90 text-[#111827] backdrop-blur-xl transition-shadow duration-300 dark:bg-slate-950/90 dark:text-slate-100 ${
          isScrolled
            ? "shadow-[0_10px_30px_-12px_rgba(11,31,58,0.28)]"
            : "shadow-none"
        }`}
      >
        {/* ── Utility bar (collapses on scroll) ───────────────────────── */}
        <div
          className={`hidden overflow-hidden bg-[#0b1f3a] text-white transition-all duration-300 ease-out lg:block dark:bg-slate-900 ${
            isScrolled ? "max-h-0 opacity-0" : "max-h-10 opacity-100"
          }`}
        >
          <div className="mx-auto flex h-9 max-w-[1600px] items-center justify-between px-4 text-[11px] sm:px-7 lg:px-10">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-2 font-semibold uppercase tracking-[.16em] text-white/90">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Live newsroom
              </span>
              <span aria-hidden="true" className="h-3 w-px bg-white/25" />
              <span className="min-h-[1em] text-white/70" suppressHydrationWarning>
                {todayLabel}
              </span>
            </div>
            <div className="flex items-center gap-6 font-medium text-white/80">
              <Link href="/Photo & Gallery" className={`transition hover:text-white ${FOCUS_RING}`}>
                Media Library
              </Link>
              <Link
                href="/latest-news"
                className={`inline-flex items-center gap-1 transition hover:text-white ${FOCUS_RING}`}
              >
                All coverage <ArrowUpRight size={12} />
              </Link>
            </div>
          </div>
        </div>

        {/* ── Brand row ───────────────────────────────────────────────── */}
        <div className="border-b border-[#e5e9f0] dark:border-slate-800">
          <div
            className={`mx-auto grid max-w-[1600px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 transition-all duration-300 sm:px-7 md:gap-8 lg:px-10 ${
              isScrolled ? "h-[58px]" : "h-[72px]"
            }`}
          >
            <Link href="/" aria-label="ONEXNEWS home" className={`group flex shrink-0 items-center gap-3 ${FOCUS_RING}`}>
              <Image
                src={onexLogo}
                alt=""
                preload
                className={`site-logo object-contain transition-all duration-300 ${
                  isScrolled ? "h-8 w-11" : "h-10 w-14 sm:h-11 sm:w-16"
                }`}
              />
              <span aria-hidden="true" className="h-8 w-px bg-gradient-to-b from-transparent via-[#c9d4e3] to-transparent dark:via-slate-600" />
              <span className="leading-none">
                <span className="block whitespace-nowrap font-sans text-[11px] font-extrabold tracking-[.22em] text-[#0b1f3a] dark:text-white sm:text-xs">
                  PRESS BOX
                </span>
                <span className="mt-1 hidden whitespace-nowrap text-[9px] font-medium uppercase tracking-[.2em] text-[#7a8aa3] sm:block dark:text-slate-400">
                  Stories that matter
                </span>
              </span>
            </Link>

            {/* Search pill (md+) opens the full overlay */}
            <div className="hidden justify-center md:flex">
              <button
                ref={searchButtonRef}
                type="button"
                onClick={openSearch}
                aria-label="Open search"
                aria-haspopup="dialog"
                aria-expanded={searchOpen}
                className={`group flex h-11 w-full max-w-[460px] items-center gap-3 rounded-full border border-[#dfe5ee] bg-[#f5f7fb] px-4 text-left text-[13px] text-[#6b7a90] shadow-[inset_0_1px_0_rgba(255,255,255,.8)] transition hover:border-[#b9c6da] hover:bg-white hover:shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-500 dark:hover:bg-slate-800 ${FOCUS_RING}`}
              >
                <Search size={17} className="shrink-0 text-[#0b1f3a] dark:text-slate-200" />
                <span className="flex-1 truncate">Search news, stories and multimedia</span>
                <kbd className="hidden rounded-md border border-[#d5dce8] bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[#6b7a90] lg:inline-block dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <div className="col-start-3 flex items-center justify-end gap-2 sm:gap-3 md:col-auto">
              <button
                type="button"
                onClick={openSearch}
                aria-label="Open search"
                aria-haspopup="dialog"
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#0b1f3a] transition hover:bg-[#eef2f8] md:hidden dark:text-slate-100 dark:hover:bg-slate-800 ${FOCUS_RING}`}
              >
                <Search size={20} />
              </button>

              <ThemeToggle />

              <Link
                href="/#newsletter"
                className={`group relative hidden h-10 items-center gap-2 overflow-hidden rounded-full bg-[#0b1f3a] px-5 text-[11px] font-bold uppercase tracking-[.16em] text-white shadow-[0_8px_20px_-8px_rgba(11,31,58,.7)] transition hover:bg-[#1d4ed8] hover:shadow-[0_10px_24px_-8px_rgba(29,78,216,.75)] sm:inline-flex ${FOCUS_RING}`}
              >
                Subscribe
                <ArrowUpRight
                  size={14}
                  className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </Link>

              <button
                ref={menuButtonRef}
                type="button"
                aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation-drawer"
                onClick={() => setMobileOpen((open) => !open)}
                className={`grid h-10 w-10 place-items-center rounded-full border border-[#d5dce8] text-[#0b1f3a] transition hover:bg-[#eef2f8] xl:hidden dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800 ${FOCUS_RING}`}
              >
                {mobileOpen ? <X size={19} /> : <Menu size={19} />}
              </button>
            </div>
          </div>
        </div>

        {/* ── Category navigation (xl+) ───────────────────────────────── */}
        <nav aria-label="Main navigation" className="hidden border-b border-[#e5e9f0] xl:block dark:border-slate-800">
          <div className="mx-auto max-w-[1600px] px-4 sm:px-7 lg:px-10">
            <ul className="flex items-center gap-x-8">
              {sections.map((section) => {
                const active = isActiveSection(section);
                return (
                  <li key={section.name} className="group/item relative flex items-center">
                    <Link
                      href={section.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex h-11 items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold uppercase tracking-[.1em] transition-colors ${FOCUS_RING} after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-left after:rounded-full after:bg-[#1d4ed8] after:transition-transform after:duration-300 ${
                        active
                          ? "text-[#0b1f3a] after:scale-x-100 dark:text-white"
                          : "text-[#52637d] after:scale-x-0 hover:text-[#0b1f3a] hover:after:scale-x-100 dark:text-slate-400 dark:hover:text-white"
                      }`}
                    >
                      {section.name === "Latest News" && (
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                      )}
                      {section.name}
                      {section.submenu && <ChevronDown size={13} aria-hidden="true" />}
                    </Link>

                    {section.submenu && (
                      <div className="invisible absolute left-0 top-full z-50 w-72 translate-y-2 rounded-xl border border-[#e5e9f0] bg-white p-2 opacity-0 shadow-2xl transition-all duration-200 group-focus-within/item:visible group-focus-within/item:translate-y-0 group-focus-within/item:opacity-100 group-hover/item:visible group-hover/item:translate-y-0 group-hover/item:opacity-100 dark:border-slate-700 dark:bg-slate-900">
                        <Link
                          href={section.href}
                          className={`block rounded-lg px-3 py-2 text-sm font-semibold text-[#0b1f3a] hover:bg-[#f3f6fb] dark:text-slate-100 dark:hover:bg-slate-800 ${FOCUS_RING}`}
                        >
                          All {section.name}
                        </Link>
                        {section.submenu.map((item) => (
                          <Link
                            key={item.name}
                            href={item.href}
                            className={`block rounded-lg px-3 py-2 text-sm text-[#52637d] hover:bg-[#f3f6fb] hover:text-[#0b1f3a] dark:text-slate-300 dark:hover:bg-slate-800 ${FOCUS_RING}`}
                          >
                            {item.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </header>

      {/* ── Mobile drawer ─────────────────────────────────────────────── */}
      {mobileOpen && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] xl:hidden"
          />
          <aside
            id="mobile-navigation-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-navigation-title"
            className="site-mobile-drawer fixed inset-y-0 right-0 z-[51] flex w-[min(90vw,390px)] flex-col bg-white shadow-2xl xl:hidden dark:bg-slate-900"
          >
            <div className="flex items-center justify-between bg-[#0b1f3a] px-5 py-4 text-white">
              <div>
                <h2 id="mobile-navigation-title" className="font-serif text-xl font-bold tracking-tight">
                  ONEXNEWS
                </h2>
                <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[.2em] text-white/60">Press Box</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className={`grid h-10 w-10 place-items-center rounded-full border border-white/25 text-white transition hover:bg-white/10 ${FOCUS_RING}`}
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-5 pt-4">
              <button
                type="button"
                onClick={openSearch}
                className={`flex h-12 w-full items-center gap-3 rounded-full border border-[#dfe5ee] bg-[#f5f7fb] px-4 text-left text-sm text-[#6b7a90] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 ${FOCUS_RING}`}
              >
                <Search size={17} /> Search stories
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
              <ul>
                {sections.map((section, index) => {
                  const active = isActiveSection(section);
                  return (
                    <li key={section.name}>
                      {section.submenu ? (
                        <details className="group rounded-xl">
                          <summary
                            className={`flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-3.5 text-[15px] font-semibold text-[#1f2f47] marker:hidden hover:bg-[#f3f6fb] dark:text-slate-100 dark:hover:bg-slate-800 [&::-webkit-details-marker]:hidden ${FOCUS_RING}`}
                          >
                            <span className="flex items-center gap-3">
                              <span className="w-5 text-[11px] font-bold text-[#9aa8bd]">{String(index + 1).padStart(2, "0")}</span>
                              {section.name}
                            </span>
                            <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
                          </summary>
                          <div className="ml-8 border-l border-[#dfe5ee] pl-3 dark:border-slate-700">
                            <Link
                              href={section.href}
                              className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#0b1f3a] hover:bg-[#f3f6fb] dark:text-slate-100 dark:hover:bg-slate-800"
                            >
                              All {section.name}
                            </Link>
                            {section.submenu.map((item) => (
                              <Link
                                key={item.name}
                                href={item.href}
                                className="block rounded-lg px-3 py-2 text-sm text-[#52637d] hover:bg-[#f3f6fb] dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                {item.name}
                              </Link>
                            ))}
                          </div>
                        </details>
                      ) : (
                        <Link
                          href={section.href}
                          aria-current={active ? "page" : undefined}
                          className={`flex items-center justify-between rounded-xl px-3 py-3.5 text-[15px] font-semibold transition ${FOCUS_RING} ${
                            active
                              ? "bg-[#eef3ff] text-[#1d4ed8] dark:bg-slate-800 dark:text-blue-300"
                              : "text-[#1f2f47] hover:bg-[#f3f6fb] dark:text-slate-100 dark:hover:bg-slate-800"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span className="w-5 text-[11px] font-bold text-[#9aa8bd]">{String(index + 1).padStart(2, "0")}</span>
                            {section.name}
                          </span>
                          <ArrowUpRight size={15} className="opacity-50" />
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="grid gap-1 border-t border-[#e5e9f0] px-5 pt-3 dark:border-slate-700">
              <Link href="/Photo & Gallery" className="rounded-lg px-3 py-2 text-sm font-semibold text-[#374151] hover:bg-[#f3f6fb] dark:text-slate-200 dark:hover:bg-slate-800">
                Media Library
              </Link>
              <Link href="/news" className="rounded-lg px-3 py-2 text-sm font-semibold text-[#374151] hover:bg-[#f3f6fb] dark:text-slate-200 dark:hover:bg-slate-800">
                All coverage
              </Link>
            </div>

            <div className="flex items-center gap-3 p-5">
              <ThemeToggle />
              <Link
                href="/#newsletter"
                className={`flex-1 rounded-full bg-[#0b1f3a] px-4 py-3.5 text-center text-xs font-bold uppercase tracking-[.16em] text-white transition hover:bg-[#1d4ed8] ${FOCUS_RING}`}
              >
                Subscribe
              </Link>
            </div>
          </aside>
        </>
      )}

      <SiteSearchOverlay
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          searchButtonRef.current?.focus();
        }}
      />
    </>
  );
}