import { expect, test } from "@playwright/test";
import { add, day, signUp } from "./helpers";

test("a class repeats every two weeks until its last day, and one day can be skipped", async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 1200 });
  await signUp(page);
  await page.goto("/calendar");
  await page.getByRole("button", { name: "Add a class" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Title").fill("Physics lab");
  await form.getByLabel("Starts").fill("10:00");
  await form.getByLabel("Ends").fill("09:00");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByText("End after it starts")).toBeVisible();
  await form.getByLabel("Ends").fill("11:30");
  await form.getByLabel("Repeats").selectOption({ label: "Every 2 weeks" });
  await form.getByLabel("Last day").fill(day(20));
  await form.getByLabel("Place").fill("Room 12");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toHaveCount(0);

  const lab = page.getByRole("button", { name: /^Physics lab, .*10:00 to 11:30, Room 12$/ });
  const next = page.getByRole("button", { name: "Next week" });
  await expect(lab).toHaveCount(1);
  await next.click();
  await expect(lab).toHaveCount(0);
  await next.click();
  await expect(lab).toHaveCount(1);

  await lab.click();
  await page.getByRole("button", { name: /^Skip .* only$/ }).click();
  await expect(lab).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(lab).toHaveCount(1);
  // The fourth week would be next, but the last day comes before it.
  await next.click();
  await next.click();
  await expect(lab).toHaveCount(0);

  await page.goto("/settings");
  await expect(page.getByText(/10:00 to 11:30, every 2 weeks, Room 12/)).toBeVisible();
  await page.getByRole("button", { name: "Delete Physics lab" }).click();
  await page.getByRole("button", { name: "Delete class" }).click();
  await expect(page.getByText("Class deleted")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Edit Physics lab" })).toBeVisible();

  await page.goto("/");
  await expect(lab).toBeVisible();
});

test("count down to an exam and mark chapters", async ({ page }) => {
  await signUp(page);
  await page.goto("/exams");
  await page.getByRole("button", { name: "Add an exam" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Title").fill("Maths final");
  await form.getByLabel("Subject").selectOption({ label: "Add a new subject…" });
  await form.getByLabel("New subject").fill("Maths");
  await form.getByRole("button", { name: "Add subject" }).click();
  await expect(form.getByLabel("Subject").locator("option:checked")).toHaveText("Maths");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByText("Pick a day")).toBeVisible();
  await form.getByLabel("Day").fill(day(12));
  await form.getByLabel("Time").fill("09:00");
  await form.getByLabel("Chapters to study").fill("Limits\n\n  Derivatives \nIntegrals\nSeries");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("In 12 days")).toBeVisible();
  await expect(page.getByText("0 of 4 chapters known")).toBeVisible();

  await page.getByLabel("How well you know Limits").selectOption("known");
  await page.getByLabel("How well you know Derivatives").selectOption("learning");
  await expect(page.getByText("38% ready")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(page.getByText("38% ready")).toBeVisible();

  await page.goto("/");
  await expect(page.getByText("Next to study: Derivatives. 1 of 4 chapters known.")).toBeVisible();
  await page.goto("/calendar");
  await page.getByRole("button", { name: "Month", exact: true }).click();
  if (day(12).slice(0, 7) !== day().slice(0, 7)) await page.getByRole("button", { name: "Next month" }).click();
  await page.getByRole("button", { name: "Exam: Maths final" }).click();

  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete exam" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Exam: Maths final" })).toBeVisible();
});

test("the bell warns about an exam today", async ({ page }) => {
  await signUp(page);
  await add(page, "exams", { title: "Chemistry final", day: day(), time: "23:59" });
  await page.goto("/");
  await page.getByRole("button", { name: "Notifications, 1 new" }).click();
  await expect(page.getByText("Exam today, 23:59")).toBeVisible();
  await page.getByRole("button", { name: /Chemistry final Exam today/ }).click();
  await expect(page).toHaveURL(/\/exams$/);
});

test("the stopwatch counts up, survives a reload and saves the time", async ({ page }) => {
  await signUp(page);
  // Early enough that skipping 14 hours below stays within the day.
  await page.clock.install({ time: new Date(`${day()}T08:00`) });
  await page.goto("/focus");
  await page.getByRole("button", { name: "Stopwatch" }).click();
  await expect(page.getByRole("timer")).toHaveText("00:00");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.fastForward("01:10:00");
  await expect(page.getByRole("timer")).toHaveText(/^1:10:0\d$/);
  await expect(page.getByRole("button", { name: "Countdown" })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("timer")).toHaveText(/^1:10:\d\d$/);
  await page.getByRole("button", { name: "Finish and save" }).click();
  await expect(page.getByRole("button", { name: "Delete session: Focus session" })).toBeVisible();
  await expect(page.locator("li").getByText("1 h 10 min")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("00:00");

  // Left running, it pauses without saving anything.
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.fastForward("13:00:00");
  await expect(page.getByText("The stopwatch paused after 12 hours.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete session: Focus session" })).toHaveCount(1);
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("timer")).toHaveText("00:00");
});

test("a countdown of any length saves itself and starts no break", async ({ page }) => {
  await signUp(page);
  await page.clock.install({ time: new Date(`${day()}T08:00`) });
  await page.goto("/focus");
  await page.getByRole("button", { name: "Countdown" }).click();
  await page.getByLabel("Minutes").fill("0");
  await expect(page.getByText("Use 1 to 600")).toBeVisible();
  await page.getByLabel("Minutes").fill("90");
  await expect(page.getByRole("timer")).toHaveText("1:30:00");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.fastForward("01:31:00");
  await expect(page.getByText("Countdown finished. Your study time is saved.")).toBeVisible();
  await expect(page.locator("li").getByText("1 h 30 min")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText("1:30:00");
  await page.getByRole("button", { name: "Pomodoro" }).click();
  await expect(page.getByRole("timer")).toHaveText("25:00");
});
