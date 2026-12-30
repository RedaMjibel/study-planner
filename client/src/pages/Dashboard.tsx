import { Link } from "react-router-dom";
import PriorityChip from "../components/PriorityChip";
import SubjectChip from "../components/SubjectChip";
import TimeGrid from "../components/TimeGrid";
import BarChart from "../components/ui/BarChart";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ProgressBar from "../components/ui/ProgressBar";
import { hours, longDate, startOfWeek, addDays, weekday, weekOf } from "../lib/dates";
import { byDay, countdown, daysUntil, examWhen, knownTopics, nextTopic } from "../lib/exams";
import { minutesBetween, minutesOn, streaks } from "../lib/stats";
import { byDue, doneSubtasks, dueText, finishedDay, isDone, isOverdue } from "../lib/tasks";
import { useTaskActions } from "../lib/useTaskActions";
import { useAuthStore } from "../store/authStore";
import { useNow, useToday } from "../store/clockStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";

const RING = 2 * Math.PI * 26;
const linkStyle = "flex min-h-11 items-center font-semibold text-soft-ink hover:underline";

const greeting = (hour: number) => (hour < 5 ? "Good evening" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export default function Dashboard() {
  const name = useAuthStore((s) => s.user?.name.split(" ")[0]);
  const { tasks, subjects, exams, totals } = usePlannerStore();
  const openTask = useUiStore((s) => s.openTask);
  const { toggle } = useTaskActions();
  const now = useNow();
  const today = useToday();

  const open = tasks.filter((t) => !isDone(t));
  const withDue = open.filter((t) => t.dueDate).sort(byDue);
  const soon = withDue.slice(0, 3);
  const overdue = withDue.filter((t) => isOverdue(t, now)).length;
  const thisWeek = withDue.filter((t) => !isOverdue(t, now) && (t.dueDate as string) <= addDays(today, 7)).length;

  const todays = tasks.filter((t) => (isDone(t) ? finishedDay(t) === today : t.dueDate !== null && t.dueDate <= today)).sort(byDue);
  const doneToday = todays.filter(isDone).length;
  const percent = todays.length ? Math.round((100 * doneToday) / todays.length) : 0;

  const monday = startOfWeek(today);
  const week = weekOf(today).map((day) => ({ day, minutes: minutesOn(totals, day) }));
  const studied = minutesBetween(totals, monday, addDays(monday, 6));
  const goal = subjects.reduce((sum, s) => sum + s.weeklyGoalMinutes, 0);
  const streak = streaks(totals, today);

  const progress = subjects
    .map((s) => {
      const mine = tasks.filter((t) => t.subject === s._id);
      return { ...s, total: mine.length, done: mine.filter(isDone).length };
    })
    .filter((s) => s.total > 0);

  const comingExams = exams.filter((e) => e.day >= today).sort(byDay);
  const exam = comingExams[0];
  const studyNext = exam && nextTopic(exam);

  const summary =
    tasks.length === 0
      ? "Add your first task to get started."
      : [overdue > 0 && `${plural(overdue, "task")} overdue`, thisWeek > 0 && `${thisWeek} due in the next 7 days`].filter(Boolean).join(", ") || "Nothing due in the next 7 days.";

  return (
    <div className="flex flex-col items-start gap-6 xl:flex-row">
      <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="break-words text-[28px] font-bold leading-tight">
              {greeting(new Date(now).getHours())}, {name}
            </h1>
            <p className="mt-1 text-muted">{summary}</p>
          </div>
          <Link to="/focus" className="flex min-h-11 items-center rounded-[10px] bg-soft px-4 font-semibold text-soft-ink hover:opacity-90">
            Start a focus session
          </Link>
        </div>

        {exam && (
          <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[14px] bg-card p-5">
            <p className="w-20 shrink-0 text-center text-accent">
              {daysUntil(exam.day, today) > 1 ? (
                <>
                  <span className="block text-[40px] font-bold leading-none">{daysUntil(exam.day, today)}</span>
                  <span className="text-sm font-semibold">days to go</span>
                </>
              ) : (
                <span className="text-lg font-bold">{countdown(exam, today)}</span>
              )}
            </p>
            <div className="min-w-0 flex-1 basis-56">
              <h2 className="break-words text-lg font-semibold leading-snug">{exam.title}</h2>
              <p className="text-sm text-muted">{examWhen(exam)}</p>
              {exam.topics.length > 0 && (
                <p className="mt-1.5 break-words">{studyNext ? `Next to study: ${studyNext.title}. ${knownTopics(exam)} of ${plural(exam.topics.length, "chapter")} known.` : "You know every chapter."}</p>
              )}
            </div>
            <Link to="/exams" className={linkStyle}>
              {comingExams.length > 1 ? `See all ${comingExams.length} exams` : "Open exams"}
            </Link>
          </section>
        )}

        <section>
          <h2 className="mb-3 text-lg font-semibold">Due soon</h2>
          {soon.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {soon.map((task) => (
                <li key={task._id} className="flex min-w-0 flex-col gap-2.5 rounded-[14px] bg-card p-[18px]">
                  <div className="flex flex-wrap gap-1.5">
                    <SubjectChip id={task.subject} />
                    <PriorityChip priority={task.priority} />
                  </div>
                  <button type="button" aria-label={`Edit ${task.title}`} onClick={() => openTask({ task })} className="flex grow items-start break-words rounded text-left text-base font-semibold leading-snug hover:text-soft-ink">
                    {task.title}
                  </button>
                  <p className={`text-sm ${isOverdue(task, now) ? "font-semibold text-danger-ink" : "text-muted"}`}>{dueText(task, today)}</p>
                  {task.subtasks.length > 0 && (
                    <>
                      <ProgressBar value={doneSubtasks(task)} of={task.subtasks.length} className="h-1.5" />
                      <p className="text-sm text-muted">
                        {doneSubtasks(task)} of {task.subtasks.length} steps done
                      </p>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-card p-5">
              <p className="text-muted">Tasks with a due date show up here.</p>
              <Button variant="secondary" onClick={() => openTask({ defaults: { dueDate: today } })}>
                Add a task for today
              </Button>
            </div>
          )}
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="min-w-0 rounded-[14px] bg-card p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Today</h2>
              <svg role="img" aria-label={`${doneToday} of ${todays.length} tasks done today`} width="64" height="64" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="26" fill="none" stroke="var(--soft)" strokeWidth="8" />
                {percent > 0 && <circle cx="32" cy="32" r="26" fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(RING * percent) / 100} ${RING}`} transform="rotate(-90 32 32)" />}
                <text x="32" y="37" textAnchor="middle" fontSize="14" fontWeight="700" fill="currentColor">
                  {percent}%
                </text>
              </svg>
            </div>
            {todays.length > 0 ? (
              <ul>
                {todays.slice(0, 8).map((task) => {
                  const done = isDone(task);
                  return (
                    <li key={task._id} className="border-t border-line">
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5">
                        <input type="checkbox" checked={done} onChange={() => toggle(task)} className="h-5 w-5 shrink-0 accent-accent" />
                        <span className={`min-w-0 grow break-words ${done ? "text-muted line-through" : ""}`}>{task.title}</span>
                        <span className="shrink-0 text-[13px] text-muted">{subjects.find((s) => s._id === task.subject)?.name}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted">Nothing is due today.</p>
            )}
            {todays.length > 8 && (
              <Link to="/tasks" className={linkStyle}>
                See all {todays.length}
              </Link>
            )}
          </section>

          <div className="flex min-w-0 flex-col gap-4">
            <Card title="Study time" aside={goal > 0 ? `${hours(studied)} of ${hours(goal)} h this week` : `${hours(studied)} h this week`} className="grow">
              <BarChart
                height={130}
                summary={`Hours studied this week: ${week.map((d) => `${weekday(d.day)} ${hours(d.minutes)}`).join(", ")}`}
                bars={week.map((d) => ({ label: weekday(d.day), value: d.minutes, text: `${hours(d.minutes)}h`, current: d.day === today }))}
              />
            </Card>
            <section className="flex items-center gap-4 rounded-[14px] bg-soft px-5 py-[18px] text-soft-ink">
              <span className="text-[40px] font-bold leading-none">{streak.current}</span>
              <div>
                <h2 className="font-semibold">day study streak</h2>
                <p className="text-sm">{streak.longest > 0 ? `Your longest is ${plural(streak.longest, "day")}.` : "Study today to start one."}</p>
              </div>
            </section>
          </div>
        </div>

        {progress.length > 0 && (
          <Card
            title="Progress by subject"
            aside={
              <Link to="/statistics" className={linkStyle}>
                See statistics
              </Link>
            }
          >
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {progress.map((s) => (
                <li key={s._id} className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex justify-between gap-2 font-semibold">
                    <span className="truncate">{s.name}</span>
                    <span>{Math.round((100 * s.done) / s.total)}%</span>
                  </div>
                  <ProgressBar value={s.done} of={s.total} />
                  <span className="text-[13px] text-muted">
                    {s.done} of {plural(s.total, "task")}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <Card
        title={longDate(today)}
        aside={
          <Link to="/calendar" className={linkStyle}>
            Calendar
          </Link>
        }
        className="w-full xl:w-[300px] xl:shrink-0"
      >
        <TimeGrid days={[today]} headings={false} />
      </Card>
    </div>
  );
}
