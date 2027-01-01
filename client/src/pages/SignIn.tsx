import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "../api/client";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import PasswordInput from "../components/ui/PasswordInput";
import { useAuthStore } from "../store/authStore";

const sampleDay = [
  { at: "8:00", title: "Vocabulary", subject: "English" },
  { at: "10:30", title: "Lab report", subject: "Physics" },
  { at: "13:00", title: "Lecture", subject: "Maths" },
  { at: "16:00", title: "Essay reading", subject: "History" },
];

export default function SignIn({ mode }: { mode: "login" | "register" }) {
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const creating = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFailure("");
    try {
      if (creating) await register({ name, email, password });
      else await login({ email, password });
    } catch (error) {
      const { message, fields } = toApiError(error);
      setErrors(fields);
      // The fields show their own messages, so don't say it twice.
      if (Object.keys(fields).length === 0) setFailure(message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh bg-card">
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <form onSubmit={handleSubmit} noValidate className="flex w-full max-w-[380px] flex-col gap-[18px]">
          <p className="text-[22px] font-bold text-accent">Study Planner</p>
          <div className="mt-4">
            <h1 className="text-[32px] font-bold leading-tight">{creating ? "Create your account" : "Welcome back"}</h1>
            <p className="mt-1.5 text-muted">{creating ? "Your tasks stay private to you." : "Sign in to pick up where you left off."}</p>
          </div>
          {creating && (
            <Field label="Name" error={errors.name}>
              {(control) => <input {...control} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
          )}
          <Field label="Email" error={errors.email}>
            {(control) => <input {...control} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />}
          </Field>
          <Field label="Password" error={errors.password} hint={creating ? "At least 8 characters, with both letters and numbers" : undefined}>
            {(control) => <PasswordInput {...control} autoComplete={creating ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {failure && (
            <p role="alert" className="text-danger-ink">
              {failure}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {creating ? (busy ? "Creating account…" : "Create account") : busy ? "Signing in…" : "Sign in"}
          </Button>
          <Link to={creating ? "/login" : "/register"} className="flex min-h-11 items-center justify-center font-semibold text-soft-ink hover:underline">
            {creating ? "I already have an account" : "Create an account"}
          </Link>
        </form>
      </main>

      <aside aria-hidden="true" className="hidden flex-1 items-center justify-center bg-soft p-12 text-soft-ink lg:flex">
        <div className="flex w-full max-w-[400px] flex-col gap-3">
          <p className="mb-2 text-[26px] font-bold leading-tight">Know what to study next.</p>
          {sampleDay.map((item) => (
            <div key={item.at} className="flex items-center gap-3.5 rounded-xl bg-card px-[18px] py-4 text-ink">
              <span className="w-12 text-sm text-muted">{item.at}</span>
              <span className="grow font-semibold">{item.title}</span>
              <span className="text-sm text-muted">{item.subject}</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
