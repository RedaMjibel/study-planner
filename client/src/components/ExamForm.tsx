import { useState } from "react";
import { useSave } from "../lib/useSave";
import { usePlannerStore } from "../store/plannerStore";
import type { Exam, Topic } from "../types/planner";
import Button from "./ui/Button";
import ConfirmDialog from "./ui/ConfirmDialog";
import Dialog from "./ui/Dialog";
import Field from "./ui/Field";
import Icon from "./ui/Icon";

export default function ExamForm({ exam, onClose }: { exam?: Exam; onClose: () => void }) {
  const { subjects, addExam, updateExam, deleteExam } = usePlannerStore();
  const [title, setTitle] = useState(exam?.title ?? "");
  const [subject, setSubject] = useState(exam?.subject ?? "");
  const [day, setDay] = useState(exam?.day ?? "");
  const [time, setTime] = useState(exam?.time ?? "");
  const [place, setPlace] = useState(exam?.place ?? "");
  const [topics, setTopics] = useState<Topic[]>(exam?.topics ?? []);
  const [newTopics, setNewTopics] = useState("");
  const [deleting, setDeleting] = useState(false);
  const { errors, save, footer } = useSave(
    onClose,
    exam && (
      <Button variant="danger" className="mr-auto" onClick={() => setDeleting(true)}>
        Delete
      </Button>
    )
  );

  // One chapter on each line, so a whole list can be pasted at once.
  const typed = newTopics
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): Topic => ({ title: line, level: "to-learn" }));

  return (
    <Dialog title={exam ? "Edit exam" : "Add an exam"} onClose={onClose}>
      <form
        onSubmit={(e) =>
          save(e, () => {
            const data = { title, subject: subject || null, day, time: time || null, place, topics: [...topics.filter((t) => t.title.trim()), ...typed] };
            return exam ? updateExam(exam._id, data) : addExam(data);
          })
        }
        noValidate
        className="flex flex-col gap-4"
      >
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Field label="Title" error={errors.title}>
            {(control) => <input {...control} autoFocus={!exam} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Maths final" />}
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
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Day" error={errors.day && "Pick a day"}>
            {(control) => <input {...control} type="date" value={day} onChange={(e) => setDay(e.target.value)} />}
          </Field>
          <Field label="Time" error={errors.time}>
            {(control) => <input {...control} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}
          </Field>
          <Field label="Place" error={errors.place}>
            {(control) => <input {...control} maxLength={100} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Hall B" />}
          </Field>
        </div>
        {topics.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 font-semibold">Chapters</legend>
            <ul className="flex flex-col gap-2">
              {topics.map((topic, i) => (
                <li key={topic._id ?? i} className="flex gap-2">
                  <input
                    aria-label={`Chapter ${i + 1}`}
                    maxLength={200}
                    value={topic.title}
                    onChange={(e) => setTopics(topics.map((t, j) => (j === i ? { ...t, title: e.target.value } : t)))}
                    className="min-h-11 w-full min-w-0 rounded-[10px] border border-control bg-card px-3"
                  />
                  <button type="button" aria-label={`Remove ${topic.title}`} onClick={() => setTopics(topics.filter((_, j) => j !== i))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-page">
                    <Icon name="close" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        <Field label={topics.length > 0 ? "Add chapters" : "Chapters to study"} hint="One on each line. You can paste a whole list." error={Object.entries(errors).find(([field]) => field.startsWith("topics"))?.[1]}>
          {(control) => <textarea {...control} rows={topics.length > 0 ? 2 : 4} value={newTopics} onChange={(e) => setNewTopics(e.target.value)} />}
        </Field>
        {footer}
      </form>
      {deleting && exam && (
        <ConfirmDialog
          title="Delete this exam?"
          action="Delete exam"
          cancel="Keep exam"
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteExam(exam._id);
            onClose();
          }}
        >
          “{exam.title}” and its chapters will be deleted.
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
