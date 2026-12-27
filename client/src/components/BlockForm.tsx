import { useState, type FormEvent } from "react";
import { toApiError } from "../api/client";
import { duration, fromTimeValue, timeValue, toDay } from "../lib/dates";
import { byDue, isDone } from "../lib/tasks";
import { usePlannerStore } from "../store/plannerStore";
import type { Block, BlockInput } from "../types/planner";
import Button from "./ui/Button";
import Dialog from "./ui/Dialog";
import Field from "./ui/Field";

const lengths = [15, 30, 45, 60, 90, 120, 150, 180, 240];

/** Sets aside time in the calendar, or changes an entry. */
export default function BlockForm({ block, defaults, onClose }: { block?: Block; defaults?: Partial<BlockInput>; onClose: () => void }) {
  const { tasks, subjects, addBlock, updateBlock, deleteBlock } = usePlannerStore();
  const start = { ...defaults, ...block };

  const [taskId, setTaskId] = useState(start.task ?? "");
  const [title, setTitle] = useState(start.title ?? "");
  const [subject, setSubject] = useState(start.subject ?? "");
  const [day, setDay] = useState(() => start.day ?? toDay(Date.now()));
  const [time, setTime] = useState(timeValue(start.start ?? 9 * 60));
  const [minutes, setMinutes] = useState(start.minutes ?? 60);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  const task = tasks.find((t) => t._id === taskId);
  const choices = tasks.filter((t) => !isDone(t) || t._id === start.task).sort(byDue);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setErrors({});
    setFailure("");
    try {
      await action();
      onClose();
    } catch (error) {
      const { message, fields } = toApiError(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFailure(message);
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!day || !time) {
      setErrors({ ...(day ? {} : { day: "Pick a day" }), ...(time ? {} : { start: "Pick a time" }) });
      return;
    }
    const data: BlockInput = {
      title: task?.title ?? title,
      subject: (task ? task.subject : subject) || null,
      task: task?._id ?? null,
      day,
      start: fromTimeValue(time),
      minutes,
    };
    void run(() => (block ? updateBlock(block._id, data) : addBlock(data)));
  };

  return (
    <Dialog title={block ? "Edit calendar entry" : "Add to calendar"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Task" error={errors.task}>
          {(control) => (
            <select {...control} value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">Something else, such as a lecture</option>
              {choices.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title}
                </option>
              ))}
            </select>
          )}
        </Field>
        {!task && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" error={errors.title}>
              {(control) => <input {...control} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Maths lecture" />}
            </Field>
            <Field label="Subject" error={errors.subject}>
              {(control) => (
                <select {...control} value={subject} onChange={(e) => setSubject(e.target.value)}>
                  <option value="">None</option>
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Day" error={errors.day}>
            {(control) => <input {...control} type="date" value={day} onChange={(e) => setDay(e.target.value)} />}
          </Field>
          <Field label="Starts" error={errors.start}>
            {(control) => <input {...control} type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} />}
          </Field>
          <Field label="Length" error={errors.minutes}>
            {(control) => (
              <select {...control} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                {[...new Set([...lengths, minutes])]
                  .sort((a, b) => a - b)
                  .map((m) => (
                    <option key={m} value={m}>
                      {duration(m)}
                    </option>
                  ))}
              </select>
            )}
          </Field>
        </div>
        {failure && (
          <p role="alert" className="text-danger-ink">
            {failure}
          </p>
        )}
        <div className="mt-2 flex flex-wrap justify-end gap-2.5">
          {block && (
            <Button variant="danger" className="mr-auto" disabled={busy} onClick={() => run(() => deleteBlock(block._id))}>
              Remove
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {block ? "Save changes" : "Add to calendar"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
