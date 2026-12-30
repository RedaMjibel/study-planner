import { z } from "zod";
import "./messages";

export const id = z.string().regex(/^[0-9a-f]{24}$/i, "Choose one from the list");
const anyDay = z.iso.date("Use a valid date");
/** A calendar day in the user's own time zone, such as 2027-01-14. Far-off years are typing mistakes. */
export const day = anyDay.refine((value) => value >= "2000-01-01" && value <= "2100-12-31", "Use a year from 2000 to 2100");
export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time");
export const title = z.string("Add a title").trim().min(1, "Add a title").max(200, "Use 200 characters or fewer");
export const rangeQuery = z.object({ from: anyDay, to: anyDay }).refine((range) => range.from <= range.to, { path: ["to"], message: "Pick a day after the first one" });

/** Items in a list may keep their id, but two can't share one. */
export const uniqueIds = (items: { _id?: string }[]) => {
  const ids = items.flatMap((item) => (item._id ? [item._id.toLowerCase()] : []));
  return new Set(ids).size === ids.length;
};
