import { create } from "zustand";
import { toApiError } from "../api/client";
import { toDay } from "../lib/dates";
import { notify } from "../lib/notify";
import { readStored, store } from "../lib/storage";
import type { SessionInput } from "../types/planner";
import type { User } from "../types/user";
import { useNoticeStore } from "./noticeStore";
import { usePlannerStore } from "./plannerStore";

export type Mode = "focus" | "short" | "long";
export type Lengths = Record<Mode, number>;

type Timer = {
  mode: Mode;
  status: "idle" | "running" | "paused";
  /** Milliseconds: the whole length, and what was left at the last pause. */
  total: number;
  left: number;
  endsAt: number;
  startedAt: number;
  key: string;
  taskId: string;
  /** Focus sessions finished in a row, so every fourth break is a long one. */
  rounds: number;
};

type FocusStore = Timer & {
  userId: string;
  lengths: Lengths;
  /** Sessions the server hasn't confirmed yet. */
  unsaved: SessionInput[];

  open: (user: User) => void;
  close: () => void;
  setLengths: (lengths: Lengths) => void;
  setMode: (mode: Mode) => void;
  setTask: (taskId: string) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  finishEarly: () => void;
  tick: () => void;
  saveWaiting: () => Promise<void>;
};

const MINUTE = 60_000;
const FOCUS_DONE = "Focus session finished. Time for a break.";
const defaults: Lengths = { focus: 25, short: 5, long: 15 };
const idle = (mode: Mode, lengths: Lengths) => ({
  mode,
  status: "idle" as const,
  total: lengths[mode] * MINUTE,
  left: lengths[mode] * MINUTE,
  endsAt: 0,
  startedAt: 0,
  key: "",
});

const timerKey = (userId: string) => `study-planner-timer:${userId}`;
const unsavedKey = (userId: string) => `study-planner-unsaved:${userId}`;

export const timeLeft = (timer: Pick<Timer, "status" | "endsAt" | "left">, now: number) =>
  timer.status === "running" ? Math.max(0, timer.endsAt - now) : timer.left;

export const useFocusStore = create<FocusStore>((set, get) => {
  // The timer is kept in the browser, so it carries on across pages, reloads and tabs.
  const change = (next: Partial<Timer>) => {
    set(next);
    const { mode, status, total, left, endsAt, startedAt, key, taskId, rounds, userId } = get();
    if (userId) store(timerKey(userId), { mode, status, total, left, endsAt, startedAt, key, taskId, rounds } satisfies Timer);
  };

  const keepUnsaved = (unsaved: SessionInput[]) => {
    set({ unsaved });
    if (get().userId) store(unsavedKey(get().userId), unsaved);
  };

  const record = (minutes: number) => {
    const { key, startedAt, taskId } = get();
    const task = usePlannerStore.getState().tasks.find((t) => t._id === taskId);
    keepUnsaved([
      ...get().unsaved.filter((s) => s.key !== key),
      {
        key,
        title: task?.title ?? "Focus session",
        day: toDay(startedAt),
        startedAt: new Date(startedAt).toISOString(),
        minutes,
        task: task?._id ?? null,
        subject: task?.subject ?? null,
      },
    ]);
    void get().saveWaiting();
  };

  let saving = false;

  return {
    ...idle("focus", defaults),
    taskId: "",
    rounds: 0,
    userId: "",
    lengths: defaults,
    unsaved: [],

    open: (user) => {
      const lengths = { focus: user.focusMinutes, short: user.shortBreakMinutes, long: user.longBreakMinutes };
      const fresh: Timer = { ...idle("focus", lengths), taskId: "", rounds: 0 };
      const saved = readStored<Partial<Timer>>(timerKey(user.id), {});
      const timer = { ...fresh, ...saved };
      set({
        ...timer,
        ...(timer.status === "idle" ? idle(timer.mode, lengths) : {}),
        userId: user.id,
        lengths,
        unsaved: readStored<SessionInput[]>(unsavedKey(user.id), []),
      });
      void get().saveWaiting();
    },
    close: () => set({ ...idle("focus", defaults), taskId: "", rounds: 0, userId: "", lengths: defaults, unsaved: [] }),

    setLengths: (lengths) => {
      set({ lengths });
      if (get().status === "idle") change(idle(get().mode, lengths));
    },
    setMode: (mode) => change(idle(mode, get().lengths)),
    setTask: (taskId) => change({ taskId }),

    start: () => {
      const { status, left } = get();
      const now = Date.now();
      if (status === "running") return;
      useNoticeStore.getState().clear();
      change({
        status: "running",
        endsAt: now + left,
        ...(status === "idle" ? { startedAt: now, key: `timer-${now}-${Math.random().toString(36).slice(2)}` } : {}),
      });
    },
    pause: () => {
      if (get().status === "running") change({ status: "paused", left: timeLeft(get(), Date.now()) });
    },
    reset: () => change(idle(get().mode, get().lengths)),

    finishEarly: () => {
      const timer = get();
      const minutes = Math.round((timer.total - timeLeft(timer, Date.now())) / MINUTE);
      if (timer.mode === "focus" && minutes >= 1) record(minutes);
      change(idle(timer.mode, timer.lengths));
    },

    tick: () => {
      const { status, endsAt, mode, total, rounds, lengths, key } = get();
      if (status !== "running" || Date.now() < endsAt) return;

      if (mode === "focus") {
        const done = rounds + 1;
        record(Math.round(total / MINUTE));
        change({ ...idle(done % 4 === 0 ? "long" : "short", lengths), rounds: done });
        notify("Focus session finished", "Time for a break.", key);
        useNoticeStore.getState().show(FOCUS_DONE, { stay: true });
      } else {
        change(idle("focus", lengths));
        notify("Break finished", "Ready for the next session?", key);
        useNoticeStore.getState().show("Break finished. Ready for the next session?", { stay: true });
      }
    },

    saveWaiting: async () => {
      if (saving) return;
      saving = true;
      const { userId } = get();
      for (const session of [...get().unsaved]) {
        try {
          await usePlannerStore.getState().addSession(session);
          if (get().userId === userId) keepUnsaved(get().unsaved.filter((s) => s.key !== session.key));
        } catch (error) {
          const { status, message } = toApiError(error);
          // The server refused it for good, so trying again won't help.
          if (status === 400) {
            keepUnsaved(get().unsaved.filter((s) => s.key !== session.key));
            useNoticeStore.getState().show(`A study session couldn't be saved. ${message}`);
            continue;
          }
          break;
        }
      }
      saving = false;
    },
  };
});

// Follow what another open tab does with the timer.
window.addEventListener("storage", (e) => {
  const { userId, status, mode, rounds } = useFocusStore.getState();
  if (!userId || !e.newValue) return;
  if (e.key === timerKey(userId)) {
    const next = JSON.parse(e.newValue) as Timer;
    useFocusStore.setState(next);
    if (next.rounds > rounds) useNoticeStore.getState().show(FOCUS_DONE, { stay: true });
    if (status !== "idle" && next.status === "idle" && mode === "focus") {
      // Give the other tab a moment to save it.
      window.setTimeout(() => void usePlannerStore.getState().refreshSessions().catch(() => {}), 1500);
    }
  }
  if (e.key === unsavedKey(userId)) useFocusStore.setState({ unsaved: JSON.parse(e.newValue) as SessionInput[] });
});
