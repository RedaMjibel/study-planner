import { useState } from "react";
import SubjectChip from "../components/SubjectChip";
import PriorityChip from "../components/PriorityChip";
import TouchHint from "../components/TouchHint";
import Button from "../components/ui/Button";
import { addDays, relativeDay } from "../lib/dates";
import { doneSubtasks, dueLabel, finishedDay, isOverdue } from "../lib/tasks";
import { useDrag, type DragPoint } from "../lib/useDrag";
import { useTaskActions } from "../lib/useTaskActions";
import { useNow, useToday } from "../store/clockStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import type { Status, Task } from "../types/task";

const columns: { status: Status; name: string; move: string; next: Status; nextName: string }[] = [
  { status: "todo", name: "To do", move: "Start", next: "in-progress", nextName: "In progress" },
  { status: "in-progress", name: "In progress", move: "Finish", next: "done", nextName: "Done" },
  { status: "done", name: "Done", move: "Reopen", next: "todo", nextName: "To do" },
];

type Target = { status: Status; index: number };

export default function Board() {
  const { tasks, projects } = usePlannerStore();
  const openTask = useUiStore((s) => s.openTask);
  const { change } = useTaskActions();
  const now = useNow();
  const today = useToday();
  const [project, setProject] = useState("all");
  const [target, setTarget] = useState<Target | null>(null);

  const weekAgo = addDays(today, -7);
  const inColumn = (status: Status) => {
    const items = tasks.filter((t) => t.status === status && (project === "all" || t.project === project));
    if (status !== "done") return items.sort((a, b) => a.order - b.order);
    return items
      .filter((t) => (finishedDay(t) ?? "") > weekAgo)
      .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  };

  /** The column under the pointer, and the place among its cards. */
  const targetAt = ({ under, y }: DragPoint): Target | null => {
    const column = under?.closest<HTMLElement>("[data-column]");
    if (!column) return null;
    const above = [...column.querySelectorAll("[data-grab]")].filter((card) => {
      const box = card.getBoundingClientRect();
      return y > box.top + box.height / 2;
    });
    return { status: column.dataset.column as Status, index: above.length };
  };

  const drop = (task: Task, { status, index }: Target) => {
    if (status === "done") {
      if (task.status !== "done") void change(task, { status });
      return;
    }
    // Take a place between the two cards it was dropped between.
    const all = inColumn(status);
    const own = all.findIndex((t) => t._id === task._id);
    if (own !== -1 && (index === own || index === own + 1)) return;
    const before = all.slice(0, index).filter((t) => t._id !== task._id).at(-1);
    const after = all.slice(index).find((t) => t._id !== task._id);
    const order = before && after ? (before.order + after.order) / 2 : before ? before.order + 1000 : after ? after.order - 1000 : task.order;
    void change(task, { status, order });
  };

  const { dragged, grab } = useDrag<string>({
    onMove: (_id, point) => {
      const next = targetAt(point);
      setTarget((last) => (last?.status === next?.status && last?.index === next?.index ? last : next));
    },
    onDrop: (id, point) => {
      const task = tasks.find((t) => t._id === id);
      const to = targetAt(point);
      if (task && to) drop(task, to);
    },
    onEnd: () => setTarget(null),
  });

  const card = (task: Task, index: number, column: (typeof columns)[number]) => {
    const overdue = isOverdue(task, now);
    return (
      <li
        key={task._id}
        {...grab(task._id)}
        className={`relative flex flex-col gap-2 rounded-xl border border-line bg-card p-4 ${dragged === task._id ? "opacity-50" : ""}`}
      >
        {dragged && column.status !== "done" && target?.status === column.status && target.index === index && <Marker className="-top-2" />}
        {dragged && column.status !== "done" && target?.status === column.status && target.index === index + 1 && <Marker className="-bottom-2" />}
        <div className="flex flex-wrap gap-1.5 empty:hidden">
          <SubjectChip id={task.subject} />
          {task.priority === "high" && <PriorityChip priority="high" />}
        </div>
        <button type="button" aria-label={`Edit ${task.title}`} onClick={() => openTask({ task })} className="break-words rounded text-left text-base font-semibold leading-snug hover:text-soft-ink">
          {task.title}
        </button>
        {task.subtasks.length > 0 && (
          <p className="text-sm text-muted">
            {doneSubtasks(task)} of {task.subtasks.length} steps done
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm ${overdue ? "font-semibold text-danger-ink" : "text-muted"}`}>
            {task.status === "done" ? `Finished ${finishedText(task, today)}` : dueLabel(task, today)}
          </span>
          <Button variant="quiet" className="-my-1 -mr-2 !px-2.5" aria-label={`Move ${task.title} to ${column.nextName}`} onClick={() => void change(task, { status: column.next })}>
            {column.move}
          </Button>
        </div>
      </li>
    );
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold leading-tight">Board</h1>
          <p className="mt-1 text-muted">Drag a card to reorder it or change column, or use its move button.<TouchHint /></p>
        </div>
        {projects.length > 0 && (
          <select aria-label="Project" value={project} onChange={(e) => setProject(e.target.value)} className="min-h-11 max-w-56 rounded-[10px] border border-control bg-card px-3 font-medium">
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-3">
        {columns.map((column) => {
          const items = inColumn(column.status);
          return (
            <section
              key={column.status}
              aria-label={column.name}
              data-column={column.status}
              className={`flex flex-col gap-3 rounded-2xl border border-line p-3.5 lg:min-h-[560px] ${dragged && target?.status === column.status ? "bg-soft" : ""}`}
            >
              <div className="flex items-center justify-between px-1.5 pt-1">
                <h2 className="text-lg font-semibold">{column.name}</h2>
                <span className="font-semibold text-muted">{items.length}</span>
              </div>
              {items.length > 0 && <ul className="flex flex-col gap-3">{items.map((task, i) => card(task, i, column))}</ul>}
              {column.status === "done" ? (
                <p className="px-1.5 text-sm text-muted">Shows the last 7 days. Older ones are in Tasks.</p>
              ) : (
                <Button
                  variant="quiet"
                  className="self-start !px-2"
                  aria-label={`Add a task to ${column.name}`}
                  onClick={() => openTask({ defaults: { status: column.status, project: project === "all" ? null : project } })}
                >
                  Add a task
                </Button>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function Marker({ className }: { className: string }) {
  return <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 h-1 rounded-full bg-accent ${className}`} />;
}

const finishedText = (task: Task, today: string) => {
  const day = finishedDay(task);
  if (!day) return "earlier";
  const label = relativeDay(day, today);
  return label === "Today" || label === "Yesterday" ? label.toLowerCase() : label;
};
