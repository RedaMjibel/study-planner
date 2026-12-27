import { useEffect, useMemo, useState } from "react";
import TaskCard from "../components/TaskCard";
import TaskForm from "../components/TaskForm";
import Button from "../components/ui/Button";
import Icon from "../components/ui/Icon";
import { useTaskStore, type Filters } from "../store/taskStore";

const tabs: { value: Filters["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "To do" },
  { value: "in-progress", label: "In progress" },
  { value: "done", label: "Done" },
];

export default function Tasks() {
  const { tasks, state, error, filters, fetchTasks, setFilters } = useTaskStore();
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  const visible = useMemo(
    () =>
      tasks.filter(
        (t) => (filters.status === "all" || t.status === filters.status) && (filters.priority === "all" || t.priority === filters.priority)
      ),
    [tasks, filters]
  );

  const doneCount = tasks.filter((t) => t.status === "done").length;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold leading-tight">Tasks</h1>
          {state === "ready" && tasks.length > 0 && (
            <p className="mt-1 text-muted">
              {tasks.length - doneCount} open, {doneCount} done
            </p>
          )}
        </div>
        <Button onClick={() => setCreating(true)}>
          New task
          <Icon name="plus" size={18} />
        </Button>
      </header>

      {state === "loading" && tasks.length === 0 && (
        <p role="status" className="mt-6 rounded-[14px] bg-card px-5 py-12 text-center text-muted">
          Loading your tasks…
        </p>
      )}

      {state === "failed" && (
        <section role="alert" className="mt-6 rounded-[14px] bg-card px-5 py-12 text-center">
          <h2 className="text-lg font-semibold">Your tasks didn't load</h2>
          <p className="mb-5 mt-1.5 text-muted">{error}</p>
          <Button variant="secondary" onClick={() => void fetchTasks()}>
            Try again
          </Button>
        </section>
      )}

      {state === "ready" && tasks.length === 0 && (
        <section className="mt-6 rounded-[14px] bg-card px-5 py-12 text-center">
          <h2 className="text-lg font-semibold">Nothing to study yet</h2>
          <p className="mb-5 mt-1.5 text-muted">Add your first task and it will show up here.</p>
          <Button onClick={() => setCreating(true)}>Add a task</Button>
        </section>
      )}

      {state !== "failed" && tasks.length > 0 && (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5">
            <div role="group" aria-label="Status" className="flex flex-wrap gap-1 rounded-xl bg-card p-1">
              {tabs.map((tab) => {
                const active = filters.status === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilters({ status: tab.value })}
                    className={`min-h-11 rounded-[9px] px-3 font-semibold sm:px-4 ${active ? "bg-soft text-soft-ink" : "text-muted hover:bg-page"}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <select
              aria-label="Priority"
              value={filters.priority}
              onChange={(e) => setFilters({ priority: e.target.value as Filters["priority"] })}
              className="min-h-11 rounded-[10px] border border-control bg-card px-3 font-medium"
            >
              <option value="all">Any priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {visible.length > 0 ? (
            <ul className="mt-4 divide-y divide-line rounded-[14px] bg-card px-4 py-1 sm:px-5">
              {visible.map((task) => (
                <TaskCard key={task._id} task={task} />
              ))}
            </ul>
          ) : (
            <section className="mt-4 rounded-[14px] bg-card px-5 py-12 text-center">
              <h2 className="text-lg font-semibold">No tasks match these filters</h2>
              <Button variant="secondary" className="mt-5" onClick={() => setFilters({ status: "all", priority: "all" })}>
                Clear filters
              </Button>
            </section>
          )}
        </>
      )}

      {creating && <TaskForm onClose={() => setCreating(false)} />}
    </>
  );
}
