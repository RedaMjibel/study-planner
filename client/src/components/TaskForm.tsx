import { useState, type FormEvent } from "react";
import { toApiError } from "../api/client";
import { useTaskStore } from "../store/taskStore";
import type { Priority, Status, Task } from "../types/task";
import Button from "./ui/Button";
import Dialog from "./ui/Dialog";
import Field from "./ui/Field";

const priorities: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

/** Creates a task, or edits the one passed in. */
export default function TaskForm({ task, onClose }: { task?: Task; onClose: () => void }) {
  const addTask = useTaskStore((s) => s.addTask);
  const updateTask = useTaskStore((s) => s.updateTask);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [status, setStatus] = useState<Status>(task?.status ?? "todo");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure("");
    if (!title.trim()) {
      setErrors({ title: "Give the task a title so you can find it later" });
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const data = { title: title.trim(), description, priority, status };
      if (task) await updateTask(task._id, data);
      else await addTask(data);
      onClose();
    } catch (error) {
      const { message, fields } = toApiError(error);
      setErrors(fields);
      setFailure(message);
      setSaving(false);
    }
  };

  return (
    <Dialog title={task ? "Edit task" : "New task"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Title" error={errors.title}>
          {(control) => (
            <input
              {...control}
              autoFocus
              maxLength={200}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors({});
              }}
              placeholder="What do you need to do?"
            />
          )}
        </Field>
        <Field label="Details" error={errors.description}>
          {(control) => <textarea {...control} rows={3} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Anything worth remembering" />}
        </Field>
        <Field label="Status">
          {(control) => (
            <select {...control} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="done">Done</option>
            </select>
          )}
        </Field>
        <fieldset>
          <legend className="mb-1.5 font-semibold">Priority</legend>
          <div className="grid grid-cols-3 gap-2">
            {priorities.map((p) => (
              <label key={p.value} className="cursor-pointer">
                <input type="radio" name="priority" value={p.value} checked={priority === p.value} onChange={() => setPriority(p.value)} className="peer sr-only" />
                <span className="flex min-h-11 items-center justify-center rounded-[10px] border border-control font-semibold peer-checked:border-accent peer-checked:bg-soft peer-checked:text-soft-ink peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                  {p.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {failure && (
          <p role="alert" className="text-danger-ink">
            {failure}
          </p>
        )}
        <div className="mt-2 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : task ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
