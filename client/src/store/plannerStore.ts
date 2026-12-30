import { create } from "zustand";
import { toApiError } from "../api/client";
import { blocksApi, examsApi, lessonsApi, notesApi, projectsApi, sessionsApi, subjectsApi, undoDelete } from "../api/planner";
import * as tasksApi from "../api/tasks";
import { addDays, shortDate, toDay } from "../lib/dates";
import type { Block, BlockInput, DayTotal, Exam, ExamInput, Lesson, LessonInput, Note, NoteInput, Project, ProjectInput, Session, SessionInput, Subject, SubjectInput } from "../types/planner";
import type { Task, TaskInput } from "../types/task";
import { useNoticeStore } from "./noticeStore";

type Data = {
  tasks: Task[];
  subjects: Subject[];
  projects: Project[];
  blocks: Block[];
  notes: Note[];
  lessons: Lesson[];
  exams: Exam[];
  /** Today's sessions. Older ones are only in `totals`. */
  sessions: Session[];
  totals: DayTotal[];
};

type PlannerStore = Data & {
  /** The days of the calendar that have been opened so far. */
  span: { from: string; to: string } | null;
  state: "loading" | "ready" | "failed";
  error: string;

  load: () => Promise<void>;
  reset: () => void;

  addTask: (data: TaskInput) => Promise<Task>;
  updateTask: (id: string, data: TaskInput) => Promise<void>;
  /** Shows the change at once, and puts the task back if saving fails. */
  quickUpdateTask: (id: string, data: TaskInput) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  addSubject: (data: SubjectInput) => Promise<Subject>;
  updateSubject: (id: string, data: SubjectInput) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;

  addProject: (data: ProjectInput) => Promise<Project>;
  updateProject: (id: string, data: ProjectInput) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  loadBlocks: (from: string, to: string) => Promise<void>;
  addBlock: (data: BlockInput) => Promise<void>;
  updateBlock: (id: string, data: BlockInput) => Promise<void>;
  deleteBlock: (id: string) => Promise<void>;

  addNote: (data: NoteInput) => Promise<Note>;
  updateNote: (id: string, data: NoteInput) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  addLesson: (data: LessonInput) => Promise<void>;
  updateLesson: (id: string, data: LessonInput) => Promise<void>;
  deleteLesson: (id: string) => Promise<void>;
  /** Leaves out one day, such as a holiday. */
  skipLesson: (lesson: Lesson, day: string) => Promise<void>;

  addExam: (data: ExamInput) => Promise<void>;
  updateExam: (id: string, data: ExamInput) => Promise<void>;
  /** Shows the change at once, and takes it back if saving fails. */
  quickUpdateExam: (id: string, data: ExamInput) => Promise<void>;
  deleteExam: (id: string) => Promise<void>;

  addSession: (data: SessionInput) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  /** Picks up sessions saved by another tab. */
  refreshSessions: () => Promise<void>;
};

// Everything that is deleted can be brought back for a while with Undo.

const empty: Data & Pick<PlannerStore, "state" | "error" | "span"> = {
  span: null,
  tasks: [],
  subjects: [],
  projects: [],
  blocks: [],
  notes: [],
  lessons: [],
  exams: [],
  sessions: [],
  totals: [],
  state: "loading",
  error: "",
};

const replace = <T extends { _id: string }>(items: T[], next: T) => items.map((item) => (item._id === next._id ? next : item));
const without = <T extends { _id: string }>(items: T[], id: string) => items.filter((item) => item._id !== id);
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name);
const unlink = <T extends { subject: string | null }>(items: T[], id: string) =>
  items.map((item) => (item.subject === id ? { ...item, subject: null } : item));

/** Adds minutes to a day's total, or takes them away with a negative number. */
const count = (totals: DayTotal[], { day, subject }: Pick<Session, "day" | "subject">, minutes: number) => {
  const known = totals.some((t) => t.day === day && t.subject === subject);
  const next = known
    ? totals.map((t) => (t.day === day && t.subject === subject ? { ...t, minutes: t.minutes + minutes } : t))
    : [...totals, { day, subject, minutes }];
  return next.filter((t) => t.minutes > 0);
};

export const usePlannerStore = create<PlannerStore>((rawSet, get) => {
  // Counts changes, so a load that started before one can tell its list is out of date.
  let changes = 0;
  const set = (change: Partial<PlannerStore> | ((s: PlannerStore) => Partial<PlannerStore>)) => {
    changes++;
    rawSet(change);
  };

  const saveTask = async (id: string, data: TaskInput) => {
    const { task, added, removed } = await tasksApi.updateTask(id, { ...data, today: toDay(Date.now()) });
    set((s) => {
      let tasks = replace(s.tasks, task);
      if (added) tasks = [added, ...tasks];
      if (removed) tasks = without(tasks, removed);
      return { tasks, blocks: removed ? s.blocks.filter((b) => b.task !== removed) : s.blocks };
    });
  };

  const fetchAll = async (attempt = 1): Promise<void> => {
    const today = toDay(Date.now());
    const span = get().span ?? { from: addDays(today, -14), to: addDays(today, 90) };
    const before = changes;
    const [tasks, subjects, projects, blocks, notes, lessons, exams, sessions, totals] = await Promise.all([
      tasksApi.getTasks(),
      subjectsApi.list(),
      projectsApi.list(),
      blocksApi.between(span.from, span.to),
      notesApi.list(),
      lessonsApi.list(),
      examsApi.list(),
      sessionsApi.between(today, today),
      sessionsApi.summary(),
    ]);
    // Something was saved while this loaded, such as a task added during the first load: load again so it isn't lost.
    if (changes !== before && attempt < 3) return fetchAll(attempt + 1);
    rawSet({ span, tasks, subjects: subjects.sort(byName), projects: projects.sort(byName), blocks, notes, lessons, exams, sessions, totals, state: "ready" });
  };

  const offerUndo = (message: string, id: string) => {
    const { show } = useNoticeStore.getState();
    const run = async () => {
      try {
        await undoDelete(id);
        await fetchAll();
        show("Restored");
      } catch (error) {
        show(toApiError(error).message);
      }
    };
    show(message, { action: { label: "Undo", run: () => void run() } });
  };

  return {
    ...empty,

    load: async () => {
      set({ state: "loading", error: "" });
      try {
        await fetchAll();
      } catch (error) {
        set({ state: "failed", error: toApiError(error).message });
      }
    },
    reset: () => set(empty),

    addTask: async (data) => {
      const task = await tasksApi.createTask(data);
      set((s) => ({ tasks: [task, ...s.tasks] }));
      return task;
    },
    updateTask: saveTask,
    quickUpdateTask: async (id, data) => {
      const before = get().tasks.find((t) => t._id === id);
      if (!before) return;
      const completedAt = !data.status || data.status === before.status ? before.completedAt : data.status === "done" ? new Date().toISOString() : null;
      set((s) => ({ tasks: replace(s.tasks, { ...before, ...data, completedAt }) }));
      try {
        await saveTask(id, data);
      } catch (error) {
        set((s) => ({ tasks: replace(s.tasks, before) }));
        throw error;
      }
    },
    deleteTask: async (id) => {
      const undo = await tasksApi.deleteTask(id);
      set((s) => ({ tasks: without(s.tasks, id), blocks: s.blocks.filter((b) => b.task !== id) }));
      offerUndo("Task deleted", undo);
    },

    addSubject: async (data) => {
      const subject = await subjectsApi.create(data);
      set((s) => ({ subjects: [...s.subjects, subject].sort(byName) }));
      return subject;
    },
    updateSubject: async (id, data) => {
      const subject = await subjectsApi.update(id, data);
      set((s) => ({ subjects: replace(s.subjects, subject).sort(byName) }));
    },
    deleteSubject: async (id) => {
      const undo = await subjectsApi.remove(id);
      const totals = await sessionsApi.summary().catch(() => get().totals.map((t) => (t.subject === id ? { ...t, subject: null } : t)));
      set((s) => ({
        subjects: without(s.subjects, id),
        tasks: unlink(s.tasks, id),
        blocks: unlink(s.blocks, id),
        notes: unlink(s.notes, id),
        lessons: unlink(s.lessons, id),
        exams: unlink(s.exams, id),
        sessions: unlink(s.sessions, id),
        totals,
      }));
      offerUndo("Subject deleted", undo);
    },

    addProject: async (data) => {
      const project = await projectsApi.create(data);
      set((s) => ({ projects: [...s.projects, project].sort(byName) }));
      return project;
    },
    updateProject: async (id, data) => {
      const project = await projectsApi.update(id, data);
      set((s) => ({ projects: replace(s.projects, project).sort(byName) }));
    },
    deleteProject: async (id) => {
      const undo = await projectsApi.remove(id);
      set((s) => ({
        projects: without(s.projects, id),
        tasks: s.tasks.map((t) => (t.project === id ? { ...t, project: null } : t)),
      }));
      offerUndo("Project deleted", undo);
    },

    loadBlocks: async (from, to) => {
      const found = await blocksApi.between(from, to);
      set((s) => ({
        blocks: [...s.blocks.filter((b) => b.day < from || b.day > to), ...found],
        span: s.span && { from: from < s.span.from ? from : s.span.from, to: to > s.span.to ? to : s.span.to },
      }));
    },
    addBlock: async (data) => {
      const block = await blocksApi.create(data);
      set((s) => ({ blocks: [...s.blocks, block] }));
    },
    updateBlock: async (id, data) => {
      const block = await blocksApi.update(id, data);
      set((s) => ({ blocks: replace(s.blocks, block) }));
    },
    deleteBlock: async (id) => {
      const undo = await blocksApi.remove(id);
      set((s) => ({ blocks: without(s.blocks, id) }));
      offerUndo("Removed from the calendar", undo);
    },

    addNote: async (data) => {
      const note = await notesApi.create(data);
      set((s) => ({ notes: [note, ...s.notes] }));
      return note;
    },
    updateNote: async (id, data) => {
      const note = await notesApi.update(id, data);
      set((s) => ({ notes: [note, ...without(s.notes, id)] }));
    },
    deleteNote: async (id) => {
      const undo = await notesApi.remove(id);
      set((s) => ({ notes: without(s.notes, id) }));
      offerUndo("Note deleted", undo);
    },

    addLesson: async (data) => {
      const lesson = await lessonsApi.create(data);
      set((s) => ({ lessons: [...s.lessons, lesson] }));
    },
    updateLesson: async (id, data) => {
      const lesson = await lessonsApi.update(id, data);
      set((s) => ({ lessons: replace(s.lessons, lesson) }));
    },
    deleteLesson: async (id) => {
      const undo = await lessonsApi.remove(id);
      set((s) => ({ lessons: without(s.lessons, id) }));
      offerUndo("Class deleted", undo);
    },
    skipLesson: async (lesson, day) => {
      const { updateLesson } = get();
      const { show } = useNoticeStore.getState();
      const { _id, ...data } = lesson;
      await updateLesson(_id, { ...data, skipped: [...lesson.skipped, day] });
      const putBack = () => updateLesson(_id, data).catch((error) => show(toApiError(error).message));
      show(`No ${lesson.title} on ${shortDate(day)}`, { action: { label: "Undo", run: () => void putBack() } });
    },

    addExam: async (data) => {
      const exam = await examsApi.create(data);
      set((s) => ({ exams: [...s.exams, exam] }));
    },
    updateExam: async (id, data) => {
      const exam = await examsApi.update(id, data);
      set((s) => ({ exams: replace(s.exams, exam) }));
    },
    quickUpdateExam: async (id, data) => {
      const before = get().exams.find((e) => e._id === id);
      if (!before) return;
      set((s) => ({ exams: replace(s.exams, { ...before, ...data }) }));
      try {
        await examsApi.update(id, data);
      } catch (error) {
        set((s) => ({ exams: replace(s.exams, before) }));
        throw error;
      }
    },
    deleteExam: async (id) => {
      const undo = await examsApi.remove(id);
      set((s) => ({ exams: without(s.exams, id) }));
      offerUndo("Exam deleted", undo);
    },

    addSession: async (data) => {
      const session = await sessionsApi.create(data);
      // Another tab may have saved it already.
      if (get().sessions.some((s) => s._id === session._id)) return;
      set((s) => ({ sessions: [...s.sessions, session], totals: count(s.totals, session, session.minutes) }));
    },
    refreshSessions: async () => {
      const today = toDay(Date.now());
      const [sessions, totals] = await Promise.all([sessionsApi.between(today, today), sessionsApi.summary()]);
      set({ sessions, totals });
    },
    deleteSession: async (id) => {
      const undo = await sessionsApi.remove(id);
      set((s) => {
        const session = s.sessions.find((item) => item._id === id);
        return session ? { sessions: without(s.sessions, id), totals: count(s.totals, session, -session.minutes) } : s;
      });
      offerUndo("Study time deleted", undo);
    },
  };
});
