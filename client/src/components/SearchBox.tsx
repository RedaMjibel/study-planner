import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { noFilters, useFilterStore } from "../store/filterStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import Icon from "./ui/Icon";
import Popover from "./ui/Popover";

type Result = { id: string; title: string; kind: string; open: () => void };

export default function SearchBox() {
  const { tasks, notes, projects, exams } = usePlannerStore();
  const openTask = useUiStore((s) => s.openTask);
  const setFilters = useFilterStore((s) => s.setFilters);
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (...parts: (string | undefined)[]) => {
    const all = parts.join(" ").toLowerCase();
    return words.every((w) => all.includes(w));
  };

  const results: Result[] = words.length
    ? [
        ...tasks
          .filter((t) => matches(t.title, t.description, ...t.tags, ...t.subtasks.map((s) => s.title)))
          .sort((a, b) => Number(a.status === "done") - Number(b.status === "done"))
          .slice(0, 6)
          .map((t) => ({ id: t._id, title: t.title, kind: t.status === "done" ? "Task, done" : "Task", open: () => openTask({ task: t }) })),
        ...notes
          .filter((n) => matches(n.title, n.body, ...n.resources.map((r) => r.title)))
          .slice(0, 4)
          .map((n) => ({ id: n._id, title: n.title, kind: "Note", open: () => navigate(`/notes/${n._id}`) })),
        ...exams
          .filter((e) => matches(e.title, ...e.topics.map((t) => t.title)))
          .slice(0, 3)
          .map((e) => ({ id: e._id, title: e.title, kind: "Exam", open: () => navigate("/exams") })),
        ...projects
          .filter((p) => matches(p.name, p.category))
          .slice(0, 3)
          .map((p) => ({
            id: p._id,
            title: p.name,
            kind: "Project",
            open: () => {
              setFilters({ ...noFilters, project: p._id });
              navigate("/tasks");
            },
          })),
      ]
    : [];

  const choose = (result: Result) => {
    setOpen(false);
    setText("");
    result.open();
  };

  return (
    <div className="relative min-w-0 flex-1 basis-40 md:max-w-[420px]">
      <div ref={box} className="flex h-11 items-center gap-2.5 rounded-[10px] border border-line bg-card px-3.5 text-muted">
        <Icon name="search" size={18} />
        <input
          id="search"
          type="search"
          aria-label="Search tasks, notes, exams and projects"
          placeholder="Search your planner"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) choose(results[0]);
          }}
          className="h-full w-full min-w-0 bg-transparent text-ink"
        />
      </div>
      {open && words.length > 0 && (
        <Popover anchor={box} onClose={() => setOpen(false)} className="inset-x-0">
          {results.length === 0 ? (
            <p className="p-3 text-muted">Nothing found for “{text.trim()}”</p>
          ) : (
            <ul aria-label="Search results">
              {results.map((result) => (
                <li key={result.id}>
                  <button type="button" onClick={() => choose(result)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-page">
                    <span className="min-w-0 truncate font-semibold">{result.title}</span>
                    <span className="shrink-0 text-sm text-muted">{result.kind}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Popover>
      )}
    </div>
  );
}
