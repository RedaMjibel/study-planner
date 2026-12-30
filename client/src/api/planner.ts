import type {
  Block,
  BlockInput,
  DayTotal,
  Exam,
  ExamInput,
  Lesson,
  LessonInput,
  Note,
  NoteInput,
  Project,
  ProjectInput,
  Session,
  SessionInput,
  Subject,
  SubjectInput,
} from "../types/planner";
import { http, remove } from "./client";

const collection = <Item, Input>(path: string) => ({
  list: async () => (await http.get<Item[]>(path)).data,
  create: async (data: Input) => (await http.post<Item>(path, data)).data,
  update: async (id: string, data: Input) => (await http.put<Item>(`${path}/${id}`, data)).data,
  remove: (id: string) => remove(`${path}/${id}`),
});

export const subjectsApi = collection<Subject, SubjectInput>("/subjects");
export const projectsApi = collection<Project, ProjectInput>("/projects");
export const notesApi = collection<Note, NoteInput>("/notes");
export const lessonsApi = collection<Lesson, LessonInput>("/classes");
export const examsApi = collection<Exam, ExamInput>("/exams");
export const blocksApi = {
  ...collection<Block, BlockInput>("/blocks"),
  between: async (from: string, to: string) => (await http.get<Block[]>("/blocks", { params: { from, to } })).data,
};
export const sessionsApi = {
  between: async (from: string, to: string) => (await http.get<Session[]>("/sessions", { params: { from, to } })).data,
  summary: async () => (await http.get<DayTotal[]>("/sessions/summary")).data,
  create: async (data: SessionInput) => (await http.post<Session>("/sessions", data)).data,
  remove: (id: string) => remove(`/sessions/${id}`),
};

export const undoDelete = async (id: string) => {
  await http.post(`/trash/${id}/restore`);
};
