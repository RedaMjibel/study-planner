import { readStored, store } from "./storage";

const KEY = "study-planner-shortcuts";

export const shortcutsOn = () => readStored<boolean>(KEY, true);
export const setShortcuts = (on: boolean) => store(KEY, on);

export const shortcuts = [
  { keys: "N", does: "Add a task" },
  { keys: "/", does: "Search" },
  { keys: "1 to 9", does: "Open a page, in menu order" },
  { keys: "?", does: "Show this list" },
];

/** Not while typing, in a dialog, or together with keys like Ctrl. */
export const isShortcut = (e: KeyboardEvent) => {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !shortcutsOn()) return false;
  const target = e.target instanceof Element ? e.target : null;
  if (target?.closest("textarea, select, [contenteditable], input:not([type=checkbox], [type=radio])")) return false;
  return !document.querySelector("dialog[open]");
};
