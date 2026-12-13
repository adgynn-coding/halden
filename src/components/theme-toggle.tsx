"use client";

import { IconMoon, IconSun } from "@tabler/icons-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

function applyTheme(next: Theme) {
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem("halden-theme", next);
  } catch {
    // Ignore storage errors in restricted contexts
  }
  const color = next === "dark" ? "#252525" : "#F5F1EA";
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((meta) => meta.setAttribute("content", color));
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") {
      setTheme(current);
    }
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  };

  const label =
    theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      className="btn-secondary inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium"
    >
      {theme === "dark" ? (
        <IconSun size={18} stroke={1.5} aria-hidden="true" />
      ) : (
        <IconMoon size={18} stroke={1.5} aria-hidden="true" />
      )}
      {!compact ? (
        <span>{theme === "dark" ? "Thème clair" : "Thème sombre"}</span>
      ) : null}
    </button>
  );
}
