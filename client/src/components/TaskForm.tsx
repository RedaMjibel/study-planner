import { useState, type FormEvent } from "react";
import { toApiError } from "../api/client";
import { nextColor } from "../lib/colors";
import { usePlannerStore } from "../store/plannerStore";
import type { Priority, Reminder, Repeat, Status, Subtask, Task, TaskInput } from "../types/task";
import PickOrAdd from "./PickOrAdd";
import Button from "./ui/Button";
import ConfirmDialog from "./ui/ConfirmDialog";
import Dialog from "./ui/Dialog";
import Field from "./ui/Field";
import Icon from "./ui/Icon";

const priorities: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

/** Creates a task, or edits the one passed in. */
export default function TaskForm({ task, defaults, onClose }: { task?: Task; defaults?: TaskInput; onClose: () => void }) {
  const { subjects, projects, addTask, updateTask, deleteTask, addSubject, addProject } = usePlannerStore();
  const start = { ...defaults, ...task };

  const [title, setTitle] = useState(start.title ?? "");
  const [description, setDescription] = useState(start.description ?? "");
  const [subject, setSubject] = useState(start.subject ?? "");
  const [project, setProject] = useState(start.project ?? "");
  const [dueDate, setDueDate] = useState(start.dueDate ?? "");
  const [dueTime, setDueTime] = useState(start.dueTime ?? "");
  const [reminder, setReminder] = useState<Reminder>(start.reminder ?? "none");
  const [repeat, setRepeat] = useState<Repeat>(start.repeat ?? "none");
  const [tags, setTags] = useState((start.tags ?? []).join(", "));
  const [priority, setPriority] = useState<Priority>(start.priority ?? "medium");
  const [status, setStatus] = useState<Status>(start.status ?? "todo");
  const [subtasks, setSubtasks] = useState<Subtask[]>(start.subtasks ?? []);
  const [step, setStep] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const withStep = () => (step.trim() ? [...subtasks, { title: step.trim(), done: false }] : subtasks);
  const addStep = () => {
    setSubtasks(withStep());
    setStep("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFailure("");
    const problems: Record<string, string> = {};
    if (!title.trim()) problems.title = "Give the task a title so you can find it later";
    if (repeat !== "none" && !dueDate) problems.dueDate = "Pick a due date so the task can repeat";
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;

    setSaving(true);
    const data: TaskInput = {
      title: title.trim(),
      description,
      subject: subject || null,
      project: project || null,
      dueDate: dueDate || null,
      dueTime: (dueDate && dueTime) || null,
      reminder: dueDate ? reminder : "none",
      repeat,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      priority,
      status,
      subtasks: withStep(),
    };
    try {
      if (task) await updateTask(task._id, data);
      else await addTask(data);
      onClose();
    } catch (error) {
      const { message, fields } = toApiError(error);
      setErrors(fields);
      setFailure(Object.values(fields)[0] ?? message);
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
          {(control) => <textarea {...control} rows={2} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Anything worth remembering" />}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <PickOrAdd label="Subject" value={subject} options={subjects} error={errors.subject} onChange={setSubject} onAdd={(name) => addSubject({ name, color: nextColor(subjects) })} />
          <PickOrAdd label="Project" value={project} options={projects} error={errors.project} onChange={setProject} onAdd={(name) => addProject({ name })} />
          <Field label="Due date" error={errors.dueDate}>
            {(control) => (
              <input
                {...control}
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  setErrors({});
                }}
              />
            )}
          </Field>
          <Field label="Due time" error={errors.dueTime}>
            {(control) => (
              <input
                {...control}
                type="time"
                disabled={!dueDate}
                value={dueDate ? dueTime : ""}
                onChange={(e) => {
                  setDueTime(e.target.value);
                  if (!e.target.value && reminder === "hour-before") setReminder("on-day");
                }}
              />
            )}
          </Field>
          <Field label="Reminder">
            {(control) => (
              <select {...control} disabled={!dueDate} value={dueDate ? reminder : "none"} onChange={(e) => setReminder(e.target.value as Reminder)}>
                <option value="none">None</option>
                <option value="on-day">On the day, at 9:00</option>
                <option value="day-before">One day before</option>
                {dueTime && <option value="hour-before">One hour before</option>}
              </select>
            )}
          </Field>
          <Field label="Repeat">
            {(control) => (
              <select {...control} value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
                <option value="none">Never</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            )}
          </Field>
          <Field label="Tags" error={Object.entries(errors).find(([key]) => key.startsWith("tags"))?.[1]} hint="Separate them with commas">
            {(control) => <input {...control} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="writing, graded" />}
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
        </div>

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

        <fieldset>
          <legend className="font-semibold">Subtasks</legend>
          <ul>
            {subtasks.map((s, i) => (
              <li key={s._id ?? `${i}-${s.title}`} className="flex items-center justify-between gap-3 border-b border-line">
                <label className="flex min-h-11 min-w-0 grow items-center gap-2.5">
                  <input type="checkbox" checked={s.done} onChange={() => setSubtasks(subtasks.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))} className="h-[18px] w-[18px] shrink-0 accent-accent" />
                  <span className={`min-w-0 break-words ${s.done ? "text-muted line-through" : ""}`}>{s.title}</span>
                </label>
                <button type="button" aria-label={`Remove ${s.title}`} onClick={() => setSubtasks(subtasks.filter((_, j) => j !== i))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-page">
                  <Icon name="close" size={18} />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <input
              aria-label="New subtask"
              maxLength={200}
              value={step}
              onChange={(e) => setStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                addStep();
              }}
              placeholder="Add a step"
              className="min-h-11 min-w-0 grow rounded-[10px] border border-control bg-card px-3"
            />
            <Button variant="secondary" aria-label="Add subtask" onClick={addStep}>
              Add
            </Button>
          </div>
        </fieldset>

        {failure && (
          <p role="alert" className="text-danger-ink">
            {failure}
          </p>
        )}
        <div className="mt-2 flex flex-wrap justify-end gap-2.5">
          {task && (
            <Button variant="danger" className="mr-auto" onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : task ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>

      {deleting && task && (
        <ConfirmDialog
          title="Delete this task?"
          action="Delete task"
          cancel="Keep task"
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteTask(task._id);
            onClose();
          }}
        >
          “{task.title}” and its time in the calendar will be deleted for good. Study time you already logged stays.
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
