import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toApiError } from "../api/client";
import SubjectChip from "../components/SubjectChip";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Empty from "../components/ui/Empty";
import Field from "../components/ui/Field";
import Icon from "../components/ui/Icon";
import { relativeDay, toDay } from "../lib/dates";
import { useToday } from "../store/clockStore";
import { usePlannerStore } from "../store/plannerStore";
import type { Note, Resource } from "../types/planner";

const edited = (note: Note, today: string) => {
  const label = relativeDay(toDay(new Date(note.updatedAt)), today);
  return `Edited ${label === "Today" || label === "Yesterday" ? label.toLowerCase() : label}`;
};

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

function NoteEditor({ note, onDone }: { note?: Note; onDone: (id?: string) => void }) {
  const { subjects, addNote, updateNote } = usePlannerStore();
  const [title, setTitle] = useState(note?.title ?? "");
  const [subject, setSubject] = useState(note?.subject ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [resources, setResources] = useState<Resource[]>(note?.resources ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  const setResource = (index: number, change: Partial<Resource>) => setResources(resources.map((r, i) => (i === index ? { ...r, ...change } : r)));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFailure("");
    const kept = resources
      .filter((r) => r.title.trim() || r.url.trim())
      .map((r) => {
        const url = r.url.trim();
        // "example.com" is what people type, so complete it.
        const full = url && !/^[a-z][a-z\d+.-]*:/i.test(url) ? `https://${url}` : url;
        return { title: r.title.trim() || url, url: full };
      });
    setResources(kept);
    try {
      const data = { title, body, subject: subject || null, resources: kept };
      if (note) {
        await updateNote(note._id, data);
        onDone(note._id);
      } else onDone((await addNote(data))._id);
    } catch (error) {
      const { message, fields } = toApiError(error);
      setErrors(fields);
      setFailure(message);
      setBusy(false);
    }
  };

  const input = "min-h-11 w-full min-w-0 rounded-[10px] border border-control bg-card px-3";

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-[14px] bg-card p-5 sm:p-7">
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Title" error={errors.title}>
          {(control) => <input {...control} autoFocus maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />}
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
      <Field label="Note" error={errors.body}>
        {(control) => <textarea {...control} rows={12} maxLength={50000} value={body} onChange={(e) => setBody(e.target.value)} />}
      </Field>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 font-semibold">Learning resources</legend>
        {resources.map((r, i) => {
          const error = errors[`resources.${i}.url`] ?? errors[`resources.${i}.title`];
          return (
            <div key={i}>
              <div className="flex gap-2">
                <input aria-label={`Name of resource ${i + 1}`} placeholder="Name" maxLength={200} value={r.title} onChange={(e) => setResource(i, { title: e.target.value })} className={input} />
                <input aria-label={`Link to resource ${i + 1}`} aria-invalid={Boolean(error)} placeholder="https://" type="url" value={r.url} onChange={(e) => setResource(i, { url: e.target.value })} className={`${input} ${error ? "!border-danger-ink" : ""}`} />
                <button type="button" aria-label={`Remove resource ${i + 1}`} onClick={() => setResources(resources.filter((_, j) => j !== i))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-page">
                  <Icon name="close" size={18} />
                </button>
              </div>
              {error && <p className="mt-1 text-sm text-danger-ink">{error}</p>}
            </div>
          );
        })}
        <Button variant="secondary" className="self-start" onClick={() => setResources([...resources, { title: "", url: "" }])}>
          Add a link
        </Button>
      </fieldset>
      {failure && (
        <p role="alert" className="text-danger-ink">
          {failure}
        </p>
      )}
      <div className="flex justify-end gap-2.5">
        <Button variant="secondary" onClick={() => onDone(note?._id)}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save note"}
        </Button>
      </div>
    </form>
  );
}

export default function Notes() {
  const { notes, subjects, deleteNote } = usePlannerStore();
  const { id } = useParams();
  const navigate = useNavigate();
  const today = useToday();
  const [editing, setEditing] = useState<"new" | "open" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("all");

  const visible = notes.filter(
    (n) => (subject === "all" || (n.subject ?? "none") === subject) && `${n.title} ${n.body}`.toLowerCase().includes(text.trim().toLowerCase())
  );
  const open = notes.find((n) => n._id === id) ?? visible[0];

  const finish = (noteId?: string) => {
    setEditing(null);
    if (noteId) navigate(`/notes/${noteId}`);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold leading-tight">Notes and resources</h1>
        {!editing && notes.length > 0 && (
          <Button variant="secondary" onClick={() => setEditing("new")}>
            New note
          </Button>
        )}
      </div>

      <div className="mt-5">
        {editing ? (
          <NoteEditor key={editing} note={editing === "open" ? open : undefined} onDone={finish} />
        ) : notes.length === 0 ? (
          <Empty title="No notes yet" action={<Button onClick={() => setEditing("new")}>Write a note</Button>}>
            Keep formulas, summaries and useful links next to your tasks.
          </Empty>
        ) : (
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <section aria-label="All notes" className="flex min-w-0 flex-col gap-2.5">
              <div className="flex gap-2">
                <input type="search" aria-label="Find in notes" placeholder="Find in notes" value={text} onChange={(e) => setText(e.target.value)} className="min-h-11 w-full min-w-0 rounded-[10px] border border-control bg-card px-3" />
                {subjects.length > 0 && (
                  <select aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="min-h-11 w-28 shrink-0 rounded-[10px] border border-control bg-card px-2">
                    <option value="all">All</option>
                    {subjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                    <option value="none">None</option>
                  </select>
                )}
              </div>
              {visible.length === 0 && <p className="p-3 text-muted">No notes match.</p>}
              <ul className="flex flex-col gap-2.5 max-md:max-h-72 max-md:overflow-y-auto max-md:p-1">
                {visible.map((n) => (
                  <li key={n._id}>
                    <button
                      type="button"
                      aria-current={n._id === open?._id}
                      onClick={() => navigate(`/notes/${n._id}`)}
                      className={`flex w-full flex-col items-start gap-1.5 rounded-xl border-2 bg-card p-4 text-left ${n._id === open?._id ? "border-accent" : "border-transparent hover:border-line"}`}
                    >
                      <SubjectChip id={n.subject} />
                      <span className="w-full truncate text-base font-semibold">{n.title}</span>
                      <span className="text-sm text-muted">{edited(n, today)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {open && (
              <article className="min-w-0 rounded-[14px] bg-card p-5 sm:px-9 sm:py-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <h2 className="break-words text-2xl font-bold leading-tight">{open.title}</h2>
                    <p className="mt-1 text-sm text-muted">{edited(open, today)}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="quiet" className="!px-3" onClick={() => setEditing("open")}>
                      Edit
                    </Button>
                    <Button variant="quiet" className="!px-3" onClick={() => setDeleting(true)}>
                      Delete
                    </Button>
                  </div>
                </div>
                {open.body && <p className="mt-4 max-w-[68ch] whitespace-pre-wrap break-words text-base leading-relaxed">{open.body}</p>}
                {open.resources.length > 0 && (
                  <>
                    <h3 className="mt-6 font-semibold">Resources</h3>
                    <ul className="mt-2">
                      {open.resources.map((r, i) => (
                        <li key={r._id ?? i} className="border-t border-line">
                          <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-between gap-3">
                            <span className="min-w-0 break-words font-semibold text-soft-ink underline">{r.title}</span>
                            <span className="shrink-0 text-sm text-muted">{host(r.url)}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </article>
            )}
          </div>
        )}
      </div>

      {deleting && open && (
        <ConfirmDialog
          title="Delete this note?"
          action="Delete note"
          cancel="Keep note"
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteNote(open._id);
            navigate("/notes");
          }}
        >
          “{open.title}” and its links will be deleted.
        </ConfirmDialog>
      )}
    </>
  );
}
