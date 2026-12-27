import { useState } from "react";
import { toApiError } from "../api/client";
import { useNoticeStore } from "../store/noticeStore";
import { useTaskStore } from "../store/taskStore";
import type { Task } from "../types/task";
import TaskForm from "./TaskForm";
import Button from "./ui/Button";
import Dialog from "./ui/Dialog";

const statusLabels = { todo: "To do", "in-progress": "In progress", done: "Done" };
const priorityLabels = { low: "Low", medium: "Medium", high: "High" };

export default function TaskCard({ task }: { task: Task }) {
  const updateTask = useTaskStore((s) => s.updateTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const showNotice = useNoticeStore((s) => s.show);

  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const done = task.status === "done";

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      showNotice(toApiError(error).message);
      setOpen(null);
    }
    setBusy(false);
  };

  return (
    <li className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-3">
      <input
        type="checkbox"
        aria-label={`Mark ${task.title} as done`}
        checked={done}
        disabled={busy}
        onChange={() => run(() => updateTask(task._id, { status: done ? "todo" : "done" }))}
        className="h-[22px] w-[22px] shrink-0 accent-accent"
      />
      <div className="min-w-0 flex-1 basis-52">
        <h3 className={`break-words text-base font-semibold ${done ? "text-muted line-through" : ""}`}>{task.title}</h3>
        {task.description && <p className="mt-0.5 whitespace-pre-line break-words text-sm text-muted">{task.description}</p>}
      </div>
      <div className="ml-9 flex flex-wrap items-center gap-2 sm:ml-0">
        <span className="text-sm text-muted">{statusLabels[task.status]}</span>
        <span className={`w-[76px] rounded-md py-1 text-center text-[13px] font-semibold ${task.priority === "high" ? "bg-danger text-danger-ink" : "bg-page text-muted"}`}>
          {priorityLabels[task.priority]}
        </span>
        <div className="flex">
          <Button variant="quiet" className="!px-3" aria-label={`Edit ${task.title}`} onClick={() => setOpen("edit")}>
            Edit
          </Button>
          <Button variant="quiet" className="!px-3" aria-label={`Delete ${task.title}`} onClick={() => setOpen("delete")}>
            Delete
          </Button>
        </div>
      </div>

      {open === "edit" && <TaskForm task={task} onClose={() => setOpen(null)} />}
      {open === "delete" && (
        <Dialog title="Delete this task?" onClose={() => setOpen(null)}>
          <p className="break-words">“{task.title}” will be deleted for good.</p>
          <div className="mt-6 flex justify-end gap-2.5">
            <Button variant="secondary" autoFocus onClick={() => setOpen(null)}>
              Keep task
            </Button>
            <Button variant="danger" disabled={busy} onClick={() => run(() => deleteTask(task._id))}>
              Delete task
            </Button>
          </div>
        </Dialog>
      )}
    </li>
  );
}
