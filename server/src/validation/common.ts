import { z } from "zod";

export const id = z.string().regex(/^[0-9a-f]{24}$/i, "Choose one from the list");
/** A calendar day in the user's own time zone, such as 2027-01-14. */
export const day = z.iso.date("Use a valid date");
export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time");
export const title = z.string("Add a title").trim().min(1, "Add a title").max(200, "Use 200 characters or fewer");
export const rangeQuery = z.object({ from: day, to: day });
