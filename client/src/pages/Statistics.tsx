import { useState } from "react";
import { Link } from "react-router-dom";
import BarChart from "../components/ui/BarChart";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Icon from "../components/ui/Icon";
import ProgressBar from "../components/ui/ProgressBar";
import { addDays, dayMonth, fullDayMonth, hours, startOfWeek } from "../lib/dates";
import { minutesBetween, streaks } from "../lib/stats";
import { byDue, dueLabel, finishedDay, finishedOnTime, isDone } from "../lib/tasks";
import { useToday } from "../store/clockStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export default function Statistics() {
  const { tasks, subjects, totals } = usePlannerStore();
  const openTask = useUiStore((s) => s.openTask);
  const today = useToday();
  const [weeksBack, setWeeksBack] = useState(0);

  const monday = addDays(startOfWeek(today), -7 * weeksBack);
  const sunday = addDays(monday, 6);
  const finishedIn = (from: string) =>
    tasks.filter((t) => {
      const day = finishedDay(t);
      return day !== null && day >= from && day <= addDays(from, 6);
    });

  const finished = finishedIn(monday);
  const before = finishedIn(addDays(monday, -7)).length;
  const withDue = finished.filter((t) => t.dueDate);
  const onTime = withDue.filter(finishedOnTime).length;
  const studied = minutesBetween(totals, monday, sunday);
  const goal = subjects.reduce((sum, s) => sum + s.weeklyGoalMinutes, 0);
  const streak = streaks(totals, today);
  const change = finished.length - before;

  const numbers = [
    { value: `${hours(studied)} h`, label: "Study time", note: goal === 0 ? "No weekly goal set" : studied >= goal ? "You reached your goal" : `${hours(goal - studied)} h below your goal` },
    { value: String(finished.length), label: finished.length === 1 ? "Task finished" : "Tasks finished", note: change === 0 ? "Same as the week before" : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than the week before` },
    { value: withDue.length ? `${Math.round((100 * onTime) / withDue.length)}%` : "None", label: "Finished on time", note: withDue.length ? `${onTime} of ${plural(withDue.length, "task")} with a due date` : "No tasks with a due date" },
    { value: plural(streak.current, "day"), label: "Study streak", note: streak.longest ? `Your longest is ${streak.longest}` : "Study today to start one" },
  ];

  const weeks = Array.from({ length: 8 }, (_, i) => addDays(monday, 7 * (i - 7))).map((from) => ({ from, count: finishedIn(from).length }));

  const bySubject = [...subjects.map((s) => ({ id: s._id as string | null, name: s.name })), { id: null, name: "Other" }]
    .map((s) => ({ ...s, minutes: minutesBetween(totals, monday, sunday, s.id) }))
    .filter((s) => s.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);

  const progress = subjects
    .map((s) => {
      const mine = tasks.filter((t) => t.subject === s._id);
      return { ...s, total: mine.length, done: mine.filter(isDone).length };
    })
    .filter((s) => s.total > 0);

  const deadlines = tasks.filter((t) => !isDone(t) && t.dueDate && t.dueDate >= today).sort(byDue).slice(0, 6);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold leading-tight">Statistics</h1>
          <p className="mt-1 text-muted">
            {weeksBack === 0 ? `Week of ${fullDayMonth(monday)}, up to today` : `${dayMonth(monday)} to ${dayMonth(sunday)}`}
          </p>
        </div>
        <div className="flex items-center">
          <button type="button" aria-label="Previous week" onClick={() => setWeeksBack(weeksBack + 1)} className="flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-soft">
            <Icon name="back" />
          </button>
          <Button variant="quiet" className="!px-3" disabled={weeksBack === 0} onClick={() => setWeeksBack(0)}>
            This week
          </Button>
          <button type="button" aria-label="Next week" disabled={weeksBack === 0} onClick={() => setWeeksBack(weeksBack - 1)} className="flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-soft disabled:opacity-40">
            <Icon name="forward" />
          </button>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-5 rounded-[14px] bg-card p-5 lg:grid-cols-4">
        {numbers.map((n) => (
          <div key={n.label} className="flex flex-col">
            <dt className="order-2 mt-1 font-semibold">{n.label}</dt>
            <dd className="order-1 text-[28px] font-bold leading-tight sm:text-[34px]">{n.value}</dd>
            <dd className="order-3 text-sm text-muted">{n.note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="Tasks finished each week" className="min-w-0">
          <BarChart
            height={170}
            summary={`Tasks finished each week: ${weeks.map((w) => `${dayMonth(w.from)}, ${w.count}`).join("; ")}`}
            bars={weeks.map((w) => ({ label: dayMonth(w.from), value: w.count, text: String(w.count), current: w.from === monday }))}
          />
        </Card>

        <Card title="Study time by subject" className="min-w-0">
          {bySubject.length > 0 ? (
            <ul className="flex flex-col gap-4">
              {bySubject.map((s) => (
                <li key={s.name} className="grid grid-cols-[90px_1fr_52px] items-center gap-3">
                  <span className="truncate font-semibold">{s.name}</span>
                  <span aria-hidden="true" className="block h-6 rounded-r-md rounded-l bg-bar" style={{ width: `${Math.max(2, (100 * s.minutes) / bySubject[0].minutes)}%` }} />
                  <span className="text-right font-semibold">{hours(s.minutes)} h</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">
              No study time in this week.{" "}
              <Link to="/focus" className="font-semibold text-soft-ink underline">
                Start a focus session
              </Link>
            </p>
          )}
        </Card>

        <Card title="Progress by subject" className="min-w-0">
          {progress.length > 0 ? (
            <ul className="flex flex-col gap-4">
              {progress.map((s) => (
                <li key={s._id} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-3">
                    <span className="truncate font-semibold">{s.name}</span>
                    <span className="shrink-0 text-sm text-muted">
                      {s.done} of {plural(s.total, "task")}
                    </span>
                  </div>
                  <ProgressBar value={s.done} of={s.total} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Give your tasks a subject to see how each one is going.</p>
          )}
        </Card>

        <Card title="Upcoming deadlines" className="min-w-0">
          {deadlines.length > 0 ? (
            <ul>
              {deadlines.map((task) => (
                <li key={task._id} className="border-t border-line">
                  <button type="button" onClick={() => openTask({ task })} className="flex min-h-[46px] w-full items-center gap-3 rounded text-left hover:text-soft-ink">
                    <span className="min-w-0 grow truncate font-medium">{task.title}</span>
                    <span className="shrink-0 text-sm text-muted">{dueLabel(task, today)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No deadlines ahead.</p>
          )}
        </Card>
      </div>
    </>
  );
}
