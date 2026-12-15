"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileText,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PenSquare,
  ShieldCheck,
  X,
} from "lucide-react";

const navigation = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/articles", label: "All articles", icon: FileText },
  { href: "/admin/articles/new", label: "Write a story", icon: PenSquare },
  { href: "/admin/comments", label: "Comments", icon: MessageSquare },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const login = path === "/admin/login";
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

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

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setReady(false);
    router.replace("/admin/login");
    router.refresh();
  }

  if (login) return <>{children}</>;

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f3f5f8] text-sm font-semibold text-[#49617f]">
        Verifying administrator session...
      </div>
    );
  }

  const currentPage = navigation.find((item) => item.href === path)
    || navigation.find((item) => item.href !== "/admin" && path.startsWith(`${item.href}/`));
  const pageTitle = currentPage?.label || "Editorial workspace";

  return (
    <div className="min-h-screen bg-[#f3f5f8] text-[#111820] lg:flex">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col bg-[#081b35] text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[84px] items-center justify-between border-b border-white/10 px-6">
          <Link href="/admin" className="flex items-center gap-3" aria-label="ONEXNEWS editorial dashboard">
            <span className="grid h-10 w-10 place-items-center border border-white/20 bg-white text-[#081b35]">
              <span className="text-lg font-black tracking-tighter">X</span>
            </span>
            <span>
              <span className="block text-sm font-black tracking-[.08em]">ONEXNEWS</span>
              <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[.18em] text-white/45">Editorial desk</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-9 w-9 place-items-center text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-4 py-7" aria-label="Editorial navigation">
          <p className="px-3 pb-3 text-[9px] font-bold uppercase tracking-[.18em] text-white/40">Workspace</p>
          <div className="grid gap-1">
            {navigation.map((item) => {
              const active = item.href === "/admin"
                ? path === item.href
                : path === item.href || path.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 border-l-2 px-3 py-3 text-[13px] font-semibold transition ${
                    active
                      ? "border-white bg-white/10 text-white"
                      : "border-transparent text-white/60 hover:bg-white/[.06] hover:text-white"
                  }`}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            href="/"
            className="mb-1 flex items-center gap-3 px-3 py-3 text-xs font-semibold text-white/60 transition hover:bg-white/[.06] hover:text-white"
          >
            <Globe2 size={16} />
            View website
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 px-3 py-3 text-left text-xs font-semibold text-white/60 transition hover:bg-white/[.06] hover:text-white"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-[#081b35]/55 lg:hidden"
        />
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-4 border-b border-[#e1e5ea] bg-white/95 px-5 backdrop-blur md:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid h-9 w-9 place-items-center border border-[#e1e5ea] text-[#09234b] lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>
          <div className="min-w-0">
            <p className="hidden text-[9px] font-bold uppercase tracking-[.16em] text-[#8993a0] sm:block">ONEXNEWS / Editorial</p>
            <h1 className="mt-1 truncate text-sm font-bold text-[#111820]">{pageTitle}</h1>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-2 text-[10px] font-semibold text-[#687282] sm:flex">
              <ShieldCheck size={14} className="text-[#244b80]" />
              Secure workspace
            </span>
            <span className="grid h-9 w-9 place-items-center border border-[#d9dfe6] bg-[#f3f5f8] text-xs font-bold text-[#09234b]">
              A
            </span>
          </div>
        </header>
        <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8 md:py-9">{children}</div>
      </div>
    </div>
  );
}
