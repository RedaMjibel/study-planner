import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "../lib/notify";
import { currentReminders } from "../lib/reminders";
import { readStored, store } from "../lib/storage";
import { useAuthStore } from "../store/authStore";
import { useNow } from "../store/clockStore";
import { usePlannerStore } from "../store/plannerStore";
import { useUiStore } from "../store/uiStore";
import Icon from "./ui/Icon";
import Popover from "./ui/Popover";

export default function NotificationBell() {
  const userId = useAuthStore((s) => s.user?.id ?? "");
  const { tasks, exams } = usePlannerStore();
  const navigate = useNavigate();
  const openTask = useUiStore((s) => s.openTask);
  const now = useNow();
  const seenKey = `study-planner-seen:${userId}`;
  const sentKey = `study-planner-notified:${userId}`;

  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => readStored<string[]>(seenKey, []));
  const button = useRef<HTMLButtonElement>(null);

  const items = useMemo(() => currentReminders(tasks, exams, now), [tasks, exams, now]);
  const unread = items.filter((item) => !seen.includes(item.id)).length;

  // Browser notifications, once for each reminder.
  useEffect(() => {
    const sent = readStored<string[]>(sentKey, []);
    const fresh = items.filter((item) => !sent.includes(item.id));
    if (fresh.length === 0) return;
    if (fresh.length > 3) notify("Study Planner", `${fresh.length} things need your attention.`, "study-planner-many");
    else fresh.forEach((item) => notify(item.title, item.text, item.id));
    // Only current ones are kept, so the list can't grow forever.
    store(sentKey, items.map((item) => item.id));
  }, [items, sentKey]);

  const toggle = () => {
    if (!open) {
      const ids = items.map((item) => item.id);
      setSeen(ids);
      store(seenKey, ids);
    }
    setOpen(!open);
  };

  return (
    <div className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        onClick={toggle}
        className="relative flex h-11 w-11 items-center justify-center rounded-[10px] hover:bg-soft"
      >
        <Icon name="bell" size={22} />
        {unread > 0 && (
          <span aria-hidden="true" className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-accent-on">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <Popover anchor={button} onClose={() => setOpen(false)} className="right-0 w-80 max-sm:fixed max-sm:inset-x-4 max-sm:top-32 max-sm:w-auto">
          <h2 className="px-3 pb-1 pt-2 text-lg font-semibold">Notifications</h2>
          {items.length === 0 ? (
            <p className="px-3 pb-3 text-muted">You're all caught up.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      if (item.task) openTask({ task: item.task });
                      else navigate("/exams");
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-page"
                  >
                    <span className="block break-words font-semibold">{item.title}</span>
                    <span className={`block text-sm ${item.late ? "text-danger-ink" : "text-muted"}`}>{item.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Popover>
      )}
    </div>
  );
}
