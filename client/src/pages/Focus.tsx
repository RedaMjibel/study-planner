import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../api/client";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Dialog from "../components/ui/Dialog";
import Field from "../components/ui/Field";
import Icon from "../components/ui/Icon";
import ProgressBar from "../components/ui/ProgressBar";
import Segments from "../components/ui/Segments";
import { timeLeft, timerText } from "../lib/timer";
import { addDays, clock, duration, hours, startOfWeek } from "../lib/dates";
import { minutesBetween, minutesOn, streaks } from "../lib/stats";
import { byDue, isDone } from "../lib/tasks";
import { useToday } from "../store/clockStore";
import { useFocusStore, type Kind, type Mode } from "../store/focusStore";
import { useNoticeStore } from "../store/noticeStore";
import { usePlannerStore } from "../store/plannerStore";

const kinds: { value: Kind; label: string }[] = [
  { value: "pomodoro", label: "Pomodoro" },
  { value: "stopwatch", label: "Stopwatch" },
  { value: "countdown", label: "Countdown" },
];

const modes: { value: Mode; label: string }[] = [
  { value: "focus", label: "Focus" },
  { value: "short", label: "Short break" },
  { value: "long", label: "Long break" },
];

const RING = 2 * Math.PI * 136;

const HOUR = 60 * 60_000;

function CountdownLength() {
  const { countdownMinutes, setCountdown } = useFocusStore();
  const [text, setText] = useState(String(countdownMinutes));
  const valid = (value: string) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 600;

  return (
    <div className="w-40">
      <Field label="Minutes" error={valid(text) ? undefined : "Use 1 to 600"}>
        {(control) => (
          <input
            {...control}
            type="number"
            inputMode="numeric"
            min={1}
            max={600}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (valid(e.target.value)) setCountdown(Number(e.target.value));
            }}
          />
        )}
      </Field>
    </div>
  );
}

function Timer() {
  const timer = useFocusStore();
  const tasks = usePlannerStore((s) => s.tasks);
  const today = useToday();
  const sessions = usePlannerStore((s) => s.sessions).filter((s) => s.day === today).length;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (timer.status !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timer.status]);

  const left = Math.min(timer.total, timeLeft(timer, now));
  const text = timerText(timer, now);
  // The ring empties as time runs out. On a stopwatch it fills once an hour.
  const ring = timer.kind === "stopwatch" ? ((timer.total - left) % HOUR) / HOUR : left / timer.total;
  const caption = timer.mode !== "focus" ? "Take a breather" : `Session ${sessions + 1} today`;
  const canFinish = timer.mode === "focus" && timer.status !== "idle" && timer.total - left >= 60_000;
  const choices = tasks.filter((t) => !isDone(t) || t._id === timer.taskId).sort(byDue);

  return (
    <section aria-label="Timer" className="flex flex-col items-center gap-5 rounded-[14px] bg-card px-5 py-7">
      <Segments label="Kind of timer" options={kinds} value={timer.kind} onChange={timer.setKind} disabled={timer.status !== "idle"} className="bg-page" />
      {timer.kind === "pomodoro" && <Segments label="Timer" options={modes} value={timer.mode} onChange={timer.setMode} className="bg-page" />}
      {timer.kind === "countdown" && timer.status === "idle" && <CountdownLength />}
      <div className="relative h-[270px] w-[270px] sm:h-[300px] sm:w-[300px]">
        <svg aria-hidden="true" viewBox="0 0 300 300" className="h-full w-full -rotate-90">
          <circle cx="150" cy="150" r="136" fill="none" stroke="var(--soft)" strokeWidth="16" />
          {ring > 0 && <circle cx="150" cy="150" r="136" fill="none" stroke="var(--accent)" strokeWidth="16" strokeLinecap="round" strokeDasharray={`${RING * ring} ${RING}`} />}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span role="timer" className={`font-bold leading-none tabular-nums ${text.length > 5 ? "text-[50px] sm:text-[56px]" : "text-[64px] sm:text-[72px]"}`}>
            {text}
          </span>
          <span className="mt-2 text-muted">{caption}</span>
        </div>
      </div>
      <div className="w-full max-w-[380px]">
        <Field label="Working on">
          {(control) => (
            <select {...control} value={choices.some((t) => t._id === timer.taskId) ? timer.taskId : ""} onChange={(e) => timer.setTask(e.target.value)}>
              <option value="">No task in particular</option>
              {choices.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Button className="min-w-[150px]" disabled={timer.status === "paused" && left === 0} onClick={timer.status === "running" ? timer.pause : timer.start}>
          {timer.status === "running" ? "Pause" : timer.status === "paused" ? "Resume" : "Start"}
        </Button>
        {canFinish && (
          <Button variant="secondary" onClick={timer.finishEarly}>
            Finish and save
          </Button>
        )}
        <Button variant="secondary" disabled={timer.status === "idle"} onClick={timer.reset}>
          Reset
        </Button>
      </div>
      {timer.unsaved.length > 0 && (
        <p role="status" className="text-center text-sm text-muted">
          {timer.unsaved.length === 1 ? "1 session is" : `${timer.unsaved.length} sessions are`} waiting to be saved. It happens by itself when the server is back.
        </p>
      )}
    </section>
  );
}

function LogForm({ onClose }: { onClose: () => void }) {
  const { subjects, tasks, addSession } = usePlannerStore();
  const today = useToday();
  const [title, setTitle] = useState("");
  const [taskId, setTaskId] = useState("");
  const [subject, setSubject] = useState("");
  const [day, setDay] = useState(today);
  const [minutes, setMinutes] = useState("30");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [key] = useState(() => `manual-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const task = tasks.find((t) => t._id === taskId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!day || day > today) {
      setErrors({ day: "Pick today or an earlier day" });
      return;
    }
    setBusy(true);
    setErrors({});
    setFailure("");
    try {
      await addSession({
        key,
        title: task?.title ?? (title.trim() || "Study time"),
        task: task?._id ?? null,
        subject: (task ? task.subject : subject) || null,
        day,
        startedAt: new Date().toISOString(),
        minutes: Number(minutes),
      });
      onClose();
    } catch (error) {
      const { message, fields } = toApiError(error);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFailure(message);
      setBusy(false);
    }
  };

  return (
    <Dialog title="Add study time" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Task">
          {(control) => (
            <select {...control} value={taskId} onChange={(e) => setTaskId(e.target.value)}>
              <option value="">Something else</option>
              {[...tasks].sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || byDue(a, b)).map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title}
                </option>
              ))}
            </select>
          )}
        </Field>
        {!task && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="What you studied" error={errors.title}>
              {(control) => <input {...control} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />}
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Day" error={errors.day}>
            {(control) => <input {...control} type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} />}
          </Field>
          <Field label="Minutes" error={errors.minutes}>
            {(control) => <input {...control} type="number" inputMode="numeric" min={1} max={1440} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}
          </Field>
        </div>
        {failure && (
          <p role="alert" className="text-danger-ink">
            {failure}
          </p>
        )}
        <div className="mt-2 flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            Add time
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default function Focus() {
  const { subjects, totals, sessions, deleteSession } = usePlannerStore();
  const showNotice = useNoticeStore((s) => s.show);
  const today = useToday();
  const [logging, setLogging] = useState(false);

  const monday = startOfWeek(today);
  const sunday = addDays(monday, 6);
  const goals = subjects.filter((s) => s.weeklyGoalMinutes > 0);
  const goalTotal = goals.reduce((sum, s) => sum + s.weeklyGoalMinutes, 0);
  const { current, longest } = streaks(totals, today);
  const lastDays = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));
  const studied = new Set(totals.map((t) => t.day));
  const todays = sessions.filter((s) => s.day === today).sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  const remove = async (id: string) => {
    try {
      await deleteSession(id);
    } catch (error) {
      showNotice(toApiError(error).message);
    }
  };

  return (
    <>
      <h1 className="text-[28px] font-bold leading-tight">Focus</h1>
      <div className="mt-5 grid gap-5 lg:grid-cols-[3fr_2fr]">
        <Timer />
        <div className="flex min-w-0 flex-col gap-5">
          <Card title="Sessions today" aside={duration(minutesOn(totals, today))}>
            {todays.length > 0 ? (
              <ul className="mb-3">
                {todays.map((s) => {
                  const start = new Date(s.startedAt);
                  return (
                    <li key={s._id} className="flex min-h-[46px] items-center gap-3 border-t border-line">
                      <span className="w-11 shrink-0 text-sm text-muted">{clock(start.getHours() * 60 + start.getMinutes())}</span>
                      <span className="min-w-0 grow truncate font-medium">{s.title}</span>
                      <span className="shrink-0 text-sm text-muted">{duration(s.minutes)}</span>
                      <button type="button" aria-label={`Delete session: ${s.title}`} onClick={() => remove(s._id)} className="-mr-2 flex h-11 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-page">
                        <Icon name="close" size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mb-3 text-muted">Start the timer and your sessions will be listed here.</p>
            )}
            <Button variant="secondary" onClick={() => setLogging(true)}>
              Add study time
            </Button>
          </Card>
          <Card title="Weekly goals" aside={goalTotal > 0 && `${hours(minutesBetween(totals, monday, sunday))} of ${hours(goalTotal)} h`} className="grow">
            {goals.length > 0 ? (
              <ul className="flex flex-col gap-4">
                {goals.map((s) => {
                  const done = minutesBetween(totals, monday, sunday, s._id);
                  return (
                    <li key={s._id} className="flex flex-col gap-1.5">
                      <div className="flex justify-between gap-3">
                        <span className="truncate font-semibold">{s.name}</span>
                        <span className="shrink-0 text-sm text-muted">
                          {hours(done)} of {hours(s.weeklyGoalMinutes)} h
                        </span>
                      </div>
                      <ProgressBar value={done} of={s.weeklyGoalMinutes} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted">Set how many hours a week you want to spend on each subject.</p>
            )}
            <Link to="/settings#subjects" className="mt-3 flex min-h-11 w-fit items-center font-semibold text-soft-ink hover:underline">
              {goals.length > 0 ? "Change goals" : "Set goals"}
            </Link>
          </Card>
        </div>
      </div>
      <section className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-5 rounded-[14px] bg-card p-5">
        <div className="flex items-center gap-3.5">
          <span className="text-[44px] font-bold leading-none text-accent">{current}</span>
          <div>
            <h2 className="text-lg font-semibold">day study streak</h2>
            <p className="text-muted">{longest > 0 ? `Your longest is ${longest} ${longest === 1 ? "day" : "days"}.` : "Study today to start one."}</p>
          </div>
        </div>
        <div role="img" aria-label={`You studied on ${lastDays.filter((d) => studied.has(d)).length} of the last 28 days`} className="grid flex-1 basis-72 gap-1.5" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
          {lastDays.map((d) => (
            <span key={d} className={`h-6 rounded-md ${!studied.has(d) ? "bg-page" : d === today ? "bg-accent" : "bg-bar"}`} />
          ))}
        </div>
      </section>
      {logging && <LogForm onClose={() => setLogging(false)} />}
    </>
  );
}
