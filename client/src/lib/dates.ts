// A "day" is text such as "2027-01-14", always in the user's own time zone.

const pad = (n: number) => String(n).padStart(2, "0");

export const toDay = (date: Date | number) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const fromDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (day: string, count: number) => {
  const d = fromDay(day);
  d.setDate(d.getDate() + count);
  return toDay(d);
};

export const addMonths = (day: string, count: number) => {
  const d = fromDay(day);
  return toDay(new Date(d.getFullYear(), d.getMonth() + count, 1));
};

/** Weeks start on Monday. */
export const startOfWeek = (day: string) => addDays(day, -((fromDay(day).getDay() + 6) % 7));
export const weekOf = (day: string) => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(day), i));

/** Every day shown on a month page, in whole weeks. */
export const monthGrid = (day: string) => {
  const first = `${day.slice(0, 7)}-01`;
  const last = addDays(addMonths(first, 1), -1);
  const days: string[] = [];
  for (let d = startOfWeek(first); d <= last || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  return days;
};

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", options);
  return (day: string) => formatter.format(fromDay(day)).replace(",", "");
};

export const longDate = format({ weekday: "long", day: "numeric", month: "long" });
export const shortDate = format({ weekday: "short", day: "numeric", month: "short" });
export const dayMonth = format({ day: "numeric", month: "short" });
export const fullDayMonth = format({ day: "numeric", month: "long" });
export const monthYear = format({ month: "long", year: "numeric" });
export const weekday = format({ weekday: "short" });

export const relativeDay = (day: string, today: string) => {
  if (day === today) return "Today";
  if (day === addDays(today, 1)) return "Tomorrow";
  if (day === addDays(today, -1)) return "Yesterday";
  return shortDate(day);
};

/** 570 becomes "9:30". */
export const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${pad(minutes % 60)}`;
/** 570 becomes "09:30", the form a time input needs. */
export const timeValue = (minutes: number) => clock(minutes).padStart(5, "0");
export const fromTimeValue = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};

/** 150 becomes "2.5". */
export const hours = (minutes: number) => String(Math.round(minutes / 6) / 10);

export const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
};
