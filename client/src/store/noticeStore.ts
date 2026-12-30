import { create } from "zustand";

type Action = { label: string; run: () => void };

type NoticeStore = {
  message: string;
  action: Action | null;
  /** Goes away by itself, unless it should stay until it is dismissed. */
  show: (message: string, options?: { stay?: boolean; action?: Action }) => void;
  clear: () => void;
};

let timer: number | undefined;

/** A short message at the bottom of the screen, such as a failed save. */
export const useNoticeStore = create<NoticeStore>((set) => ({
  message: "",
  action: null,
  show: (message, { stay = false, action } = {}) => {
    window.clearTimeout(timer);
    // One with a button stays longer, so there is time to reach it.
    if (!stay) timer = window.setTimeout(() => set({ message: "", action: null }), action ? 15_000 : 6000);
    set({ message, action: action ?? null });
  },
  clear: () => {
    window.clearTimeout(timer);
    set({ message: "", action: null });
  },
}));
