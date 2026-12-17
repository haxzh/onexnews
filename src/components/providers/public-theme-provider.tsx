"use client";

import { useEffect, type ReactNode } from "react";

type PublicTheme = "light" | "dark" | "system";

export default function PublicThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    let publicTheme: PublicTheme = "light";
    let active = true;

    function applyTheme(theme: PublicTheme) {
      const useDark = theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", useDark);
      document.documentElement.classList.toggle("light", !useDark);
    }

    async function loadTheme() {
      try {
        const response = await fetch("/api/public/theme", { cache: "no-store" });
        if (!response.ok) throw new Error("Theme settings unavailable.");
        const result = await response.json() as { publicTheme?: PublicTheme };
        if (!active) return;
        publicTheme = result.publicTheme === "dark" || result.publicTheme === "system"
          ? result.publicTheme
          : "light";
        applyTheme(publicTheme);
      } catch {
        if (active) applyTheme("light");
      }
    }

    function syncSystemTheme() {
      if (publicTheme === "system") {
        applyTheme("system");
      }
    }

    applyTheme("light");
    void loadTheme();
    media.addEventListener("change", syncSystemTheme);
    return () => {
      active = false;
      media.removeEventListener("change", syncSystemTheme);
    };
  }, []);

  return children;
}
