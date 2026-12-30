import { useState, type FormEvent } from "react";
import { toApiError } from "../api/client";
import { fromTimeValue, shortDate, timeValue } from "../lib/dates";
import { weekdayNames, weekdayNumber } from "../lib/lessons";
import { useSave } from "../lib/useSave";
import { useToday } from "../store/clockStore";
import { useNoticeStore } from "../store/noticeStore";
import { usePlannerStore } from "../store/plannerStore";
import type { Lesson, LessonInput } from "../types/planner";
import Button from "./ui/Button";
import ConfirmDialog from "./ui/ConfirmDialog";
import Dialog from "./ui/Dialog";
import Field from "./ui/Field";
import Icon from "./ui/Icon";

/** Adds a repeating class or changes it. `day` is the one that was clicked in the calendar. */
export default function LessonForm({ lesson, day, onClose }: { lesson?: Lesson; day?: string; onClose: () => void }) {
  const { subjects, addLesson, updateLesson, deleteLesson, skipLesson } = usePlannerStore();
  const showNotice = useNoticeStore((s) => s.show);
  const today = useToday();

  const [title, setTitle] = useState(lesson?.title ?? "");
  const [subject, setSubject] = useState(lesson?.subject ?? "");
  const [weekdays, setWeekdays] = useState(lesson?.weekdays ?? [weekdayNumber(day ?? today)]);
  const [start, setStart] = useState(timeValue(lesson?.start ?? 9 * 60));
  const [end, setEnd] = useState(timeValue(lesson ? lesson.start + lesson.minutes : 10 * 60));
  const [everyWeeks, setEveryWeeks] = useState<1 | 2>(lesson?.everyWeeks ?? 1);
  const [from, setFrom] = useState(lesson?.from ?? day ?? today);
  const [until, setUntil] = useState(lesson?.until ?? "");
  const [place, setPlace] = useState(lesson?.place ?? "");
  const [teacher, setTeacher] = useState(lesson?.teacher ?? "");
  const [skipped, setSkipped] = useState(lesson?.skipped ?? []);
  const [deleting, setDeleting] = useState(false);
  const { errors, setErrors, save, footer } = useSave(
    onClose,
    lesson && (
      <Button variant="danger" className="mr-auto" onClick={() => setDeleting(true)}>
        Delete
      </Button>
    )
  );

  const handleSubmit = (e: FormEvent) => {
    // Midnight as an end means the end of the day.
    const finish = end === "00:00" ? 1440 : fromTimeValue(end || "0:0");
    const problems: Record<string, string> = {};
    if (!start) problems.start = "Pick a time";
    if (!end) problems.minutes = "Pick a time";
    else if (start && finish <= fromTimeValue(start)) problems.minutes = "End after it starts";
    if (!from) problems.from = "Pick a day";
    if (Object.keys(problems).length > 0) {
      e.preventDefault();
      setErrors(problems);
      return;
    }
    const data: LessonInput = {
      title,
      subject: subject || null,
      weekdays,
      start: fromTimeValue(start),
      minutes: finish - fromTimeValue(start),
      everyWeeks,
      from,
      until: until || null,
      place,
      teacher,
      skipped,
    };
    void save(e, () => (lesson ? updateLesson(lesson._id, data) : addLesson(data)));
  };

  const skip = async () => {
    if (!lesson || !day) return;
    try {
      await skipLesson(lesson, day);
      onClose();
    } catch (error) {
      showNotice(toApiError(error).message);
    }
  };

  return (
    <Dialog title={lesson ? "Edit class" : "Add a class"} onClose={onClose}>
      {lesson && day && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[10px] bg-page py-1.5 pl-4 pr-1.5">
          <p>Changes below apply to every week.</p>
          <Button variant="quiet" className="!px-2.5" onClick={() => void skip()}>
            Skip {shortDate(day)} only
          </Button>
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Field label="Title" error={errors.title}>
            {(control) => <input {...control} autoFocus={!lesson} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Maths lecture" />}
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
        <fieldset>
          <legend className="mb-1.5 font-semibold">Days</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {weekdayNames.map((name, i) => (
              <label key={name} className="cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={name}
                  checked={weekdays.includes(i + 1)}
                  onChange={() => setWeekdays(weekdays.includes(i + 1) ? weekdays.filter((n) => n !== i + 1) : [...weekdays, i + 1])}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="flex min-h-11 items-center justify-center rounded-[10px] border border-control text-sm font-semibold peer-checked:border-accent peer-checked:bg-soft peer-checked:text-soft-ink peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                >
                  {name.slice(0, 3)}
                </span>
              </label>
            ))}
          </div>
          {errors.weekdays && <p className="mt-1.5 text-sm text-danger-ink">{errors.weekdays}</p>}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Starts" error={errors.start}>
            {(control) => <input {...control} type="time" value={start} onChange={(e) => setStart(e.target.value)} />}
          </Field>
          <Field label="Ends" error={errors.minutes}>
            {(control) => <input {...control} type="time" value={end} onChange={(e) => setEnd(e.target.value)} />}
          </Field>
          <Field label="Repeats" error={errors.everyWeeks}>
            {(control) => (
              <select {...control} value={everyWeeks} onChange={(e) => setEveryWeeks(e.target.value === "2" ? 2 : 1)}>
                <option value={1}>Every week</option>
                <option value={2}>Every 2 weeks</option>
              </select>
            )}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First day" error={errors.from} hint={everyWeeks === 2 ? "Its week is the first of every two." : undefined}>
            {(control) => <input {...control} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}
          </Field>
          <Field label="Last day" error={errors.until} hint="Optional, such as the end of term.">
            {(control) => <input {...control} type="date" min={from} value={until} onChange={(e) => setUntil(e.target.value)} />}
          </Field>
          <Field label="Place" error={errors.place}>
            {(control) => <input {...control} maxLength={100} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Room 12" />}
          </Field>
          <Field label="Teacher" error={errors.teacher}>
            {(control) => <input {...control} maxLength={100} value={teacher} onChange={(e) => setTeacher(e.target.value)} />}
          </Field>
        </div>
        {skipped.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 font-semibold">Skipped days</legend>
            <ul className="flex flex-wrap gap-2">
              {[...skipped].sort().map((d) => (
                <li key={d} className="flex items-center rounded-[10px] bg-page pl-3">
                  {shortDate(d)}
                  <button type="button" aria-label={`Put back ${shortDate(d)}`} onClick={() => setSkipped(skipped.filter((s) => s !== d))} className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-soft">
                    <Icon name="close" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
        )}
        {footer}
      </form>
      {deleting && lesson && (
        <ConfirmDialog
          title="Delete this class?"
          action="Delete class"
          cancel="Keep class"
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteLesson(lesson._id);
            onClose();
          }}
        >
          “{lesson.title}” will disappear from every week of the calendar.
        </ConfirmDialog>
      )}
    </Dialog>
  );
}
