import type { Block } from "../types/planner";

/** The height of an hour in the calendar, in pixels. */
export const HOUR = 58;

export type Placed = { block: Block; lane: number; lanes: number };

/** Puts entries that overlap side by side. */
export const placeBlocks = (blocks: Block[]): Placed[] => {
  const sorted = [...blocks].sort((a, b) => a.start - b.start || b.minutes - a.minutes);
  const placed: Placed[] = [];
  let group: Placed[] = [];
  let ends: number[] = [];

  const closeGroup = () => {
    group.forEach((p) => (p.lanes = ends.length));
    placed.push(...group);
    group = [];
    ends = [];
  };

  for (const block of sorted) {
    if (group.length > 0 && block.start >= Math.max(...ends)) closeGroup();
    const free = ends.findIndex((end) => end <= block.start);
    const lane = free === -1 ? ends.length : free;
    ends[lane] = block.start + block.minutes;
    group.push({ block, lane, lanes: 1 });
  }
  closeGroup();
  return placed;
};

/** The hours to draw: 8:00 to 20:00, or longer when something falls outside. */
export const hourRange = (blocks: Block[]) => ({
  first: Math.min(8, ...blocks.map((b) => Math.floor(b.start / 60))),
  last: Math.max(20, ...blocks.map((b) => Math.ceil((b.start + b.minutes) / 60))),
});

/** The minute of the day at a height on the screen, in a day column of the calendar. */
export const minuteAt = (column: HTMLElement, y: number) =>
  Number(column.dataset.firstHour) * 60 + ((y - column.getBoundingClientRect().top) / HOUR) * 60;
