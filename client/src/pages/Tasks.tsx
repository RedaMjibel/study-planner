import { useMemo, useState } from "react";
import TaskRow from "../components/TaskRow";
import Button from "../components/ui/Button";
import Empty from "../components/ui/Empty";
import Segments from "../components/ui/Segments";
import { addDays } from "../lib/dates";
import { byDue, groupNames, groupOf, isDone, isOverdue } from "../lib/tasks";
import { useNow, useToday } from "../store/clockStore";
import { noFilters, useFilterStore, type Filters } from "../store/filterStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";

const statuses: { value: Filters["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "To do" },
  { value: "in-progress", label: "In progress" },
  { value: "done", label: "Done" },
];

const PAGE = 20;
const selectStyle = "min-h-11 max-w-44 rounded-[10px] border border-control bg-card px-3 font-medium";

export default function Tasks() {
  const { tasks, subjects, projects } = usePlannerStore();
  const { filters, setFilters, clear } = useFilterStore();
  const openTask = useUiStore((s) => s.openTask);
  const now = useNow();
  const today = useToday();
  const [finishedShown, setFinishedShown] = useState(PAGE);

  const tags = useMemo(() => [...new Set(tasks.flatMap((t) => t.tags))].sort((a, b) => a.localeCompare(b)), [tasks]);

  const visible = useMemo(() => {
    const words = filters.text.toLowerCase().split(/\s+/).filter(Boolean);
    const weekAhead = addDays(today, 7);
    return tasks.filter((t) => {
      const text = [t.title, t.description, ...t.tags, ...t.subtasks.map((s) => s.title)].join(" ").toLowerCase();
      const due =
        filters.due === "all" ||
        (filters.due === "overdue" && isOverdue(t, now)) ||
        (filters.due === "today" && t.dueDate === today) ||
        (filters.due === "week" && t.dueDate !== null && t.dueDate >= today && t.dueDate <= weekAhead) ||
        (filters.due === "none" && !t.dueDate);
      return (
        due &&
        words.every((w) => text.includes(w)) &&
        (filters.status === "all" || t.status === filters.status) &&
        (filters.priority === "all" || t.priority === filters.priority) &&
        (filters.subject === "all" || (t.subject ?? "none") === filters.subject) &&
        (filters.project === "all" || (t.project ?? "none") === filters.project) &&
        (filters.tag === "all" || t.tags.includes(filters.tag))
      );
    });
  }, [tasks, filters, now, today]);

  const groups = groupNames
    .map((name) => {
      const items = visible.filter((t) => groupOf(t, now) === name);
      items.sort(name === "Finished" ? (a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "") : byDue);
      return { name, items };
    })
    .filter((g) => g.items.length > 0);

  const doneCount = tasks.filter(isDone).length;
  const filtered = Object.keys(noFilters).some((key) => filters[key as keyof Filters] !== noFilters[key as keyof Filters]);

  return (
    <>
      <h1 className="text-[28px] font-bold leading-tight">Tasks</h1>
      {tasks.length > 0 && (
        <p className="mt-1 text-muted">
          {tasks.length - doneCount} open, {doneCount} done
        </p>
      )}

      {tasks.length === 0 ? (
        <div className="mt-6">
          <Empty title="Nothing to study yet" action={<Button onClick={() => openTask()}>Add a task</Button>}>
            Add your first task and it will show up here.
          </Empty>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <Segments label="Status" options={statuses} value={filters.status} onChange={(status) => setFilters({ status })} />
            <input
              type="search"
              aria-label="Find in tasks"
              placeholder="Find in tasks"
              value={filters.text}
              onChange={(e) => setFilters({ text: e.target.value })}
              className="min-h-11 min-w-0 flex-1 basis-44 rounded-[10px] border border-control bg-card px-3"
            />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <select aria-label="Subject" value={filters.subject} onChange={(e) => setFilters({ subject: e.target.value })} className={selectStyle}>
              <option value="all">All subjects</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
              <option value="none">No subject</option>
            </select>
            <select aria-label="Project" value={filters.project} onChange={(e) => setFilters({ project: e.target.value })} className={selectStyle}>
              <option value="all">All projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.category ? `${p.category}: ${p.name}` : p.name}
                </option>
              ))}
              <option value="none">No project</option>
            </select>
            <select aria-label="Priority" value={filters.priority} onChange={(e) => setFilters({ priority: e.target.value as Filters["priority"] })} className={selectStyle}>
              <option value="all">Any priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select aria-label="Due" value={filters.due} onChange={(e) => setFilters({ due: e.target.value as Filters["due"] })} className={selectStyle}>
              <option value="all">Any due date</option>
              <option value="overdue">Overdue</option>
              <option value="today">Today</option>
              <option value="week">Next 7 days</option>
              <option value="none">No due date</option>
            </select>
            {tags.length > 0 && (
              <select aria-label="Tag" value={filters.tag} onChange={(e) => setFilters({ tag: e.target.value })} className={selectStyle}>
                <option value="all">Any tag</option>
                {tags.map((tag) => (
                  <option key={tag}>{tag}</option>
                ))}
              </select>
            )}
            {filtered && (
              <Button variant="quiet" onClick={clear}>
                Clear filters
              </Button>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-6">
            {groups.map((group) => {
              const shown = group.name === "Finished" ? group.items.slice(0, finishedShown) : group.items;
              return (
                <section key={group.name}>
                  <h2 className="mb-2.5 text-lg font-semibold">
                    {group.name} <span className="font-medium text-muted">{group.items.length}</span>
                  </h2>
                  <ul className="divide-y divide-line rounded-[14px] bg-card px-4 py-1 sm:px-5">
                    {shown.map((task) => (
                      <TaskRow key={task._id} task={task} />
                    ))}
                  </ul>
                  {shown.length < group.items.length && (
                    <Button variant="quiet" className="mt-2" onClick={() => setFinishedShown(finishedShown + PAGE)}>
                      Show more
                    </Button>
                  )}
                </section>
              );
            })}
            {groups.length === 0 && (
              <Empty
                title="No tasks match these filters"
                action={
                  <Button variant="secondary" onClick={clear}>
                    Show all tasks
                  </Button>
                }
              />
            )}
          </div>
        </>
      )}
    </>
  );
}
