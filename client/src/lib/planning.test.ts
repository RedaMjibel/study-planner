import { describe, expect, it } from "vitest";
import type { Exam, Lesson } from "../types/planner";
import type { Task } from "../types/task";
import { countdown, daysUntil, nextTopic, readiness } from "./exams";
import { happensOn, lessonTimes } from "./lessons";
import { currentReminders } from "./reminders";
import { hourRange, placeEntries } from "./schedule";
import { minutesBetween, streaks } from "./stats";
import { byDue, dueText, finishedOnTime, groupOf, isOverdue, remindAt } from "./tasks";
import { timerText } from "./timer";

const time = (text: string) => new Date(text).getTime();
const task = (change: Partial<Task> = {}): Task => ({
  _id: "t", title: "Essay", status: "todo", priority: "medium", tags: [], subject: null, project: null, subtasks: [],
  dueDate: null, dueTime: null, repeat: "none", reminder: "none", order: 0, completedAt: null, createdAt: "2027-01-01T00:00:00Z", ...change,
});
const lesson = (change: Partial<Lesson> = {}): Lesson => ({
  _id: "l", title: "Lecture", subject: null, place: "", teacher: "", weekdays: [1, 3], start: 540, minutes: 90, everyWeeks: 1, from: "2027-01-04", until: null, skipped: [], ...change,
});
const exam = (change: Partial<Exam> = {}): Exam => ({ _id: "e", title: "Final", subject: null, day: "2027-01-20", time: null, place: "", topics: [], ...change });

describe("tasks", () => {
  it("are overdue after their time, or after the day when they have none", () => {
    const timed = task({ dueDate: "2027-01-14", dueTime: "18:00" });
    expect(isOverdue(timed, time("2027-01-14T17:59"))).toBe(false);
    expect(isOverdue(timed, time("2027-01-14T18:00"))).toBe(true);
    const anyTime = task({ dueDate: "2027-01-14" });
    expect(isOverdue(anyTime, time("2027-01-14T23:59"))).toBe(false);
    expect(isOverdue(anyTime, time("2027-01-15T00:00"))).toBe(true);
    expect(isOverdue(task({ ...timed, status: "done" }), time("2027-02-01T00:00"))).toBe(false);
  });

  it("fall into the right group", () => {
    const now = time("2027-01-14T12:00");
    const group = (dueDate: string | null) => groupOf(task({ dueDate }), now);
    expect([null, "2027-01-13", "2027-01-14", "2027-01-21", "2027-01-22"].map(group)).toEqual(["No due date", "Overdue", "Today", "Next 7 days", "Later"]);
    expect(groupOf(task({ status: "done", completedAt: new Date(2027, 0, 14, 8).toISOString() }), now)).toBe("Today");
    expect(groupOf(task({ status: "done", completedAt: new Date(2027, 0, 13, 8).toISOString() }), now)).toBe("Finished");
  });

  it("sort by due date, with undated ones last", () => {
    const sorted = [task({ title: "none" }), task({ title: "any time", dueDate: "2027-01-14" }), task({ title: "early", dueDate: "2027-01-14", dueTime: "08:00" })].sort(byDue);
    expect(sorted.map((t) => t.title)).toEqual(["early", "any time", "none"]);
  });

  it("know if they were finished on time", () => {
    const late = { dueDate: "2027-01-14", dueTime: "18:00", status: "done" as const };
    expect(finishedOnTime(task({ ...late, completedAt: new Date(2027, 0, 14, 17).toISOString() }))).toBe(true);
    expect(finishedOnTime(task({ ...late, completedAt: new Date(2027, 0, 14, 19).toISOString() }))).toBe(false);
  });

  it("remind at the chosen moment", () => {
    const at = (reminder: Task["reminder"], dueTime: string | null) => remindAt(task({ dueDate: "2027-01-14", dueTime, reminder }));
    expect(at("none", "18:00")).toBeNull();
    expect(at("on-day", "18:00")).toBe(time("2027-01-14T09:00"));
    expect(at("hour-before", "18:00")).toBe(time("2027-01-14T17:00"));
    expect(at("day-before", null)).toBe(time("2027-01-13T09:00"));
    expect(dueText(task({ dueDate: "2027-01-15", dueTime: "18:00" }), "2027-01-14")).toBe("Due tomorrow, 18:00");
  });
});

describe("the bell", () => {
  it("shows what is late or due for a reminder, and nothing early", () => {
    const tasks = [
      task({ _id: "late", dueDate: "2027-01-13" }),
      task({ _id: "now", dueDate: "2027-01-14", dueTime: "18:00", reminder: "on-day" }),
      task({ _id: "soon", dueDate: "2027-01-15", reminder: "on-day" }),
      task({ _id: "done", dueDate: "2027-01-13", status: "done" }),
    ];
    expect(currentReminders(tasks, [], time("2027-01-14T10:00")).map((r) => r.task?._id)).toEqual(["late", "now"]);
  });

  it("warns about an exam from 9:00 the day before", () => {
    const texts = (now: string) => currentReminders([], [exam({ time: "10:00", place: "Hall B" })], time(now)).map((r) => r.text);
    expect(texts("2027-01-19T08:59")).toEqual([]);
    expect(texts("2027-01-19T09:00")).toEqual(["Exam tomorrow, 10:00, Hall B"]);
    expect(texts("2027-01-20T07:00")).toEqual(["Exam today, 10:00, Hall B"]);
    expect(texts("2027-01-21T07:00")).toEqual([]);
  });
});

describe("classes", () => {
  it("happen on their days, between the first and the last, except when skipped", () => {
    const l = lesson({ until: "2027-01-20", skipped: ["2027-01-13"] });
    const on = ["2027-01-03", "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-13", "2027-01-18", "2027-01-20", "2027-01-25"].filter((day) => happensOn(l, day));
    expect(on).toEqual(["2027-01-04", "2027-01-06", "2027-01-18", "2027-01-20"]);
  });

  it("keep to every second week for a year, also when the clocks change", () => {
    const l = lesson({ weekdays: [1], everyWeeks: 2 });
    let expected = true;
    for (let week = 0; week < 52; week++) {
      const d = new Date(2027, 0, 4 + week * 7);
      const day = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
      expect(happensOn(l, day), day).toBe(expected);
      expected = !expected;
    }
    expect(lessonTimes(lesson({ everyWeeks: 2 }))).toBe("Mon and Wed, 9:00 to 10:30, every 2 weeks");
  });
});

describe("exams", () => {
  it("count down in whole days, also when the clocks change", () => {
    expect(countdown(exam(), "2027-01-08")).toBe("In 12 days");
    expect(countdown(exam(), "2027-01-19")).toBe("Tomorrow");
    expect(countdown(exam(), "2027-01-20")).toBe("Today");
    expect(countdown(exam(), "2027-01-21")).toBe("Finished");
    expect(daysUntil("2027-06-01", "2027-01-01")).toBe(151);
  });

  it("say how ready you are and what comes next", () => {
    const e = exam({ topics: [{ title: "A", level: "known" }, { title: "B", level: "learning" }, { title: "C", level: "to-learn" }] });
    expect(readiness(e)).toBe(50);
    expect(nextTopic(e)?.title).toBe("B");
    expect(readiness(exam())).toBe(0);
  });
});

describe("the calendar", () => {
  it("puts entries that overlap side by side, and others at full width", () => {
    const entries = [{ id: "a", start: 540, minutes: 60 }, { id: "b", start: 570, minutes: 60 }, { id: "c", start: 600, minutes: 30 }, { id: "d", start: 700, minutes: 30 }];
    const placed = Object.fromEntries(placeEntries(entries).map((p) => [p.entry.id, [p.lane, p.lanes]]));
    expect(placed).toEqual({ a: [0, 2], b: [1, 2], c: [0, 2], d: [0, 1] });
  });

  it("shows 8:00 to 20:00, or more when needed", () => {
    expect(hourRange([])).toEqual({ first: 8, last: 20 });
    expect(hourRange([{ start: 390, minutes: 30 }, { start: 1290, minutes: 45 }])).toEqual({ first: 6, last: 23 });
  });
});

describe("study time", () => {
  const totals = ["2027-01-10", "2027-01-11", "2027-01-12", "2027-01-14", "2027-01-15"].map((day) => ({ day, subject: day === "2027-01-14" ? "maths" : null, minutes: 30 }));

  it("counts streaks, and keeps one alive until the day is over", () => {
    expect(streaks(totals, "2027-01-15")).toEqual({ current: 2, longest: 3 });
    expect(streaks(totals, "2027-01-16")).toEqual({ current: 2, longest: 3 });
    expect(streaks(totals, "2027-01-17")).toEqual({ current: 0, longest: 3 });
    expect(streaks([], "2027-01-17")).toEqual({ current: 0, longest: 0 });
  });

  it("adds up a week, for everything or one subject", () => {
    expect(minutesBetween(totals, "2027-01-11", "2027-01-14")).toBe(90);
    expect(minutesBetween(totals, "2027-01-11", "2027-01-14", "maths")).toBe(30);
    expect(minutesBetween(totals, "2027-01-11", "2027-01-14", null)).toBe(60);
  });
});

it("shows the time left on a timer, and the time so far on a stopwatch", () => {
  const timer = { kind: "pomodoro" as const, status: "running" as const, total: 1500_000, endsAt: 1500_000, left: 1500_000 };
  expect(timerText(timer, 0)).toBe("25:00");
  expect(timerText(timer, 500)).toBe("25:00");
  expect(timerText(timer, 1499_001)).toBe("00:01");
  expect(timerText(timer, 9999_000)).toBe("00:00");
  const stopwatch = { ...timer, kind: "stopwatch" as const, total: 7200_000, endsAt: 7200_000 };
  expect(timerText(stopwatch, -5000)).toBe("00:00");
  expect(timerText(stopwatch, 3661_000)).toBe("1:01:01");
});
