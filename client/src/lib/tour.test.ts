import { expect, it } from "vitest";
import { place } from "./tour";

const card = { width: 360, height: 200 };
const computer = { width: 1360, height: 900 };
const phone = { width: 412, height: 839 };

it("sits in the middle without a target", () => {
  expect(place(null, card, computer)).toEqual({ left: 500, top: 350 });
});

it("goes beside a menu item, and stays on the screen near the bottom", () => {
  expect(place({ left: 10, top: 100, width: 200, height: 44 }, card, computer)).toEqual({ left: 224, top: 100 });
  expect(place({ left: 10, top: 850, width: 200, height: 44 }, card, computer).top).toBe(684);
});

it("goes below a button in the corner, without leaving the screen", () => {
  expect(place({ left: 1200, top: 20, width: 120, height: 44 }, card, computer)).toEqual({ left: 984, top: 78 });
});

it("goes above the phone menu", () => {
  expect(place({ left: 330, top: 770, width: 80, height: 60 }, card, phone)).toEqual({ left: 36, top: 556 });
});
