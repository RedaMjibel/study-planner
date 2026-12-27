import { useEffect } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import Button from "./components/ui/Button";
import Notice from "./components/ui/Notice";
import Settings from "./pages/Settings";
import SignIn from "./pages/SignIn";
import Tasks from "./pages/Tasks";
import { useAuthStore } from "./store/authStore";

function SignedInOnly() {
  const signedIn = useAuthStore((s) => s.state === "signed-in");
  const location = useLocation();
  return signedIn ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

function GuestsOnly() {
  const signedIn = useAuthStore((s) => s.state === "signed-in");
  const from = (useLocation().state as { from?: string } | null)?.from;
  return signedIn ? <Navigate to={from ?? "/tasks"} replace /> : <Outlet />;
}

export default function App() {
  const state = useAuthStore((s) => s.state);
  const check = useAuthStore((s) => s.check);

  useEffect(() => {
    void check();
  }, [check]);

  if (state === "checking") {
    return (
      <p role="status" className="flex min-h-dvh items-center justify-center text-muted">
        Loading…
      </p>
    );
  }

  if (state === "unreachable") {
    return (
      <main role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-2xl font-bold">Can't reach the server</h1>
        <p className="mb-4 text-muted">Check that the server and MongoDB are running, then try again.</p>
        <Button onClick={() => void check()}>Try again</Button>
      </main>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestsOnly />}>
          <Route path="/login" element={<SignIn key="login" mode="login" />} />
          <Route path="/register" element={<SignIn key="register" mode="register" />} />
        </Route>
        <Route element={<SignedInOnly />}>
          <Route element={<AppLayout />}>
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/tasks" replace />} />
      </Routes>
      <Notice />
    </BrowserRouter>
  );
}
