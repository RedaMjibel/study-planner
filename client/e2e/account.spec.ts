import { expect, test } from "@playwright/test";
import { add, newEmail, PASSWORD, signUp } from "./helpers";

test("create an account, sign out and sign in again", async ({ page }) => {
  const email = newEmail();
  await page.goto("/tasks");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Name").fill("Reda");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "Skip tour" }).click();
  await expect(page.getByRole("heading", { name: /^Good .*, Reda/ })).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password don't match")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Back on the page that was open before.
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
});

test("the eye button shows and hides the password", async ({ page }) => {
  for (const path of ["/login", "/register"]) {
    await page.goto(path);
    const password = page.getByLabel("Password", { exact: true });
    await password.fill(PASSWORD);
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await expect(password).toHaveValue(PASSWORD);
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
  }
});

test("every page opens without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signUp(page);
  for (const [path, heading] of [["/", /^Good /], ["/tasks", "Tasks"], ["/board", "Board"], ["/calendar", / to /], ["/exams", "Exams"], ["/focus", "Focus"], ["/notes", "Notes and resources"], ["/statistics", "Statistics"], ["/settings", "Settings"]] as const) {
    await page.goto(path);
    await expect(page.locator("main").getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("download a backup", async ({ page }) => {
  await signUp(page);
  await add(page, "tasks", { title: "Lab report" });
  await page.goto("/settings");
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download a copy" }).click();
  const file = await waiting;
  expect(file.suggestedFilename()).toMatch(/^study-planner-\d{4}-\d\d-\d\d\.json$/);
  const chunks: Buffer[] = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk as Buffer);
  expect(JSON.parse(Buffer.concat(chunks).toString()).tasks[0].title).toBe("Lab report");
});

test("keyboard shortcuts work, except while typing or when turned off", async ({ page }) => {
  await signUp(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /^Good / })).toBeVisible();
  await page.keyboard.press("3");
  await expect(page).toHaveURL(/\/board$/);
  await page.keyboard.press("/");
  await expect(page.getByLabel("Search tasks, notes, exams and projects")).toBeFocused();
  await page.keyboard.type("n3");
  await expect(page.getByLabel("Search tasks, notes, exams and projects")).toHaveValue("n3");
  await expect(page).toHaveURL(/\/board$/);
  await page.getByLabel("Search tasks, notes, exams and projects").fill("");
  await page.getByRole("heading", { name: "Board" }).click();
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("n");
  await expect(page.getByRole("dialog").getByLabel("Title")).toHaveValue("");
  await page.keyboard.press("Escape");

  await page.goto("/settings");
  await page.getByLabel("Use keyboard shortcuts on this device").uncheck();
  await page.getByRole("heading", { name: "Settings" }).click();
  await page.keyboard.press("3");
  await expect(page).toHaveURL(/\/settings$/);
});

test("a page that breaks shows a message, and the rest keeps working", async ({ page }) => {
  await signUp(page);
  // A note without its text fields breaks the Notes page.
  await page.route("**/api/notes", (route) => route.fulfill({ json: [{ _id: "1" }] }));
  await page.goto("/notes");
  await expect(page.getByRole("heading", { name: "This page ran into a problem" })).toBeVisible();
  await page.getByRole("link", { name: "Tasks", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tasks", level: 1 })).toBeVisible();
});

test("says so when the planner can't load, and tries again", async ({ page }) => {
  await signUp(page);
  await page.route("**/api/tasks", (route) => route.abort());
  await page.goto("/tasks");
  await expect(page.getByText("Your planner didn't load")).toBeVisible();
  await page.unroute("**/api/tasks");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Tasks", level: 1 })).toBeVisible();
});
