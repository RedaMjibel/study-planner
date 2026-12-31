import { expect, type Locator, type Page } from "@playwright/test";

export const PASSWORD = "study-hard-1";
export const newEmail = () => `student-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;

/** A calendar day on this computer, such as 2027-01-14. */
export const day = (plus = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + plus);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
};

/** A new account, signed in, without going through the form or the tour. */
export const signUp = async (page: Page) => {
  const email = newEmail();
  const res = await page.request.post("/api/auth/register", { data: { name: "Reda", email, password: PASSWORD } });
  expect(res.ok()).toBe(true);
  expect((await page.request.patch("/api/users/me", { data: { showTour: false } })).ok()).toBe(true);
  return email;
};

export const add = async (page: Page, path: string, data: object): Promise<{ _id: string }> => {
  const res = await page.request.post(`/api/${path}`, { data });
  expect(res.ok(), await res.text()).toBe(true);
  return res.json();
};

export const column = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
export const card = (page: Page, title: string) => page.locator("main li", { has: page.getByRole("button", { name: `Edit ${title}`, exact: true }) });
export const titles = (list: Locator) => list.getByRole("button", { name: /^Edit / });

const middle = async (target: Locator, y?: number) => {
  const box = await target.boundingBox();
  if (!box) throw new Error("Nothing to drag to");
  return { x: box.x + box.width / 2, y: box.y + (y ?? box.height / 2) };
};

export const dragWithMouse = async (page: Page, item: Locator, target: Locator, y?: number) => {
  await item.scrollIntoViewIfNeeded();
  const from = await middle(item, 12);
  const to = await middle(target, y);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
};

/** Real touch events, as a finger makes them. */
export const finger = async (page: Page) => {
  const session = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: { x: number; y: number }) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
  return {
    down: (at: { x: number; y: number }) => send("touchStart", at),
    move: async (from: { x: number; y: number }, to: { x: number; y: number }, steps = 12) => {
      for (let i = 1; i <= steps; i++) {
        await send("touchMove", { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
        await page.waitForTimeout(16);
      }
    },
    up: () => send("touchEnd"),
    middle,
  };
};
