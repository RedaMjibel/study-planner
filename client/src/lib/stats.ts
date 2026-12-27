import type { DayTotal } from "../types/planner";
import { addDays } from "./dates";

export const minutesOn = (totals: DayTotal[], day: string) => totals.reduce((sum, t) => (t.day === day ? sum + t.minutes : sum), 0);

export const minutesBetween = (totals: DayTotal[], from: string, to: string, subject?: string | null) =>
  totals.reduce((sum, t) => (t.day >= from && t.day <= to && (subject === undefined || t.subject === subject) ? sum + t.minutes : sum), 0);

/** A streak still counts today, until the day ends without any study. */
export const streaks = (totals: DayTotal[], today: string) => {
  const days = [...new Set(totals.map((t) => t.day))].sort();
  let longest = 0;
  let run = 0;
  let previous = "";
  for (const day of days) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  const studied = new Set(days);
  let current = 0;
  for (let day = studied.has(today) ? today : addDays(today, -1); studied.has(day); day = addDays(day, -1)) current += 1;
  return { current, longest };
};
