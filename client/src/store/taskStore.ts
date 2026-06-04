import { create } from "zustand";
import type { Task } from "../types/task";
import * as api from "../api/tasks";

type FilterState = {
  status: "all" | "todo" | "in-progress" | "done";
  priority: "all" | "low" | "medium" | "high";
};

type TaskStore = {
  tasks: Task[];
  loading: boolean;

  filters: FilterState;

  fetchTasks: () => Promise<void>;
  addTask: (task: Partial<Task>) => Promise<void>;
  updateTask: (id: string, task: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  setFilters: (filters: Partial<FilterState>) => void;
  getFilteredTasks: () => Task[];
};
export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  loading: false,

  filters: {
    status: "all",
    priority: "all",
  },

  fetchTasks: async () => {
    set({ loading: true });
    const data = await api.getTasks();
    set({ tasks: data, loading: false });
  },

  addTask: async (task) => {
    const newTask = await api.createTask(task);
    set({ tasks: [...get().tasks, newTask] });
  },

  updateTask: async (id, task) => {
  const updated = await api.updateTask(id, task);

  set((state) => ({
    tasks: state.tasks.map((t) =>
      t._id === id ? updated : t
    ),
  }));
},

  deleteTask: async (id) => {
  await api.deleteTask(id);

  set((state) => ({
    tasks: state.tasks.filter((t) => t._id !== id),
  }));
},

  setFilters: (filters) =>
    set((state) => ({
      filters: { ...state.filters, ...filters },
    })),

  getFilteredTasks: () => {
    const { tasks, filters } = get();

    return tasks.filter((task) => {
      const statusMatch =
        filters.status === "all" ||
        task.status === filters.status;

      const priorityMatch =
        filters.priority === "all" ||
        task.priority === filters.priority;

      return statusMatch && priorityMatch;
    });
  },
}));