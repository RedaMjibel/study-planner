import { create } from "zustand";
import type { Block, BlockInput, Exam, Lesson } from "../types/planner";
import type { Task, TaskInput } from "../types/task";

type TaskForm = { task?: Task; defaults?: TaskInput };
type BlockForm = { block?: Block; defaults?: Partial<BlockInput> };

/** `day` is the one that was clicked in the calendar. */
type LessonForm = { lesson?: Lesson; day?: string };
type ExamForm = { exam?: Exam };

type UiStore = {
  taskForm: TaskForm | null;
  blockForm: BlockForm | null;
  lessonForm: LessonForm | null;
  examForm: ExamForm | null;
  /** The tour was asked for in Settings. */
  tour: boolean;
  openTask: (form?: TaskForm) => void;
  openBlock: (form?: BlockForm) => void;
  openLesson: (form?: LessonForm) => void;
  openExam: (form?: ExamForm) => void;
  closeForms: () => void;
  setTour: (tour: boolean) => void;
};

/** The dialogs that any page can open. The layout shows them. */
export const useUiStore = create<UiStore>((set) => ({
  taskForm: null,
  blockForm: null,
  lessonForm: null,
  examForm: null,
  tour: false,
  openTask: (taskForm = {}) => set({ taskForm }),
  openBlock: (blockForm = {}) => set({ blockForm }),
  openLesson: (lessonForm = {}) => set({ lessonForm }),
  openExam: (examForm = {}) => set({ examForm }),
  closeForms: () => set({ taskForm: null, blockForm: null, lessonForm: null, examForm: null }),
  setTour: (tour) => set({ tour }),
}));
