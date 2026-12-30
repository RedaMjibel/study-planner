import { useEffect, useMemo, useState } from "react";
import { toApiError } from "../api/client";
import TimeGrid from "../components/TimeGrid";
import TouchHint from "../components/TouchHint";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Icon from "../components/ui/Icon";
import Segments from "../components/ui/Segments";
import { addDays, addMonths, clock, dayMonth, duration, fromDay, fullDayMonth, longDate, monthGrid, monthYear, relativeDay, weekOf } from "../lib/dates";
import { byDue, dueLabel, dueText, isDone } from "../lib/tasks";
import { byDay } from "../lib/exams";
import { happensOn } from "../lib/lessons";
import { colorStyle } from "../lib/colors";
import { minuteAt } from "../lib/schedule";
import { useDrag, type DragPoint } from "../lib/useDrag";
import { useTaskActions } from "../lib/useTaskActions";
import { useToday } from "../store/clockStore";
import { useNoticeStore } from "../store/noticeStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import type { Block } from "../types/planner";
import type { Task } from "../types/task";

type View = "day" | "week" | "month";
type Dragged = { kind: "plan"; task: Task } | { kind: "due"; task: Task } | { kind: "block"; block: Block };
type Landing = { day: string; start: number | null; minutes: number };

const views: { value: View; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PLAN_MINUTES = 60;

export default function Calendar() {
  const { tasks, blocks, lessons, exams, subjects, loadBlocks, addBlock, updateBlock } = usePlannerStore();
  const { openTask, openBlock, openLesson, openExam } = useUiStore();
  const showNotice = useNoticeStore((s) => s.show);
  const { change } = useTaskActions();
  const today = useToday();
  const [view, setView] = useState<View>(() => (window.matchMedia("(min-width: 768px)").matches ? "week" : "day"));
  const [day, setDay] = useState(today);
  const [landing, setLanding] = useState<Landing | null>(null);

  const days = useMemo(() => (view === "day" ? [day] : view === "week" ? weekOf(day) : monthGrid(day)), [view, day]);
  const from = days[0];
  const to = days[days.length - 1];

  useEffect(() => {
    loadBlocks(from, to).catch((error) => showNotice(toApiError(error).message));
  }, [from, to, loadBlocks, showNotice]);

  const move = (direction: 1 | -1) => setDay(view === "day" ? addDays(day, direction) : view === "week" ? addDays(day, 7 * direction) : addMonths(day, direction));

  const heading =
    view === "day" ? longDate(day) : view === "month" ? monthYear(day) : from.slice(0, 7) === to.slice(0, 7) ? `${fromDay(from).getDate()} to ${fullDayMonth(to)}` : `${dayMonth(from)} to ${dayMonth(to)}`;

  const attempt = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      showNotice(toApiError(error).message);
    }
  };

  const plan = (task: Task, onDay: string, start: number) =>
    attempt(() => addBlock({ title: task.title, task: task._id, subject: task.subject, day: onDay, start, minutes: PLAN_MINUTES }));

  const place = (block: Block, onDay: string, start: number) =>
    attempt(() => updateBlock(block._id, { title: block.title, task: block.task, subject: block.subject, minutes: block.minutes, day: onDay, start }));

  /** The day under the pointer, and the time too when the view shows hours. */
  const landingAt = (item: Dragged, { under, y, grabbedY }: DragPoint): Landing | null => {
    const column = under?.closest<HTMLElement>("[data-day]");
    if (!column?.dataset.day) return null;
    const minutes = item.kind === "block" ? item.block.minutes : PLAN_MINUTES;
    if (view === "month") return { day: column.dataset.day, start: null, minutes };
    const minute = minuteAt(column, item.kind === "block" ? y - grabbedY : y);
    return { day: column.dataset.day, start: Math.max(0, Math.min(1440 - minutes, Math.round(minute / 15) * 15)), minutes };
  };

  const { grab } = useDrag<Dragged>({
    onMove: (item, point) => {
      const next = landingAt(item, point);
      setLanding((last) => (last?.day === next?.day && last?.start === next?.start ? last : next));
    },
    onDrop: (item, point) => {
      const to = landingAt(item, point);
      if (!to) return;
      if (item.kind === "block") {
        const start = to.start ?? item.block.start;
        if (to.day !== item.block.day || start !== item.block.start) void place(item.block, to.day, start);
      } else if (item.kind === "due" && to.start === null) {
        if (to.day !== item.task.dueDate) void change(item.task, { dueDate: to.day });
      } else void plan(item.task, to.day, to.start ?? 9 * 60);
    },
    onEnd: () => setLanding(null),
  });

  const planned = new Set(blocks.filter((b) => b.day >= today).map((b) => b.task));
  const unplanned = tasks.filter((t) => !isDone(t) && !planned.has(t._id)).sort(byDue);
  const dueInView = view === "month" ? [] : tasks.filter((t) => !isDone(t) && t.dueDate && t.dueDate >= from && t.dueDate <= to).sort(byDue);

  const examsInView = view === "month" ? [] : exams.filter((e) => e.day >= from && e.day <= to).sort(byDay);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold leading-tight">{heading}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center">
            <button type="button" aria-label={`Previous ${view}`} onClick={() => move(-1)} className="flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-soft">
              <Icon name="back" />
            </button>
            <Button variant="quiet" className="!px-3" onClick={() => setDay(today)}>
              Today
            </Button>
            <button type="button" aria-label={`Next ${view}`} onClick={() => move(1)} className="flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-soft">
              <Icon name="forward" />
            </button>
          </div>
          <Segments label="View" options={views} value={view} onChange={setView} />
          <Button variant="secondary" onClick={() => openBlock({ defaults: { day } })}>
            Add to calendar
          </Button>
          <Button variant="secondary" onClick={() => openLesson()}>
            Add a class
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-col items-start gap-5 xl:flex-row">
        <section aria-label="Calendar" data-scroll-x className="w-full min-w-0 flex-1 overflow-x-auto rounded-[14px] bg-card p-3 sm:p-4">
          {examsInView.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-muted">Exams</span>
              {examsInView.map((exam) => (
                <button
                  key={exam._id}
                  type="button"
                  onClick={() => openExam({ exam })}
                  className="min-h-8 max-w-full truncate rounded-md border-[1.5px] border-current px-2.5 text-[13px] font-semibold"
                  style={colorStyle(subjects.find((s) => s._id === exam.subject))}
                >
                  {[exam.title, relativeDay(exam.day, today), exam.time].filter(Boolean).join(", ")}
                </button>
              ))}
            </div>
          )}
          {dueInView.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-muted">Due</span>
              {dueInView.map((task) => (
                <button
                  key={task._id}
                  type="button"
                  onClick={() => openTask({ task })}
                  className="min-h-8 max-w-full truncate rounded-md px-2.5 text-[13px] font-semibold"
                  style={colorStyle(subjects.find((s) => s._id === task.subject))}
                >
                  {task.title}, {dueLabel(task, today)}
                </button>
              ))}
            </div>
          )}

          {view !== "month" ? (
            <TimeGrid days={days} grab={(block) => grab({ kind: "block", block })} landing={landing?.start == null ? null : { ...landing, start: landing.start }} />
          ) : (
            <div className="grid min-w-[640px] grid-cols-7 gap-1.5">
              {weekdays.map((name) => (
                <div key={name} className="px-2 py-1 text-[13px] text-muted">
                  {name}
                </div>
              ))}
              {days.map((cell) => {
                const timed = [
                  ...lessons
                    .filter((lesson) => happensOn(lesson, cell))
                    .map((lesson) => ({ id: lesson._id, start: lesson.start, label: `${clock(lesson.start)} ${lesson.title}`, name: `${lesson.title}, ${clock(lesson.start)}`, subject: lesson.subject, done: false, drag: null, open: () => openLesson({ lesson, day: cell }) })),
                  ...blocks
                    .filter((b) => b.day === cell)
                    .map((block) => {
                      const task = tasks.find((t) => t._id === block.task);
                      return {
                        id: block._id,
                        start: block.start,
                        label: `${clock(block.start)} ${task?.title ?? block.title}`,
                        name: `${task?.title ?? block.title}, ${clock(block.start)}`,
                        subject: task ? task.subject : block.subject,
                        done: task?.status === "done",
                        drag: { kind: "block", block } as Dragged,
                        open: () => openBlock({ block }),
                      };
                    }),
                ].sort((a, b) => a.start - b.start);
                const items = [
                  ...exams
                    .filter((e) => e.day === cell)
                    .map((exam) => ({ id: exam._id, label: `Exam: ${exam.title}`, name: `Exam: ${exam.title}`, subject: exam.subject, done: false, drag: null, open: () => openExam({ exam }) })),
                  ...tasks
                    .filter((t) => t.dueDate === cell)
                    .map((task) => ({ id: task._id, label: task.title, name: `${task.title}, due`, subject: task.subject, done: isDone(task), drag: { kind: "due", task } as Dragged, open: () => openTask({ task }) })),
                  ...timed,
                ];
                const inMonth = cell.slice(0, 7) === day.slice(0, 7);
                return (
                  <div
                    key={cell}
                    data-day={cell}
                    className={`flex min-h-[116px] min-w-0 flex-col gap-1 rounded-[10px] border p-1.5 ${cell === today ? "border-accent bg-soft" : "border-line"} ${landing?.day === cell ? "outline-dashed outline-2 outline-accent" : ""}`}
                  >
                    <button
                      type="button"
                      aria-label={`Open ${longDate(cell)}`}
                      onClick={() => {
                        setDay(cell);
                        setView("day");
                      }}
                      className={`h-7 w-7 self-start rounded-md font-semibold hover:bg-page ${inMonth ? "" : "text-muted"}`}
                    >
                      {Number(cell.slice(8))}
                    </button>
                    {items.slice(0, 3).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        {...(item.drag && grab(item.drag))}
                        aria-label={item.name}
                        title={item.name}
                        onClick={item.open}
                        className={`min-h-6 truncate rounded-[5px] px-1.5 text-left text-xs font-semibold ${item.done ? "line-through opacity-70" : ""} ${item.drag ? "" : "border border-current"}`}
                        style={colorStyle(subjects.find((s) => s._id === item.subject))}
                      >
                        {item.label}
                      </button>
                    ))}
                    {items.length > 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setDay(cell);
                          setView("day");
                        }}
                        className="min-h-6 self-start rounded px-1.5 text-xs font-semibold text-soft-ink hover:underline"
                      >
                        {items.length - 3} more
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <Card title="Not planned yet" className="w-full xl:w-64">
          <p className="-mt-2 mb-3 text-sm text-muted">Drag a task onto a day to set aside time for it, or press Plan.<TouchHint /></p>
          {unplanned.length === 0 ? (
            <p>Every open task has time in the calendar.</p>
          ) : (
            <ul className="flex flex-col gap-2 xl:max-h-[620px] xl:overflow-y-auto">
              {unplanned.map((task) => (
                <li
                  key={task._id}
                  {...grab({ kind: "plan", task })}
                  className="flex items-center justify-between gap-2 rounded-[10px] py-1.5 pl-3 pr-1"
                  style={colorStyle(subjects.find((s) => s._id === task.subject))}
                >
                  <div className="min-w-0">
                    <p className="break-words font-semibold leading-snug">{task.title}</p>
                    <p className="text-sm">{task.dueDate ? dueText(task, today) : `Plans ${duration(PLAN_MINUTES)}`}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Plan ${task.title}`}
                    onClick={() => openBlock({ defaults: { task: task._id, day: view === "month" || day < today ? today : day } })}
                    className="min-h-11 shrink-0 rounded-lg px-2.5 text-sm font-bold underline"
                  >
                    Plan
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
