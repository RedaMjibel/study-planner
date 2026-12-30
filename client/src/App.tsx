import { lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import Button from "./components/ui/Button";
import Notice from "./components/ui/Notice";
import SignIn from "./pages/SignIn";
import { useAuthStore } from "./store/authStore";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Tasks = lazy(() => import("./pages/Tasks"));
const Board = lazy(() => import("./pages/Board"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Exams = lazy(() => import("./pages/Exams"));
const Focus = lazy(() => import("./pages/Focus"));
const Notes = lazy(() => import("./pages/Notes"));
const Statistics = lazy(() => import("./pages/Statistics"));
const Settings = lazy(() => import("./pages/Settings"));

function SignedInOnly() {
  const signedIn = useAuthStore((s) => s.state === "signed-in");
  const location = useLocation();
  return signedIn ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

function GuestsOnly() {
  const signedIn = useAuthStore((s) => s.state === "signed-in");
  const from = (useLocation().state as { from?: string } | null)?.from;
  return signedIn ? <Navigate to={from ?? "/"} replace /> : <Outlet />;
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
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/board" element={<Board />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/exams" element={<Exams />} />
            <Route path="/focus" element={<Focus />} />
            <Route path="/notes/:id?" element={<Notes />} />
            <Route path="/statistics" element={<Statistics />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Notice />
    </BrowserRouter>
  );
}
