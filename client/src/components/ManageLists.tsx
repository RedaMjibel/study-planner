import { useState, type FormEvent } from "react";
import { colorStyle, nextColor } from "../lib/colors";
import { hours } from "../lib/dates";
import { lessonTimes } from "../lib/lessons";
import { useSave } from "../lib/useSave";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import { subjectColors, type Lesson, type Project, type Subject, type SubjectColor } from "../types/planner";
import Button from "./ui/Button";
import ConfirmDialog from "./ui/ConfirmDialog";
import Dialog from "./ui/Dialog";
import Field from "./ui/Field";

const colorNames: Record<SubjectColor, string> = { blue: "Blue", orange: "Orange", green: "Green", pink: "Pink", violet: "Violet", teal: "Teal", yellow: "Yellow", gray: "Gray" };
const section = "scroll-mt-4 rounded-[14px] bg-card p-5 sm:p-6";

function SubjectForm({ subject, onClose }: { subject?: Subject; onClose: () => void }) {
  const { subjects, addSubject, updateSubject } = usePlannerStore();
  const [name, setName] = useState(subject?.name ?? "");
  const [color, setColor] = useState<SubjectColor>(subject?.color ?? nextColor(subjects));
  const [goal, setGoal] = useState(subject ? hours(subject.weeklyGoalMinutes) : "0");
  const { errors, save, footer } = useSave(onClose);

  const handleSubmit = (e: FormEvent) =>
    save(e, () => {
      const data = { name, color, weeklyGoalMinutes: Math.round(Number(goal) * 60) };
      return subject ? updateSubject(subject._id, data) : addSubject(data);
    });

  return (
    <Dialog title={subject ? "Edit subject" : "New subject"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Field label="Name" error={errors.name}>
            {(control) => <input {...control} autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <Field label="Hours a week" error={errors.weeklyGoalMinutes} hint="0 for no goal">
            {(control) => <input {...control} type="number" inputMode="decimal" min={0} step={0.5} value={goal} onChange={(e) => setGoal(e.target.value)} />}
          </Field>
        </div>
        <fieldset>
          <legend className="mb-1.5 font-semibold">Color</legend>
          <div className="grid grid-cols-4 gap-2">
            {subjectColors.map((c) => (
              <label key={c} className="cursor-pointer">
                <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} className="peer sr-only" />
                <span
                  className="flex min-h-11 items-center justify-center rounded-[10px] border-2 border-transparent text-sm font-semibold peer-checked:border-current peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
                  style={{ background: `var(--${c})`, color: `var(--${c}-ink)` }}
                >
                  {colorNames[c]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {footer}
      </form>
    </Dialog>
  );
}

function ProjectForm({ project, onClose }: { project?: Project; onClose: () => void }) {
  const { projects, addProject, updateProject } = usePlannerStore();
  const [name, setName] = useState(project?.name ?? "");
  const [category, setCategory] = useState(project?.category ?? "");
  const { errors, save, footer } = useSave(onClose);
  const categories = [...new Set(projects.map((p) => p.category).filter(Boolean))];

  return (
    <Dialog title={project ? "Edit project" : "New project"} onClose={onClose}>
      <form onSubmit={(e) => save(e, () => (project ? updateProject(project._id, { name, category }) : addProject({ name, category })))} noValidate className="flex flex-col gap-4">
        <Field label="Name" error={errors.name}>
          {(control) => <input {...control} autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Category" error={errors.category} hint="Optional. Projects in the same category are listed together.">
          {(control) => <input {...control} list="project-categories" maxLength={60} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Exams" />}
        </Field>
        <datalist id="project-categories">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        {footer}
      </form>
    </Dialog>
  );
}

type Open<T> = { form: "edit" | "delete"; item?: T } | null;

function RowButtons({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex shrink-0">
      <Button variant="quiet" className="!px-3" aria-label={`Edit ${name}`} onClick={onEdit}>
        Edit
      </Button>
      <Button variant="quiet" className="!px-3" aria-label={`Delete ${name}`} onClick={onDelete}>
        Delete
      </Button>
    </div>
  );
}

export function SubjectsSection() {
  const { subjects, deleteSubject } = usePlannerStore();
  const [open, setOpen] = useState<Open<Subject>>(null);
  const close = () => setOpen(null);

  return (
    <section id="subjects" className={section}>
      <h2 className="text-lg font-semibold">Subjects and weekly goals</h2>
      {subjects.length === 0 && <p className="mt-1 text-muted">Add the subjects you study to color your tasks and set goals.</p>}
      <ul className="my-2 divide-y divide-line">
        {subjects.map((s) => (
          <li key={s._id} className="flex items-center justify-between gap-3 py-1.5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="max-w-full truncate rounded-md px-2.5 py-0.5 text-sm font-semibold" style={colorStyle(s)}>
                {s.name}
              </span>
              <span className="text-sm text-muted">{s.weeklyGoalMinutes > 0 ? `${hours(s.weeklyGoalMinutes)} h a week` : "No goal"}</span>
            </div>
            <RowButtons name={s.name} onEdit={() => setOpen({ form: "edit", item: s })} onDelete={() => setOpen({ form: "delete", item: s })} />
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={() => setOpen({ form: "edit" })}>
        Add a subject
      </Button>
      {open?.form === "edit" && <SubjectForm subject={open.item} onClose={close} />}
      {open?.form === "delete" && open.item && (
        <ConfirmDialog title="Delete this subject?" action="Delete subject" cancel="Keep subject" onClose={close} onConfirm={() => deleteSubject((open.item as Subject)._id)}>
          Your tasks, notes, classes, exams and study time in “{open.item.name}” stay, but without a subject.
        </ConfirmDialog>
      )}
    </section>
  );
}

export function ProjectsSection() {
  const { projects, deleteProject } = usePlannerStore();
  const [open, setOpen] = useState<Open<Project>>(null);
  const close = () => setOpen(null);
  const sorted = [...projects].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  return (
    <section id="projects" className={section}>
      <h2 className="text-lg font-semibold">Projects</h2>
      {projects.length === 0 && <p className="mt-1 text-muted">Group tasks that belong together, such as coursework or an exam.</p>}
      <ul className="my-2 divide-y divide-line">
        {sorted.map((p) => (
          <li key={p._id} className="flex items-center justify-between gap-3 py-1.5">
            <div className="min-w-0">
              <p className="break-words font-semibold">{p.name}</p>
              {p.category && <p className="text-sm text-muted">{p.category}</p>}
            </div>
            <RowButtons name={p.name} onEdit={() => setOpen({ form: "edit", item: p })} onDelete={() => setOpen({ form: "delete", item: p })} />
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={() => setOpen({ form: "edit" })}>
        Add a project
      </Button>
      {open?.form === "edit" && <ProjectForm project={open.item} onClose={close} />}
      {open?.form === "delete" && open.item && (
        <ConfirmDialog title="Delete this project?" action="Delete project" cancel="Keep project" onClose={close} onConfirm={() => deleteProject((open.item as Project)._id)}>
          The tasks in “{open.item.name}” stay, but without a project.
        </ConfirmDialog>
      )}
    </section>
  );
}

export function ClassesSection() {
  const { lessons, deleteLesson } = usePlannerStore();
  const openLesson = useUiStore((s) => s.openLesson);
  const [deleting, setDeleting] = useState<Lesson | null>(null);
  const sorted = [...lessons].sort((a, b) => a.weekdays[0] - b.weekdays[0] || a.start - b.start);

  return (
    <section id="classes" className={section}>
      <h2 className="text-lg font-semibold">Classes</h2>
      {lessons.length === 0 && <p className="mt-1 text-muted">Add your weekly classes once and they show up in every week of the calendar.</p>}
      <ul className="my-2 divide-y divide-line">
        {sorted.map((lesson) => (
          <li key={lesson._id} className="flex items-center justify-between gap-3 py-1.5">
            <div className="min-w-0">
              <p className="break-words font-semibold">{lesson.title}</p>
              <p className="text-sm text-muted">{[lessonTimes(lesson), lesson.place].filter(Boolean).join(", ")}</p>
            </div>
            <RowButtons name={lesson.title} onEdit={() => openLesson({ lesson })} onDelete={() => setDeleting(lesson)} />
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={() => openLesson()}>
        Add a class
      </Button>
      {deleting && (
        <ConfirmDialog title="Delete this class?" action="Delete class" cancel="Keep class" onClose={() => setDeleting(null)} onConfirm={() => deleteLesson(deleting._id)}>
          “{deleting.title}” will disappear from every week of the calendar.
        </ConfirmDialog>
      )}
    </section>
  );
}
