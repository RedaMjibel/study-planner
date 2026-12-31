import { expect, test, type Page } from "@playwright/test";
import { newEmail, PASSWORD, signUp } from "./helpers";

const newcomer = async (page: Page) => {
  const res = await page.request.post("/api/auth/register", { data: { name: "Reda", email: newEmail(), password: PASSWORD } });
  expect(res.ok()).toBe(true);
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Welcome to Study Planner" })).toBeVisible();
};

/** The highlight has to be around the part that the step is about. */
const pointsAt = async (page: Page, target: string) => {
  await expect
    .poll(() =>
      page.evaluate((name) => {
        const el = [...document.querySelectorAll(`[data-tour="${name}"]`)].find((e) => e.getClientRects().length > 0);
        const a = el?.getBoundingClientRect();
        const b = document.querySelector("[data-spotlight]")?.getBoundingClientRect();
        return Boolean(a && b && Math.abs(a.left - b.left - 6) < 1 && Math.abs(a.top - b.top - 6) < 1 && a.top >= 0 && a.bottom <= window.innerHeight);
      }, target)
    )
    .toBe(true);
  const card = await page.getByRole("dialog").getByRole("button", { name: /Skip tour|Close/ }).boundingBox();
  expect(card && card.x >= 0 && card.y + card.height <= (page.viewportSize()?.height ?? 0)).toBe(true);
};

test("a new account is shown around once, ending with its first task", async ({ page }) => {
  await newcomer(page);
  const tour = page.getByRole("dialog");
  await expect(tour.getByRole("button", { name: "Show me" })).toBeFocused();
  await page.keyboard.press("Enter");
  for (const [target, title, path] of [
    ["new-task", "Start with a task", "/"],
    ["calendar", "Plan when you'll do it", "/calendar"],
    ["focus", "Track the time you study", "/focus"],
    ["board", "Move work to Done", "/board"],
    ["statistics", "See how it's going", "/statistics"],
    ["settings", "Make it yours", "/settings"],
  ]) {
    await expect(tour.getByRole("heading", { name: title })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await pointsAt(page, target);
    if (target !== "settings") await page.keyboard.press("Enter");
  }
  await tour.getByRole("button", { name: "Back" }).click();
  await expect(tour.getByRole("heading", { name: "See how it's going" })).toBeVisible();
  await tour.getByRole("button", { name: "Next", exact: true }).click();
  await tour.getByRole("button", { name: "Add a task" }).click();
  await expect(page.getByRole("dialog").getByLabel("Title")).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /^Good / })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Escape skips the tour for good, and Settings starts it again", async ({ page }) => {
  await newcomer(page);
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/users/me") && r.ok());
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await saved;
  await page.goto("/settings");
  await page.getByRole("button", { name: "Take the tour" }).click();
  await expect(page.getByRole("dialog", { name: "Welcome to Study Planner" })).toBeVisible();
});

test("on a phone it points at the bottom menu", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  await newcomer(page);
  await page.getByRole("button", { name: "Show me" }).click();
  for (const target of ["new-task", "calendar", "focus", "more"]) {
    await pointsAt(page, target);
    if (target !== "more") await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await page.close();
});

test("an account that has seen it isn't interrupted", async ({ page }) => {
  await signUp(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /^Good / })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
