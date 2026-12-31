import { Suspense, useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { isShortcut } from "../lib/shortcuts";
import { timerText } from "../lib/timer";
import { useAuthStore } from "../store/authStore";
import { useClockStore } from "../store/clockStore";
import { useFocusStore } from "../store/focusStore";
import { usePlannerStore } from "../store/plannerStore";
import { useThemeStore } from "../store/themeStore";
import { useUiStore } from "../store/uiStore";
import BlockForm from "./BlockForm";
import ExamForm from "./ExamForm";
import LessonForm from "./LessonForm";
import CrashGuard from "./CrashGuard";
import NotificationBell from "./NotificationBell";
import SearchBox from "./SearchBox";
import ShortcutList from "./ShortcutList";
import TaskForm from "./TaskForm";
import Tour from "./Tour";
import Button from "./ui/Button";
import Dialog from "./ui/Dialog";
import Icon, { type IconName } from "./ui/Icon";

type NavItem = { to: string; label: string; icon: IconName };

const dashboard: NavItem = { to: "/", label: "Dashboard", icon: "dashboard" };
const tasks: NavItem = { to: "/tasks", label: "Tasks", icon: "tasks" };
const board: NavItem = { to: "/board", label: "Board", icon: "board" };
const calendar: NavItem = { to: "/calendar", label: "Calendar", icon: "calendar" };
const exams: NavItem = { to: "/exams", label: "Exams", icon: "exams" };
const focus: NavItem = { to: "/focus", label: "Focus", icon: "focus" };
const notes: NavItem = { to: "/notes", label: "Notes", icon: "notes" };
const statistics: NavItem = { to: "/statistics", label: "Statistics", icon: "statistics" };
const settings: NavItem = { to: "/settings", label: "Settings", icon: "settings" };

const all = [dashboard, tasks, board, calendar, exams, focus, notes, statistics, settings];
const onPhone = [{ ...dashboard, label: "Home" }, tasks, focus, calendar];
const underMore = [board, exams, notes, statistics, settings];

const phoneTab = "flex min-h-[52px] flex-col items-center justify-center gap-1 text-[13px] font-semibold";

/** Keeps time for the whole app: the date, reminders and the focus timer. */
function useClockwork() {
  const updateClock = useClockStore((s) => s.update);
  const tick = useFocusStore((s) => s.tick);
  const saveWaiting = useFocusStore((s) => s.saveWaiting);

  useEffect(() => {
    const slow = () => {
      updateClock();
      if (useFocusStore.getState().unsaved.length > 0) void saveWaiting();
    };
    const fast = () => {
      tick();
      const timer = useFocusStore.getState();
      document.title = timer.status === "running" ? `${timerText(timer, Date.now())} Study Planner` : "Study Planner";
    };
    slow();
    const slowId = window.setInterval(slow, 20_000);
    const fastId = window.setInterval(fast, 1000);
    window.addEventListener("focus", slow);
    return () => {
      window.clearInterval(slowId);
      window.clearInterval(fastId);
      window.removeEventListener("focus", slow);
      document.title = "Study Planner";
    };
  }, [updateClock, tick, saveWaiting]);
}

function useShortcuts(showList: () => void) {
  const navigate = useNavigate();
  const openTask = useUiStore((s) => s.openTask);

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!isShortcut(e)) return;
      const page = /^[1-9]$/.test(e.key) ? all[Number(e.key) - 1] : undefined;
      // These need the planner, which may still be loading.
      const ready = usePlannerStore.getState().state === "ready";
      if (page) navigate(page.to);
      else if (e.key.toLowerCase() === "n" && ready) openTask();
      else if (e.key === "/") document.getElementById("search")?.focus();
      else if (e.key === "?") showList();
      else return;
      // Otherwise the letter would be typed into what just opened.
      e.preventDefault();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [navigate, openTask, showList]);
}

export default function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const saveTheme = useAuthStore((s) => s.saveTheme);
  const finishTour = useAuthStore((s) => s.finishTour);
  const dark = useThemeStore((s) => s.dark);
  const { state, error, load, tasks: myTasks } = usePlannerStore();
  const { taskForm, blockForm, lessonForm, examForm, tour, openTask, closeForms } = useUiStore();
  const [more, setMore] = useState(false);
  const [keys, setKeys] = useState(false);
  const showKeys = useCallback(() => setKeys(true), []);
  const { pathname } = useLocation();

  useClockwork();
  useShortcuts(showKeys);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-card px-3.5 py-6 md:flex">
        <p className="px-3 text-[22px] font-bold text-accent">Study Planner</p>
        <nav aria-label="Main" className="flex grow flex-col gap-1">
          {all.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              data-tour={item.to.slice(1)}
              className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-[10px] px-3 ${isActive ? "bg-soft font-bold text-soft-ink" : "font-medium hover:bg-page"}`}
            >
              <Icon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={() => saveTheme(dark ? "light" : "dark")} className="flex min-h-11 items-center gap-3 rounded-[10px] border border-line px-3 font-medium hover:bg-page">
          <Icon name={dark ? "sun" : "moon"} />
          {dark ? "Light theme" : "Dark theme"}
        </button>
      </aside>

      <div className="min-w-0 grow px-4 pb-28 pt-4 md:px-7 md:pb-10 md:pt-5">
        <div className="mx-auto max-w-[1240px]">
          <header className="mb-6 flex items-center gap-2 sm:gap-3">
            <SearchBox />
            <Button data-tour="new-task" className="ml-auto max-sm:!px-3" onClick={() => openTask()}>
              <span className="max-sm:sr-only">New task</span>
              <Icon name="plus" size={18} />
            </Button>
            <NotificationBell />
            <Link to="/settings" aria-label="Your settings" className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft font-bold text-soft-ink sm:flex">
              {user?.name.charAt(0).toUpperCase()}
            </Link>
          </header>
          <main>
            {state === "loading" && (
              <p role="status" className="rounded-[14px] bg-card px-5 py-16 text-center text-muted">
                Loading your planner…
              </p>
            )}
            {state === "failed" && (
              <section role="alert" className="rounded-[14px] bg-card px-5 py-12 text-center">
                <h1 className="text-lg font-semibold">Your planner didn't load</h1>
                <p className="mb-5 mt-1.5 text-muted">{error}</p>
                <Button variant="secondary" onClick={() => void load()}>
                  Try again
                </Button>
              </section>
            )}
            {state === "ready" && (
              <CrashGuard resetKey={pathname}>
                <Suspense fallback={null}>
                  <Outlet />
                </Suspense>
              </CrashGuard>
            )}
          </main>
        </div>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-card px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:hidden">
        {onPhone.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} data-tour={item.to.slice(1)} className={({ isActive }) => `${phoneTab} ${isActive ? "text-soft-ink" : "text-muted"}`}>
            <Icon name={item.icon} size={22} />
            {item.label}
          </NavLink>
        ))}
        <button type="button" data-tour="more" onClick={() => setMore(true)} className={`${phoneTab} ${underMore.some((item) => pathname.startsWith(item.to)) ? "text-soft-ink" : "text-muted"}`}>
          <Icon name="more" size={22} />
          More
        </button>
      </nav>

      {state === "ready" && (user?.showTour || tour) && <Tour hasTasks={myTasks.length > 0} onAddTask={() => openTask()} onClose={() => void finishTour()} />}
      {more && (
        <Dialog title="More" onClose={() => setMore(false)}>
          <nav aria-label="More pages" className="flex flex-col">
            {underMore.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={() => setMore(false)} className="flex min-h-[52px] items-center gap-3 border-t border-line text-base font-semibold">
                <Icon name={item.icon} size={22} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </Dialog>
      )}
      {keys && (
        <Dialog title="Keyboard shortcuts" onClose={() => setKeys(false)}>
          <ShortcutList />
        </Dialog>
      )}
      {taskForm && <TaskForm task={taskForm.task} defaults={taskForm.defaults} onClose={closeForms} />}
      {lessonForm && <LessonForm lesson={lessonForm.lesson} day={lessonForm.day} onClose={closeForms} />}
      {examForm && <ExamForm exam={examForm.exam} onClose={closeForms} />}
      {blockForm && <BlockForm block={blockForm.block} defaults={blockForm.defaults} onClose={closeForms} />}
    </div>
  );
}
