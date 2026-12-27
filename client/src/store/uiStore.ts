import { create } from "zustand";
import type { Block, BlockInput } from "../types/planner";
import type { Task, TaskInput } from "../types/task";

type TaskForm = { task?: Task; defaults?: TaskInput };
type BlockForm = { block?: Block; defaults?: Partial<BlockInput> };

type UiStore = {
  taskForm: TaskForm | null;
  blockForm: BlockForm | null;
  openTask: (form?: TaskForm) => void;
  openBlock: (form?: BlockForm) => void;
  closeForms: () => void;
};

/** The dialogs that any page can open. The layout shows them. */
export const useUiStore = create<UiStore>((set) => ({
  taskForm: null,
  blockForm: null,
  openTask: (taskForm = {}) => set({ taskForm }),
  openBlock: (blockForm = {}) => set({ blockForm }),
  closeForms: () => set({ taskForm: null, blockForm: null }),
}));
