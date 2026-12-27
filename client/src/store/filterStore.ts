import { create } from "zustand";
import type { Priority, Status } from "../types/task";

export type Filters = {
  text: string;
  status: "all" | Status;
  priority: "all" | Priority;
  // "none" finds tasks without one.
  subject: string;
  project: string;
  tag: string;
  due: "all" | "overdue" | "today" | "week" | "none";
};

export const noFilters: Filters = { text: "", status: "all", priority: "all", subject: "all", project: "all", tag: "all", due: "all" };

type FilterStore = { filters: Filters; setFilters: (filters: Partial<Filters>) => void; clear: () => void };

export const useFilterStore = create<FilterStore>((set) => ({
  filters: noFilters,
  setFilters: (filters) => set((s) => ({ filters: { ...s.filters, ...filters } })),
  clear: () => set({ filters: noFilters }),
}));
