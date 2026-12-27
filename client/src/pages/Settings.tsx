import { useState, type FormEvent } from "react";
import { changePassword } from "../api/auth";
import { toApiError } from "../api/client";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import { useAuthStore } from "../store/authStore";
import { useNoticeStore } from "../store/noticeStore";
import type { Theme } from "../types/user";

const themes: { value: Theme; label: string }[] = [
  { value: "system", label: "Match my device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const section = "rounded-[14px] bg-card p-5 sm:p-6";

function ProfileSection() {
  const user = useAuthStore((s) => s.user);
  const saveName = useAuthStore((s) => s.saveName);
  const showNotice = useNoticeStore((s) => s.show);
  const [name, setName] = useState(user?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await saveName(name);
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
          <Field label="New password" error={errors.newPassword} hint="At least 8 characters">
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
        <ThemeSection />
        <PasswordSection />
      </div>
    </>
  );
}
