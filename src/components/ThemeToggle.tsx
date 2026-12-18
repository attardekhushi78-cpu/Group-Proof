"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("gp-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("gp-theme", "light");
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark or light mode"
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] hover:bg-[#efeff2] dark:hover:bg-[#1b2028] transition-colors cursor-pointer"
    >
      {mounted && dark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
}
