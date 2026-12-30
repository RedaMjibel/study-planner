import type { Timer } from "../store/focusStore";

export const timeLeft = (timer: Pick<Timer, "status" | "endsAt" | "left">, now: number) =>
  timer.status === "running" ? Math.max(0, timer.endsAt - now) : timer.left;

/** What the clock shows: the time so far on a stopwatch, and the time left otherwise. */
export const timerText = (timer: Pick<Timer, "kind" | "status" | "endsAt" | "left" | "total">, now: number) => {
  // `now` can be older than the moment the timer started.
  const left = Math.min(timer.total, timeLeft(timer, now));
  const seconds = timer.kind === "stopwatch" ? Math.floor((timer.total - left) / 1000) : Math.ceil(left / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  return h ? `${h}:${pad(m)}:${pad(seconds % 60)}` : `${pad(m)}:${pad(seconds % 60)}`;
};
