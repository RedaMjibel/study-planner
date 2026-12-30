/** The height of an hour in the calendar, in pixels. */
export const HOUR = 58;

type Timed = { start: number; minutes: number };
export type Placed<T> = { entry: T; lane: number; lanes: number };

/** Puts entries that overlap side by side. */
export const placeEntries = <T extends Timed>(entries: T[]): Placed<T>[] => {
  const sorted = [...entries].sort((a, b) => a.start - b.start || b.minutes - a.minutes);
  const placed: Placed<T>[] = [];
  let group: Placed<T>[] = [];
  let ends: number[] = [];

  const closeGroup = () => {
    group.forEach((p) => (p.lanes = ends.length));
    placed.push(...group);
    group = [];
    ends = [];
  };

  for (const entry of sorted) {
    if (group.length > 0 && entry.start >= Math.max(...ends)) closeGroup();
    const free = ends.findIndex((end) => end <= entry.start);
    const lane = free === -1 ? ends.length : free;
    ends[lane] = entry.start + entry.minutes;
    group.push({ entry, lane, lanes: 1 });
  }
  closeGroup();
  return placed;
};

/** The hours to draw: 8:00 to 20:00, or longer when something falls outside. */
export const hourRange = (entries: Timed[]) => ({
  first: Math.min(8, ...entries.map((b) => Math.floor(b.start / 60))),
  last: Math.max(20, ...entries.map((b) => Math.ceil((b.start + b.minutes) / 60))),
});

/** The minute of the day at a height on the screen, in a day column of the calendar. */
export const minuteAt = (column: HTMLElement, y: number) =>
  Number(column.dataset.firstHour) * 60 + ((y - column.getBoundingClientRect().top) / HOUR) * 60;
