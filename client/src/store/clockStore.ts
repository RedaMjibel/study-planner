import { create } from "zustand";
import { toDay } from "../lib/dates";

/** The current time, updated by the layout, so pages move on at midnight. */
export const useClockStore = create<{ now: number; update: () => void }>((set) => ({
  now: Date.now(),
  update: () => set({ now: Date.now() }),
}));

export const useNow = () => useClockStore((s) => s.now);
export const useToday = () => useClockStore((s) => toDay(s.now));
