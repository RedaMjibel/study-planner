import { expect, it } from "vitest";
import { addDays, addMonths, clock, duration, fromTimeValue, hours, monthGrid, relativeDay, startOfWeek, timeValue, toDay, weekOf } from "./dates";

it("runs in a place where the clocks change", () => {
  const offsets = [new Date(2027, 0, 1), new Date(2027, 6, 1)].map((d) => d.getTimezoneOffset());
  expect(offsets[0]).not.toBe(offsets[1]);
});

it("moves one day at a time through a whole year, also when the clocks change", () => {
  let day = "2027-12-31";
  for (let i = 0; i < 366; i++) {
    const next = addDays(day, 1);
    expect(next > day).toBe(true);
    expect(addDays(next, -1)).toBe(day);
    day = next;
  }
  // 2028 is a leap year.
  expect(day).toBe("2028-12-31");
});

it("goes to the first of another month, without skipping short ones", () => {
  expect(addMonths("2027-01-31", 1)).toBe("2027-02-01");
  expect(addMonths("2027-01-15", -1)).toBe("2026-12-01");
});

it("starts weeks on Monday", () => {
  expect(startOfWeek("2027-01-04")).toBe("2027-01-04");
  expect(startOfWeek("2027-01-10")).toBe("2027-01-04");
  expect(weekOf("2027-01-06")).toHaveLength(7);
  expect(weekOf("2027-01-06").at(-1)).toBe("2027-01-10");
});

it("shows a month in whole weeks", () => {
  for (let month = 0; month < 24; month++) {
    const first = addMonths("2027-01-01", month);
    const grid = monthGrid(first);
    expect(grid.length % 7).toBe(0);
    expect(grid).toContain(first);
    expect(grid).toContain(addDays(addMonths(first, 1), -1));
    expect(new Set(grid).size).toBe(grid.length);
  }
});

it("names days near today", () => {
  expect(relativeDay("2027-01-14", "2027-01-14")).toBe("Today");
  expect(relativeDay("2027-01-15", "2027-01-14")).toBe("Tomorrow");
  expect(relativeDay("2027-01-13", "2027-01-14")).toBe("Yesterday");
  expect(relativeDay("2027-01-20", "2027-01-14")).toBe("Wed 20 Jan");
  // Just before midnight is still the same day.
  expect(toDay(new Date(2027, 0, 14, 23, 59, 59))).toBe("2027-01-14");
});

it("writes times and lengths", () => {
  expect(clock(570)).toBe("9:30");
  expect(timeValue(570)).toBe("09:30");
  expect(fromTimeValue("09:30")).toBe(570);
  expect(hours(150)).toBe("2.5");
  expect([duration(45), duration(120), duration(135)]).toEqual(["45 min", "2 h", "2 h 15 min"]);
});
