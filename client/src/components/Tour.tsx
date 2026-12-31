import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { place, type Box } from "../lib/tour";
import Button from "./ui/Button";

/** `target` is the data-tour value of what to point at. Without one, the step sits in the middle. */
type Step = { title: string; text: string; target?: string; page?: string };

const newTask: Step = {
  target: "new-task",
  page: "/",
  title: "Start with a task",
  text: "Add what you need to study. Give it a subject and a due date, and it shows up in the right places by itself. You can add new subjects in the same form.",
};
const calendar: Step = {
  target: "calendar",
  page: "/calendar",
  title: "Plan when you'll do it",
  text: "Set aside study time for your tasks, next to your classes and exams, so you can see what fits in the week.",
};
const focus: Step = {
  target: "focus",
  page: "/focus",
  title: "Track the time you study",
  text: "Choose your task under Working on, then start a timer. When it ends, the time is saved and counts toward that task's subject.",
};

const onComputer: Step[] = [
  newTask,
  calendar,
  focus,
  {
    target: "board",
    page: "/board",
    title: "Move work to Done",
    text: "Drag a task across the board as you go. Each one you finish moves that subject's progress forward.",
  },
  {
    target: "statistics",
    page: "/statistics",
    title: "See how it's going",
    text: "Your study hours, progress by subject and upcoming deadlines are all here. A quick look once a week shows what needs more time.",
  },
  {
    target: "settings",
    page: "/settings",
    title: "Make it yours",
    text: "Set weekly goals for your subjects, change the timer lengths, or take this tour again.",
  },
];

const onPhone: Step[] = [
  newTask,
  calendar,
  focus,
  {
    target: "more",
    page: "/",
    title: "Find the rest under More",
    text: "Move tasks to Done on the Board, prepare for Exams, and see your progress in Statistics. You can take this tour again from Settings.",
  },
];

const welcome: Step = {
  title: "Welcome to Study Planner",
  text: "Here's a quick look at the few things you'll use most. It takes about a minute.",
};

const PADDING = 6;

/** The same page part can be in the side menu and the phone menu. Only one of them shows. */
const findTarget = (name?: string) =>
  name ? [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].find((el) => el.getClientRects().length > 0) : undefined;

type Props = { hasTasks: boolean; onAddTask: () => void; onClose: () => void };

/** Points at one part of the app at a time, and opens its page behind the message. */
export default function Tour({ hasTasks, onAddTask, onClose }: Props) {
  const navigate = useNavigate();
  const [steps] = useState(() => [welcome, ...(window.matchMedia("(min-width: 768px)").matches ? onComputer : onPhone)]);
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState<Box | null>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();

  const step = steps[index];
  const last = index === steps.length - 1;

  useLayoutEffect(() => {
    const el = dialog.current;
    el?.showModal();
    next.current?.focus();
    return () => el?.close();
  }, []);

  // Follows the target, which moves when a page loads, scrolls or changes size.
  useEffect(() => {
    let frame = 0;
    let before = "";
    let shown: HTMLElement | undefined;
    const follow = () => {
      const target = findTarget(step.target);
      if (target && target !== shown) target.scrollIntoView({ block: "nearest" });
      shown = target;
      const r = target?.getBoundingClientRect();
      const box = r ? { left: r.left - PADDING, top: r.top - PADDING, width: r.width + 2 * PADDING, height: r.height + 2 * PADDING } : null;
      const size = { width: card.current?.offsetWidth ?? 0, height: card.current?.offsetHeight ?? 0 };
      const position = place(box, size, { width: window.innerWidth, height: window.innerHeight });
      const now = JSON.stringify([box, position]);
      if (now !== before) {
        before = now;
        setSpot(box);
        setAt(position);
      }
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const go = (to: number) => {
    setIndex(to);
    const { page } = steps[to];
    if (page) navigate(page);
  };

  const finish = () => {
    onClose();
    if (index > 0) navigate("/");
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={textId}
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      {spot ? (
        <div data-spotlight aria-hidden="true" className="absolute rounded-[14px] ring-[3px] ring-accent transition-all duration-200" style={{ ...spot, boxShadow: "0 0 0 3px var(--accent), 0 0 0 200vmax rgb(0 0 0 / 0.55)" }} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-black/55" />
      )}
      <div ref={card} className={`absolute w-[min(360px,calc(100vw-2rem))] rounded-[18px] bg-card p-5 shadow-xl ${at ? "" : "opacity-0"}`} style={at ?? undefined}>
        <div aria-live="polite">
          {index > 0 && (
            <p className="mb-1 text-sm font-semibold text-muted">
              {index} of {steps.length - 1}
            </p>
          )}
          <h2 id={titleId} className="text-xl font-bold">
            {step.title}
          </h2>
          <p id={textId} className="mt-1.5">
            {step.text}
          </p>
        </div>
        <div className="mt-5 flex items-center gap-2">
          <Button variant="quiet" className="-ml-3 mr-auto !px-3" onClick={finish}>
            {last ? "Close" : "Skip tour"}
          </Button>
          {index > 1 && (
            <Button variant="secondary" onClick={() => go(index - 1)}>
              Back
            </Button>
          )}
          <Button
            ref={next}
            onClick={() => {
              if (!last) return go(index + 1);
              finish();
              if (!hasTasks) onAddTask();
            }}
          >
            {index === 0 ? "Show me" : !last ? "Next" : hasTasks ? "Done" : "Add a task"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
