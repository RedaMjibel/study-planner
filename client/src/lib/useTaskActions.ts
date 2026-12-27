import { toApiError } from "../api/client";
import { useNoticeStore } from "../store/noticeStore";
import { usePlannerStore } from "../store/plannerStore";
import type { Task, TaskInput } from "../types/task";
import { relativeDay, toDay } from "./dates";

const dueWord = (day: string) => {
  const label = relativeDay(day, toDay(Date.now()));
  return label === "Tomorrow" ? "tomorrow" : label;
};

/** One-click changes, with a message if they can't be saved. */
export const useTaskActions = () => {
  const quickUpdate = usePlannerStore((s) => s.quickUpdateTask);
  const show = useNoticeStore((s) => s.show);

  const change = async (task: Task, data: TaskInput) => {
    try {
      await quickUpdate(task._id, data);
      if (data.status === "done" && task.status !== "done" && task.repeat !== "none") {
        const next = usePlannerStore.getState().tasks.find((t) => t.title === task.title && t._id !== task._id && t.status === "todo" && t.repeat === task.repeat);
        if (next?.dueDate) show(`Done. The next one is due ${dueWord(next.dueDate)}.`);
      }
    } catch (error) {
      show(toApiError(error).message);
    }
  };

  return {
    change,
    toggle: (task: Task) => change(task, { status: task.status === "done" ? "todo" : "done" }),
    toggleSubtask: (task: Task, index: number) =>
      change(task, { subtasks: task.subtasks.map((s, i) => (i === index ? { ...s, done: !s.done } : s)) }),
  };
};
