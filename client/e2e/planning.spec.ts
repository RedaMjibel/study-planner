import { expect, test } from "@playwright/test";
import { add, card, column, day, dragWithMouse, signUp, titles } from "./helpers";

test("add, finish and delete a task, then undo", async ({ page }) => {
  await signUp(page);
  await page.goto("/tasks");
  await page.getByRole("button", { name: "New task" }).first().click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Title").fill("Chemistry quiz");
  await form.getByLabel("Due date").fill(day());
  await form.getByLabel("New subtask").fill("Read chapter 4");
  await form.getByRole("button", { name: "Create task" }).click();
  await expect(form).toHaveCount(0);

  // Wait for the save, or the reload can cut it off.
  const saved = page.waitForResponse((r) => r.request().method() === "PUT" && r.url().includes("/api/tasks/"));
  await page.getByLabel("Mark Chemistry quiz as done").check();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await page.getByRole("button", { name: "Edit Chemistry quiz" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await expect(page.getByRole("button", { name: "Edit Chemistry quiz" })).toHaveCount(0);

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Restored")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Mark Chemistry quiz as done")).toBeChecked();
});

test("undo a deleted subject and note", async ({ page }) => {
  await signUp(page);
  const subject = await add(page, "subjects", { name: "Physics", color: "orange" });
  await add(page, "notes", { title: "Formulas", subject: subject._id });
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete Physics" }).click();
  await page.getByRole("button", { name: "Delete subject" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Edit Physics" })).toBeVisible();

  await page.goto("/notes");
  await expect(page.locator("main li").getByText("Physics")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete note" }).click();
  await expect(page.getByText("No notes yet")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "Formulas" })).toBeVisible();
});

test("drag cards on the board", async ({ page }) => {
  await signUp(page);
  for (const [i, title] of ["First", "Second", "Third"].entries()) await add(page, "tasks", { title, order: i });
  await add(page, "tasks", { title: "Started", status: "in-progress" });
  await page.goto("/board");
  await expect(titles(column(page, "To do"))).toHaveText(["First", "Second", "Third"]);

  // Within a column.
  await dragWithMouse(page, card(page, "First"), card(page, "Second"), 90);
  await expect(titles(column(page, "To do"))).toHaveText(["Second", "First", "Third"]);
  // To another column, above the card that is there.
  await dragWithMouse(page, card(page, "Third"), card(page, "Started"), 8);
  await expect(titles(column(page, "In progress"))).toHaveText(["Third", "Started"]);
  // Letting go doesn't open the task.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("body > li")).toHaveCount(0);

  // Escape puts it back.
  const box = (await card(page, "Second").boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 12);
  await page.mouse.down();
  await page.mouse.move(box.x + 500, box.y + 60, { steps: 5 });
  await page.keyboard.press("Escape");
  await page.mouse.up();

  await page.reload();
  await expect(titles(column(page, "To do"))).toHaveText(["Second", "First"]);
  await expect(titles(column(page, "In progress"))).toHaveText(["Third", "Started"]);

  await card(page, "Started").getByRole("button", { name: "Finish" }).or(page.getByRole("button", { name: "Move Started to Done" })).first().click();
  await expect(titles(column(page, "Done"))).toHaveText(["Started"]);
  await page.getByRole("button", { name: "Edit Second" }).click();
  await expect(page.getByRole("dialog").getByLabel("Title")).toHaveValue("Second");
});

test("plan a task in the calendar by dragging, move it, remove it and undo", async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 1200 });
  await signUp(page);
  await add(page, "tasks", { title: "Essay draft", dueDate: day() });
  await page.goto("/calendar");
  const today = page.locator(`[data-day="${day()}"]`);
  const waiting = page.locator("main li", { has: page.getByRole("button", { name: "Plan Essay draft" }) });
  // The day starts at 8:00 and each hour is 58 pixels high.
  await dragWithMouse(page, waiting, today, 58 * 3 + 2);
  await expect(page.getByRole("button", { name: /^Essay draft, .*11:00 to 12:00/ })).toBeVisible();

  await dragWithMouse(page, page.getByRole("button", { name: /^Essay draft, .*11:00/ }), today, 58 * 6 + 12);
  const moved = page.getByRole("button", { name: /^Essay draft, .*14:00 to 15:00/ });
  await expect(moved).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await moved.click();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(moved).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(moved).toBeVisible();

  // In the month view, dragging the due date changes it.
  await page.getByRole("button", { name: "Month", exact: true }).click();
  const target = new Date().getDate() > 15 ? day(-3) : day(3);
  await dragWithMouse(page, page.getByRole("button", { name: "Essay draft, due" }), page.locator(`[data-day="${target}"]`));
  await expect(page.locator(`[data-day="${target}"]`).getByRole("button", { name: "Essay draft, due" })).toBeVisible();
});

test("the focus timer runs, saves the session and notifies", async ({ page }) => {
  // Test browsers refuse notifications, so this records what the app would show.
  await page.addInitScript(() => {
    const shown: string[] = [];
    class Recorder {
      static permission = "granted";
      static requestPermission = async () => "granted";
      constructor(title: string) {
        shown.push(title);
      }
    }
    Object.assign(window, { shown, Notification: Recorder });
  });
  await signUp(page);
  await add(page, "tasks", { title: "Lab report" });
  await page.clock.install({ time: new Date(`${day()}T08:00`) });
  await page.goto("/settings");
  await page.getByLabel("Show browser notifications on this device").check();

  await page.getByRole("link", { name: "Focus", exact: true }).click();
  await page.getByLabel("Working on").selectOption({ label: "Lab report" });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.fastForward("26:00");
  await expect(page.getByText("Focus session finished. Time for a break.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete session: Lab report" })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { shown: string[] }).shown)).toContain("Focus session finished");

  await page.getByRole("button", { name: "Delete session: Lab report" }).click();
  await expect(page.getByRole("button", { name: "Delete session: Lab report" })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Delete session: Lab report" })).toBeVisible();
});

test("a task added while the planner is still loading stays in the list", async ({ page }) => {
  await signUp(page);
  let slow = true;
  await page.route("**/api/tasks", async (route) => {
    if (route.request().method() === "GET" && slow) {
      slow = false;
      const response = await route.fetch();
      await new Promise((done) => setTimeout(done, 2500));
      return route.fulfill({ response });
    }
    return route.fallback();
  });
  await page.goto("/tasks");
  await page.getByRole("button", { name: "New task" }).first().click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Title").fill("Biology lab report");
  await form.getByRole("button", { name: "Create task" }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit Biology lab report" })).toBeVisible();
});
