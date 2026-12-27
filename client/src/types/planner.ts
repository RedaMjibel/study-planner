export const subjectColors = ["blue", "orange", "green", "pink", "violet", "teal", "yellow", "gray"] as const;
export type SubjectColor = (typeof subjectColors)[number];

export type Subject = { _id: string; name: string; color: SubjectColor; weeklyGoalMinutes: number };
export type SubjectInput = Partial<Omit<Subject, "_id">>;

export type Project = { _id: string; name: string; category: string };
export type ProjectInput = Partial<Omit<Project, "_id">>;

/** Time set aside in the calendar. `start` is in minutes after midnight. */
export type Block = {
  _id: string;
  title: string;
  day: string;
  start: number;
  minutes: number;
  task: string | null;
  subject: string | null;
};
export type BlockInput = Omit<Block, "_id">;

/** Study time that happened. */
export type Session = {
  _id: string;
  key: string;
  title: string;
  day: string;
  startedAt: string;
  minutes: number;
  task: string | null;
  subject: string | null;
};
export type SessionInput = Omit<Session, "_id">;
export type DayTotal = { day: string; subject: string | null; minutes: number };

export type Resource = { _id?: string; title: string; url: string };
export type Note = {
  _id: string;
  title: string;
  body: string;
  subject: string | null;
  resources: Resource[];
  updatedAt: string;
};
export type NoteInput = Partial<Omit<Note, "_id" | "updatedAt">>;
