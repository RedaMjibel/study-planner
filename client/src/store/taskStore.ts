import { create } from "zustand";
import * as api from "../api/tasks";
import { toApiError } from "../api/client";
import type { Priority, Status, Task, TaskInput } from "../types/task";

export type Filters = {
  status: "all" | Status;
  priority: "all" | Priority;
};

type TaskStore = {
  tasks: Task[];
  state: "loading" | "ready" | "failed";
  error: string;
  filters: Filters;

  fetchTasks: () => Promise<void>;
  addTask: (task: TaskInput) => Promise<void>;
  updateTask: (id: string, task: TaskInput) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  setFilters: (filters: Partial<Filters>) => void;
  reset: () => void;
};

const empty = {
  tasks: [],
  state: "loading" as const,
  error: "",
  filters: { status: "all", priority: "all" } as Filters,
};

export const useTaskStore = create<TaskStore>((set) => ({
  ...empty,

  fetchTasks: async () => {
    set({ state: "loading", error: "" });
    try {
      set({ tasks: await api.getTasks(), state: "ready" });
    } catch (error) {
      set({ state: "failed", error: toApiError(error).message });
    }
  },

  addTask: async (task) => {
    const created = await api.createTask(task);
    set((s) => ({ tasks: [created, ...s.tasks] }));
  },

  updateTask: async (id, task) => {
    const updated = await api.updateTask(id, task);
    set((s) => ({ tasks: s.tasks.map((t) => (t._id === id ? updated : t)) }));
  },

  deleteTask: async (id) => {
    await api.deleteTask(id);
    set((s) => ({ tasks: s.tasks.filter((t) => t._id !== id) }));
  },

  setFilters: (filters) => set((s) => ({ filters: { ...s.filters, ...filters } })),
  reset: () => set(empty),
}));
