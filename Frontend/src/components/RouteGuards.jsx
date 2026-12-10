import { ShieldAlert } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { homePath } from "../lib/routes.js";
import Button from "./ui/Button.jsx";
import EmptyState from "./ui/EmptyState.jsx";
import Spinner from "./ui/Spinner.jsx";

function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center text-slate-400">
      <Spinner className="h-6 w-6" />
    </div>
  );
}

// What the login page says when it sends you there, depending on where you were headed.
function loginReason(path) {
  if (path.startsWith("/opportunities")) return "Log in to browse opportunities.";
  if (path.startsWith("/submit")) return "Log in to submit an opportunity.";
  return "Log in to continue.";
}

// Pages that need an account. Everything is protected on the server too; this just gives a good experience.
export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSpinner />;
  if (!user) {
    const from = location.pathname + location.search;
    return <Navigate to="/login" replace state={{ from, reason: loginReason(location.pathname) }} />;
  }
  return <Outlet />;
}

// Student pages. Admins and employers each have their own area, so they are sent there.
export function StudentOnly() {
  const { user } = useAuth();
  if (user?.role === "ADMIN" || user?.role === "EMPLOYER") return <Navigate to={homePath(user)} replace />;
  return <Outlet />;
}

// Employer pages. Everyone else is sent to their own home.
export function EmployerOnly() {
  const { user } = useAuth();
  if (user?.role !== "EMPLOYER") return <Navigate to={homePath(user)} replace />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user } = useAuth();
  if (user?.role !== "ADMIN") {
    return (
      <EmptyState icon={ShieldAlert} title="Admins only" action={<Button to="/" variant="secondary">Back to home</Button>}>
        Your account does not have access to this area.
      </EmptyState>
    );
  }
  return <Outlet />;
}

// Login and register: signed-in people go straight to the app instead.
export function GuestOnly() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSpinner />;
  if (user) return <Navigate to={user.role === "STUDENT" || user.role === "CONTRIBUTOR" ? location.state?.from ?? homePath(user) : homePath(user)} replace />;
  return <Outlet />;
}