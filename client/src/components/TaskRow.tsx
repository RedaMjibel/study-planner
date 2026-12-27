import { useId, useState } from "react";
import { doneSubtasks, dueLabel, isDone, isOverdue } from "../lib/tasks";
import { useTaskActions } from "../lib/useTaskActions";
import { useNow, useToday } from "../store/clockStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import type { Task } from "../types/task";
import PriorityChip from "./PriorityChip";
import SubjectChip from "./SubjectChip";
import Icon from "./ui/Icon";

export default function TaskRow({ task }: { task: Task }) {
  const project = usePlannerStore((s) => s.projects.find((p) => p._id === task.project));
  const openTask = useUiStore((s) => s.openTask);
  const { toggle, toggleSubtask } = useTaskActions();
  const now = useNow();
  const today = useToday();
  const [open, setOpen] = useState(false);
  const listId = useId();

  const done = isDone(task);
  const urgent = isOverdue(task, now) || (!done && task.dueDate === today);
  const meta = [project?.name, ...task.tags, task.repeat !== "none" && `repeats ${task.repeat}`].filter(Boolean).join(", ");

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
        <input type="checkbox" aria-label={`Mark ${task.title} as done`} checked={done} onChange={() => toggle(task)} className="h-[22px] w-[22px] shrink-0 accent-accent" />
        <button type="button" aria-label={`Edit ${task.title}`} onClick={() => openTask({ task })} className="min-h-11 min-w-0 flex-1 basis-52 rounded-lg text-left hover:text-soft-ink">
          <span className={`block break-words text-base font-semibold ${done ? "text-muted line-through" : ""}`}>{task.title}</span>
          {meta && <span className="block break-words text-sm text-muted">{meta}</span>}
        </button>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 max-sm:ml-9 max-sm:w-full">
          <SubjectChip id={task.subject} />
          <PriorityChip priority={task.priority} />
          <span className={`text-sm sm:w-32 ${urgent ? "font-semibold text-danger-ink" : "text-muted"}`}>{dueLabel(task, today)}</span>
          <span className="sm:w-28">
            {task.subtasks.length > 0 && (
              <button type="button" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-1 rounded-lg text-sm font-semibold text-soft-ink">
                {doneSubtasks(task)} of {task.subtasks.length} steps
                <Icon name="down" size={16} className={open ? "rotate-180" : ""} />
              </button>
            )}
          </span>
        </div>
      </div>
      {open && (
        <ul id={listId} className="ml-9 mt-1">
          {task.subtasks.map((s, i) => (
            <li key={s._id ?? i}>
              <label className={`flex min-h-10 items-center gap-2.5 ${s.done ? "text-muted" : ""}`}>
                <input type="checkbox" checked={s.done} onChange={() => toggleSubtask(task, i)} className="h-[18px] w-[18px] shrink-0 accent-accent" />
                <span className="min-w-0 break-words">{s.title}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
