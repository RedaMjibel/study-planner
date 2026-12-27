import { NavLink, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";
import Icon, { type IconName } from "./ui/Icon";

// Board, Calendar, Focus, Notes and Statistics join this list as they are built.
const links: { to: string; label: string; icon: IconName }[] = [
  { to: "/tasks", label: "Tasks", icon: "tasks" },
  { to: "/settings", label: "Settings", icon: "settings" },
];

export default function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const saveTheme = useAuthStore((s) => s.saveTheme);
  const dark = useThemeStore((s) => s.dark);

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-card px-3.5 py-6 md:flex">
        <p className="px-3 text-[22px] font-bold text-accent">Study Planner</p>
        <nav aria-label="Main" className="flex grow flex-col gap-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-[10px] px-3 ${isActive ? "bg-soft font-bold text-soft-ink" : "font-medium hover:bg-page"}`
              }
            >
              <Icon name={link.icon} />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={() => saveTheme(dark ? "light" : "dark")} className="flex min-h-11 items-center gap-3 rounded-[10px] border border-line px-3 font-medium hover:bg-page">
          <Icon name={dark ? "sun" : "moon"} />
          {dark ? "Light theme" : "Dark theme"}
        </button>
        <p className="truncate px-3 text-sm text-muted">{user?.email}</p>
      </aside>

      <main className="min-w-0 grow px-4 pb-28 pt-6 md:px-8 md:pb-10 md:pt-8">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 grid grid-cols-2 border-t border-line bg-card px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:hidden">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `flex min-h-[52px] flex-col items-center justify-center gap-1 text-[13px] font-semibold ${isActive ? "text-soft-ink" : "text-muted"}`}
          >
            <Icon name={link.icon} size={22} />
            {link.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
