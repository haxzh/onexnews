"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_STORAGE_KEY = "onexnews-theme";

export default function ThemeToggle() {
  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    const hasSavedTheme = savedTheme === "dark" || savedTheme === "light";
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = (isDark: boolean) => {
      document.documentElement.classList.toggle("dark", isDark);
      document.documentElement.classList.toggle("light", !isDark);
    };

    applyTheme(hasSavedTheme ? savedTheme === "dark" : systemTheme.matches);

    function syncSystemTheme(event: MediaQueryListEvent) {
      if (!hasSavedTheme) {
        applyTheme(event.matches);
      }
    }

    systemTheme.addEventListener("change", syncSystemTheme);
    return () => systemTheme.removeEventListener("change", syncSystemTheme);
  }, []);

  function toggleTheme() {
    const nextIsDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextIsDark);
    document.documentElement.classList.toggle("light", !nextIsDark);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextIsDark ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className="relative isolate grid h-10 w-[72px] shrink-0 place-items-center overflow-hidden rounded-full border border-[#cbd6e5] bg-[#edf3fc] p-1 shadow-[inset_0_1px_2px_rgba(11,31,58,.08),0_2px_6px_rgba(11,31,58,.08)] transition-colors hover:border-[#9cb4d5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8] dark:border-slate-600 dark:bg-slate-800 dark:hover:border-slate-500"
    >
      <span
        aria-hidden="true"
        className="absolute left-1 top-1 h-8 w-8 rounded-full bg-white shadow-[0_1px_5px_rgba(11,31,58,.2)] transition-transform duration-300 ease-out dark:translate-x-8 dark:bg-slate-700"
      />
      <span aria-hidden="true" className="relative z-10 flex w-full items-center justify-between px-[6px]">
        <Sun size={16} className="text-amber-500 transition-colors dark:text-slate-400" />
        <Moon size={15} className="text-slate-400 transition-colors dark:text-blue-100" />
      </span>
    </button>
  );
}
