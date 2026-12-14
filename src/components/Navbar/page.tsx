"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { EDUCATION_PROGRAMS } from "@/lib/education-programs";
import SiteSearchOverlay from "@/components/layout/site-search-overlay";
import ThemeToggle from "@/components/layout/theme-toggle";
import onexLogo from "../../assets/logoonexnews/onex logo.png";

type NavigationSection = {
  name: string;
  href: string;
  submenu?: { name: string; href: string }[];
};

const sections: NavigationSection[] = [
  { name: "Education", href: "/Education", submenu: EDUCATION_PROGRAMS.map((name) => ({
    name,
    href: `/Education?q=${encodeURIComponent(name)}`,
  })) },
  { name: "Business", href: "/business" },
  { name: "Real Estate", href: "/Real State" },
  { name: "Events", href: "/Events" },
  { name: "Assets", href: "/Assets" },
  { name: "Photo & Gallery", href: "/Photo & Gallery" },
  { name: "CSR Activity", href: "/csr-activity" },
];

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 8);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    const menuButton = menuButtonRef.current;
    document.body.style.overflow = "hidden";
    const focusable = drawerRef.current?.querySelector<HTMLElement>("button, a, summary");
    focusable?.focus();
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;

      const items = Array.from(drawerRef.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), summary"));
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

  function renderEducationSubmenu(section: NavigationSection, mobile = false) {
    if (!section.submenu) return null;
    return (
      <details className="relative">
        <summary
          aria-label={`Show ${section.name} programs`}
          className="grid h-9 w-9 cursor-pointer list-none place-items-center text-[#0b1f3a] marker:hidden hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:text-slate-100 dark:hover:bg-slate-800 [&::-webkit-details-marker]:hidden"
        >
          <ChevronDown size={15} />
        </summary>
        <div className={`${mobile ? "relative mt-2 border-l border-[#d1d5db] pl-3 dark:border-slate-700" : "absolute left-0 top-full z-50 mt-2 w-64 border border-[#e5e7eb] bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"}`}>
          <Link
            href={section.href}
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 text-sm font-semibold text-[#0b1f3a] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#1d4ed8] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            All Education
          </Link>
          {section.submenu.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 text-sm text-[#4b5563] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#1d4ed8] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {item.name}
            </Link>
          ))}
        </div>
      </details>
    );
  }

  function handleDrawerKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") setMobileOpen(false);
  }

  return (
    <>
      <header className={`sticky top-0 z-40 w-full border-b border-[#e5e7eb] bg-white/95 text-[#111827] backdrop-blur-md transition-shadow duration-200 dark:border-slate-700 dark:bg-slate-950/95 dark:text-slate-100 ${isScrolled ? "shadow-md" : "shadow-none"}`}>
        <div className="mx-auto grid min-h-[72px] max-w-[1600px] grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-7 lg:px-10">
          <Link href="/" aria-label="ONEXNEWS home" className="flex shrink-0 items-center gap-3">
            <Image src={onexLogo} alt="" preload className="site-logo h-10 w-14 object-contain sm:h-11 sm:w-16" />
            <span className="whitespace-nowrap font-sans text-[19px] font-extrabold tracking-[-.04em] text-[#0b1f3a] dark:text-slate-100 sm:text-[21px]">
              ONEXNEWS
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden xl:block">
            <ul className="flex items-center justify-center gap-3 2xl:gap-6">
              {sections.map((section) => (
                <li key={section.name} className="relative flex items-center gap-0.5">
                  <Link
                    href={section.href}
                    className="whitespace-nowrap px-1 py-3 text-[12px] font-semibold text-[#374151] transition-colors hover:text-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] 2xl:text-[13px] dark:text-slate-300 dark:hover:text-blue-300"
                  >
                    {section.name}
                  </Link>
                  {renderEducationSubmenu(section)}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center justify-end gap-2 sm:gap-3">
            <button
              ref={searchButtonRef}
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              className="grid h-10 w-10 shrink-0 place-items-center text-[#0b1f3a] transition hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Search size={19} />
            </button>
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            <Link
              href="/#newsletter"
              className="hidden whitespace-nowrap bg-[#0b1f3a] px-4 py-3 text-[10px] font-bold uppercase tracking-[.13em] text-white transition hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] sm:inline-flex"
            >
              Subscribe
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => setMobileOpen((open) => !open)}
              className="grid h-10 w-10 place-items-center border border-[#d1d5db] text-[#0b1f3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] xl:hidden dark:border-slate-600 dark:text-slate-100"
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/50 xl:hidden"
          />
          <aside
            id="mobile-navigation-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-navigation-title"
            onKeyDown={handleDrawerKeyDown}
            className="site-mobile-drawer fixed inset-y-0 right-0 z-[51] flex w-[min(88vw,380px)] flex-col border-l border-[#e5e7eb] bg-white p-5 shadow-2xl xl:hidden dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="mb-5 flex items-center justify-between border-b border-[#e5e7eb] pb-4 dark:border-slate-700">
              <h2 id="mobile-navigation-title" className="font-serif text-xl font-bold text-[#111827] dark:text-slate-100">
                ONEXNEWS
              </h2>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="grid h-10 w-10 place-items-center border border-[#d1d5db] text-[#0b1f3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:border-slate-600 dark:text-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <button
              type="button"
              onClick={openSearch}
              className="mb-4 flex h-11 items-center gap-3 border border-[#d1d5db] px-3 text-left text-sm text-[#6b7280] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:border-slate-600 dark:text-slate-300"
            >
              <Search size={17} /> Search stories
            </button>
            <nav aria-label="Mobile navigation" className="min-h-0 flex-1 overflow-y-auto">
              <ul className="divide-y divide-[#e5e7eb] dark:divide-slate-700">
                {sections.map((section) => (
                  <li key={section.name} className="flex items-center justify-between py-1">
                    <Link
                      href={section.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 py-3 text-sm font-semibold text-[#374151] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:text-slate-200"
                    >
                      {section.name}
                    </Link>
                    {renderEducationSubmenu(section, true)}
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-4 flex items-center gap-3 border-t border-[#e5e7eb] pt-4 dark:border-slate-700">
              <ThemeToggle />
              <Link
                href="/#newsletter"
                onClick={() => setMobileOpen(false)}
                className="flex-1 bg-[#0b1f3a] px-4 py-3 text-center text-xs font-bold uppercase tracking-[.13em] text-white hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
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
