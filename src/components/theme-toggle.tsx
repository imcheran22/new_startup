"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

/**
 * Which icon shows is decided by CSS off the `.dark` class that next-themes
 * puts on <html>, not by React state. That keeps the server and client markup
 * identical, so there is no hydration mismatch and no mount flicker.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label="Toggle dark mode"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="grid size-11 place-items-center rounded-full text-text-muted transition-colors hover:bg-bg-subtle hover:text-text"
    >
      <Moon className="size-5 dark:hidden" aria-hidden />
      <Sun className="hidden size-5 dark:block" aria-hidden />
    </button>
  );
}
