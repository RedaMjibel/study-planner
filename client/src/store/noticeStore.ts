import { create } from "zustand";

type NoticeStore = {
  message: string;
  /** Goes away by itself, unless it should stay until it is dismissed. */
  show: (message: string, stay?: boolean) => void;
  clear: () => void;
};

let timer: number | undefined;

/** A short message at the bottom of the screen, such as a failed save. */
export const useNoticeStore = create<NoticeStore>((set) => ({
  message: "",
  show: (message, stay = false) => {
    window.clearTimeout(timer);
    if (!stay) timer = window.setTimeout(() => set({ message: "" }), 6000);
    set({ message });
  },
  clear: () => set({ message: "" }),
}));
