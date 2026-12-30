import type { Lesson } from "../types/planner";
import { clock, fromDay, startOfWeek } from "./dates";

export const weekdayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** 1 is Monday and 7 is Sunday. */
export const weekdayNumber = (day: string) => fromDay(day).getDay() || 7;

const weeksBetween = (a: string, b: string) => Math.round((fromDay(startOfWeek(b)).getTime() - fromDay(startOfWeek(a)).getTime()) / (7 * 24 * 60 * 60 * 1000));

export const happensOn = (lesson: Lesson, day: string) =>
  day >= lesson.from &&
  (!lesson.until || day <= lesson.until) &&
  lesson.weekdays.includes(weekdayNumber(day)) &&
  !lesson.skipped.includes(day) &&
  weeksBetween(lesson.from, day) % lesson.everyWeeks === 0;

/** "Mon and Wed, 9:00 to 10:30, every 2 weeks" */
export const lessonTimes = (lesson: Lesson) => {
  const names = lesson.weekdays.map((n) => weekdayNames[n - 1].slice(0, 3));
  const days = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  return `${days}, ${clock(lesson.start)} to ${clock(lesson.start + lesson.minutes)}${lesson.everyWeeks === 2 ? ", every 2 weeks" : ""}`;
};
