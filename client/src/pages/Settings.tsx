import { useEffect, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { changePassword, getBackup } from "../api/auth";
import { toApiError } from "../api/client";
import { ClassesSection, ProjectsSection, SubjectsSection } from "../components/ManageLists";
import ShortcutList from "../components/ShortcutList";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import { toDay } from "../lib/dates";
import { canNotify, notificationsOn, setNotifications } from "../lib/notify";
import { setShortcuts, shortcutsOn } from "../lib/shortcuts";
import { useAuthStore } from "../store/authStore";
import { useNoticeStore } from "../store/noticeStore";
import { useUiStore } from "../store/uiStore";
import type { Theme } from "../types/user";

const themes: { value: Theme; label: string }[] = [
  { value: "system", label: "Match my device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const section = "rounded-[14px] bg-card p-5 sm:p-6";

function ProfileSection() {
  const user = useAuthStore((s) => s.user);
  const saveProfile = useAuthStore((s) => s.saveProfile);
  const showNotice = useNoticeStore((s) => s.show);
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await saveProfile({ name });
      showNotice("Name saved");
    } catch (err) {
      const { message, fields } = toApiError(err);
      setError(fields.name ?? message);
    }
    setBusy(false);
  };

  return (
    <section className={section}>
      <h2 className="text-lg font-semibold">Profile</h2>
      <p className="mb-4 mt-1 break-words text-muted">Signed in as {user?.email}</p>
      <form onSubmit={handleSubmit} noValidate className="flex max-w-md flex-col items-start gap-4">
        <div className="w-full">
          <Field label="Name" error={error}>
            {(control) => <input {...control} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
        </div>
        <Button type="submit" variant="secondary" disabled={busy || name === user?.name}>
          Save name
        </Button>
      </form>
    </section>
  );
}

function ThemeSection() {
  const theme = useAuthStore((s) => s.user?.theme);
  const saveTheme = useAuthStore((s) => s.saveTheme);

  return (
    <section className={section}>
      <fieldset>
        <legend className="mb-2 text-lg font-semibold">Theme</legend>
        {themes.map((t) => (
          <label key={t.value} className="flex min-h-11 w-fit cursor-pointer items-center gap-3 pr-4">
            <input type="radio" name="theme" checked={theme === t.value} onChange={() => void saveTheme(t.value)} className="h-5 w-5 accent-accent" />
            {t.label}
          </label>
        ))}
      </fieldset>
    </section>
  );
}

function TimerSection() {
  const user = useAuthStore((s) => s.user);
  const saveProfile = useAuthStore((s) => s.saveProfile);
  const showNotice = useNoticeStore((s) => s.show);
  const [values, setValues] = useState({
    focusMinutes: String(user?.focusMinutes ?? 25),
    shortBreakMinutes: String(user?.shortBreakMinutes ?? 5),
    longBreakMinutes: String(user?.longBreakMinutes ?? 15),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const inputs = [
    { key: "focusMinutes", label: "Focus" },
    { key: "shortBreakMinutes", label: "Short break" },
    { key: "longBreakMinutes", label: "Long break" },
  ] as const;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await saveProfile({
        focusMinutes: Number(values.focusMinutes),
        shortBreakMinutes: Number(values.shortBreakMinutes),
        longBreakMinutes: Number(values.longBreakMinutes),
      });
      showNotice("Timer lengths saved");
    } catch (err) {
      const { message, fields } = toApiError(err);
      setErrors(fields);
      if (Object.keys(fields).length === 0) showNotice(message);
    }
    setBusy(false);
  };

  return (
    <section className={section}>
      <h2 className="text-lg font-semibold">Focus timer</h2>
      <p className="mb-4 mt-1 text-muted">In minutes. A timer that is already running keeps its length.</p>
      <form onSubmit={handleSubmit} noValidate className="flex max-w-md flex-col items-start gap-4">
        <div className="grid w-full gap-4 sm:grid-cols-3">
          {inputs.map(({ key, label }) => (
            <Field key={key} label={label} error={errors[key]}>
              {(control) => <input {...control} type="number" inputMode="numeric" min={1} value={values[key]} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />}
            </Field>
          ))}
        </div>
        <Button type="submit" variant="secondary" disabled={busy}>
          Save lengths
        </Button>
      </form>
    </section>
  );
}

function NotificationsSection() {
  const [on, setOn] = useState(notificationsOn);
  const [blocked, setBlocked] = useState(false);

  const toggle = async () => {
    const next = await setNotifications(!on);
    setBlocked(!on && !next);
    setOn(next);
  };

  return (
    <section className={section}>
      <h2 className="text-lg font-semibold">Notifications</h2>
      <p className="mb-3 mt-1 text-muted">Reminders always appear under the bell. Your browser can also show them while Study Planner is open in a tab.</p>
      {canNotify() ? (
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 pr-4">
          <input type="checkbox" checked={on} onChange={() => void toggle()} className="h-5 w-5 accent-accent" />
          Show browser notifications on this device
        </label>
      ) : (
        <p>This browser can't show notifications.</p>
      )}
      {blocked && (
        <p role="alert" className="mt-1 text-danger-ink">
          Your browser is blocking notifications. Allow them for this site in the browser's settings, then try again.
        </p>
      )}
    </section>
  );
}

function ShortcutsSection() {
  const [on, setOn] = useState(shortcutsOn);

  return (
    <section className={section}>
      <h2 className="mb-2 text-lg font-semibold">Keyboard shortcuts</h2>
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 pr-4">
        <input
          type="checkbox"
          checked={on}
          onChange={() => {
            setShortcuts(!on);
            setOn(!on);
          }}
          className="h-5 w-5 accent-accent"
        />
        Use keyboard shortcuts on this device
      </label>
      {on && (
        <div className="mt-1 max-w-md">
          <ShortcutList />
        </div>
      )}
    </section>
  );
}

function TourSection() {
  const setTour = useUiStore((s) => s.setTour);

  return (
    <section className={section}>
      <h2 className="text-lg font-semibold">Tour</h2>
      <p className="mb-4 mt-1 text-muted">A quick look at the main parts of Study Planner. It takes about a minute.</p>
      <Button variant="secondary" onClick={() => setTour(true)}>
        Take the tour
      </Button>
    </section>
  );
}

function BackupSection() {
  const showNotice = useNoticeStore((s) => s.show);
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await getBackup());
      const link = document.createElement("a");
      link.href = url;
      link.download = `study-planner-${toDay(Date.now())}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (error) {
      showNotice(toApiError(error).message);
    }
    setBusy(false);
  };

  return (
    <section className={section}>
      <h2 className="text-lg font-semibold">Backup</h2>
      <p className="mb-4 mt-1 max-w-prose text-muted">
        Download a copy of your tasks, notes, calendar, classes, exams, study time, subjects and projects as a JSON file. Study Planner can't load the file back in yet.
      </p>
      <Button variant="secondary" disabled={busy} onClick={() => void download()}>
        {busy ? "Preparing…" : "Download a copy"}
      </Button>
    </section>
  );
}

function PasswordSection() {
  const showNotice = useNoticeStore((s) => s.show);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFailure("");
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      showNotice("Password changed. Other devices have been signed out.");
    } catch (err) {
      const { message, fields } = toApiError(err);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFailure(message);
    }
    setBusy(false);
  };

  return (
    <section className={section}>
      <h2 className="mb-4 text-lg font-semibold">Password</h2>
      <form onSubmit={handleSubmit} noValidate className="flex max-w-md flex-col items-start gap-4">
        <div className="flex w-full flex-col gap-4">
          <Field label="Current password" error={errors.currentPassword}>
            {(control) => <input {...control} type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />}
          </Field>
          <Field label="New password" error={errors.newPassword} hint="At least 8 characters, with both letters and numbers">
            {(control) => <input {...control} type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />}
          </Field>
        </div>
        {failure && (
          <p role="alert" className="text-danger-ink">
            {failure}
          </p>
        )}
        <Button type="submit" variant="secondary" disabled={busy}>
          Change password
        </Button>
      </form>
    </section>
  );
}

export default function Settings() {
  const logout = useAuthStore((s) => s.logout);
  const showNotice = useNoticeStore((s) => s.show);

  const { hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      showNotice(toApiError(error).message);
    }
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-bold leading-tight">Settings</h1>
        <Button variant="secondary" onClick={handleLogout}>
          Sign out
        </Button>
      </header>
      <div className="mt-6 flex flex-col gap-4">
        <ProfileSection />
        <SubjectsSection />
        <ClassesSection />
        <ProjectsSection />
        <TimerSection />
        <NotificationsSection />
        <ThemeSection />
        <ShortcutsSection />
        <TourSection />
        <PasswordSection />
        <BackupSection />
      </div>
    </>
  );
}
