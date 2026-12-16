"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_KEY = "onexnews-admin-theme";

export default function AdminThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const initialTheme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : systemTheme;
    queueMicrotask(() => setTheme(initialTheme));

    const systemMedia = window.matchMedia("(prefers-color-scheme: dark)");
    const syncSystemTheme = (event: MediaQueryListEvent) => {
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme !== "light" && savedTheme !== "dark") {
        const nextTheme = event.matches ? "dark" : "light";
        document.documentElement.dataset.adminTheme = nextTheme;
        document.documentElement.classList.toggle("dark", nextTheme === "dark");
        setTheme(nextTheme);
      }
    };
    systemMedia.addEventListener("change", syncSystemTheme);
    return () => systemMedia.removeEventListener("change", syncSystemTheme);
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    window.localStorage.setItem(THEME_KEY, nextTheme);
    document.documentElement.dataset.adminTheme = nextTheme;
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    setTheme(nextTheme);
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text-muted)] shadow-sm transition hover:border-[var(--admin-border-strong)] hover:text-[var(--admin-text)] ${
        compact ? "h-9 w-9" : "h-10 gap-2 px-3"
      }`}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
      {!compact && <span className="text-xs font-semibold">{theme === "dark" ? "Light" : "Dark"}</span>}
    </button>
  );
}
