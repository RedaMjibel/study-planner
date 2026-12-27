import { create } from "zustand";

type NoticeStore = {
  message: string;
  show: (message: string) => void;
  clear: () => void;
};

let timer: number | undefined;

/** A short message at the bottom of the screen, such as a failed save. */
export const useNoticeStore = create<NoticeStore>((set) => ({
  message: "",
  show: (message) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => set({ message: "" }), 6000);
    set({ message });
  },
  clear: () => set({ message: "" }),
}));
