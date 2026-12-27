export type Repeat = "none" | "daily" | "weekly" | "monthly";

const toDay = (date: Date) => date.toISOString().slice(0, 10);
const fromDay = (day: string) => new Date(`${day}T00:00:00Z`);

const step = (day: string, repeat: Repeat, repeatDay: number) => {
  const date = fromDay(day);
  if (repeat === "daily") date.setUTCDate(date.getUTCDate() + 1);
  if (repeat === "weekly") date.setUTCDate(date.getUTCDate() + 7);
  if (repeat === "monthly") {
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 2, 0)).getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + 1);
    date.setUTCDate(Math.min(repeatDay, lastDay));
  }
  return toDay(date);
};

/** The next due day after a task is finished. Days that were missed are skipped. */
export const nextDueDay = (due: string, repeat: Repeat, today: string, repeatDay = fromDay(due).getUTCDate()) => {
  let next = step(due, repeat, repeatDay);
  while (next <= today) next = step(next, repeat, repeatDay);
  return next;
};
