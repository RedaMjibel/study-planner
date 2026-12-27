import { create } from "zustand";
import type { Theme } from "../types/user";

const KEY = "study-planner-theme";
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

const readSaved = (): Theme => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage can be turned off; the system theme still works.
  }
  return "system";
};

const isDark = (theme: Theme) => theme === "dark" || (theme === "system" && systemDark.matches);
const paint = (theme: Theme) => document.documentElement.classList.toggle("dark", isDark(theme));

type ThemeStore = { theme: Theme; dark: boolean; setTheme: (theme: Theme) => void };

export const useThemeStore = create<ThemeStore>((set) => ({
  theme: readSaved(),
  dark: isDark(readSaved()),
  setTheme: (theme) => {
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // Same as above.
    }
    paint(theme);
    set({ theme, dark: isDark(theme) });
  },
}));

systemDark.addEventListener("change", () => {
  const { theme } = useThemeStore.getState();
  paint(theme);
  useThemeStore.setState({ dark: isDark(theme) });
});
