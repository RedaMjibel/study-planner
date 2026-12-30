import { expect, test } from "@playwright/test";
import { add, card, column, day, finger, signUp, titles } from "./helpers";

test("no page is wider than the screen", async ({ page }) => {
  await signUp(page);
  await add(page, "tasks", { title: "A task with quite a long title that has to wrap on a phone", dueDate: day() });
  await add(page, "exams", { title: "Introduction to quantum mechanics final", day: day(3), place: "Main building, hall B", topics: [{ title: "Wave functions and the Schrödinger equation" }] });
  await add(page, "classes", { title: "Maths lecture", weekdays: [1, 2, 3, 4, 5, 6, 7], start: 540, minutes: 60, from: day(-7), place: "Room 12" });
  for (const path of ["/", "/tasks", "/board", "/calendar", "/exams", "/focus", "/notes", "/statistics", "/settings"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
});

test("hold and drag a card with a finger, while a swipe still scrolls", async ({ page }) => {
  await signUp(page);
  for (const [i, title] of ["First", "Second", "Third", "Fourth"].entries()) await add(page, "tasks", { title, order: i });
  await add(page, "tasks", { title: "Started", status: "in-progress" });
  await page.goto("/board");
  const touch = await finger(page);

  // A quick swipe over a card scrolls and moves nothing.
  const start = await touch.middle(card(page, "Third"), 12);
  await touch.down(start);
  await touch.move(start, { x: start.x, y: start.y - 250 });
  await touch.up();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  await expect(titles(column(page, "To do"))).toHaveText(["First", "Second", "Third", "Fourth"]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  // Holding first picks it up. Near the bottom, the page scrolls along.
  const from = await touch.middle(card(page, "First"), 12);
  const size = page.viewportSize()!;
  const low = { x: from.x, y: size.height - 110 };
  await touch.down(from);
  await page.waitForTimeout(500);
  await touch.move(from, low);
  await expect.poll(async () => (await card(page, "Started").first().boundingBox())!.y, { timeout: 15_000 }).toBeLessThan(size.height - 220);
  const to = await touch.middle(card(page, "Started").first(), 8);
  await touch.move(low, to);
  const settled = await touch.middle(card(page, "Started").first(), 8);
  await touch.move(to, settled, 3);
  await touch.up();
  await expect(titles(column(page, "In progress"))).toHaveText(["First", "Started"]);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // A tap still opens the task.
  await page.getByRole("button", { name: "Edit First" }).tap();
  await expect(page.getByRole("dialog").getByLabel("Title")).toHaveValue("First");
});

test("move a calendar entry with a finger", async ({ page }) => {
  await signUp(page);
  await add(page, "blocks", { title: "Maths lecture", day: day(), start: 9 * 60, minutes: 60 });
  await page.goto("/calendar");
  const entry = page.getByRole("button", { name: /^Maths lecture/ });
  const touch = await finger(page);
  const from = await touch.middle(entry, 10);
  await touch.down(from);
  await page.waitForTimeout(500);
  await touch.move(from, { x: from.x, y: from.y + 58 * 2 });
  await touch.up();
  await expect(page.getByRole("button", { name: /^Maths lecture, .*11:00 to 12:00/ })).toBeVisible();
});
