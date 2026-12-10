import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import { EmployerOnly, GuestOnly, RequireAdmin, RequireAuth, StudentOnly } from "./components/RouteGuards.jsx";
import AdminOpportunities from "./pages/admin/AdminOpportunities.jsx";
import AdminOverview from "./pages/admin/AdminOverview.jsx";
import AdminReports from "./pages/admin/AdminReports.jsx";
import AdminSubmissions from "./pages/admin/AdminSubmissions.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Discover from "./pages/Discover.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import NotFound from "./pages/NotFound.jsx";
import Notifications from "./pages/Notifications.jsx";
import OpportunityDetails from "./pages/OpportunityDetails.jsx";
import Profile from "./pages/Profile.jsx";
import Register from "./pages/Register.jsx";
import Submit from "./pages/Submit.jsx";
import Tracker from "./pages/Tracker.jsx";
import MyApplications from "./pages/MyApplications.jsx";
import Settings from "./pages/Settings.jsx";
import EmployerApplications from "./pages/employer/EmployerApplications.jsx";
import EmployerHome from "./pages/employer/EmployerHome.jsx";
import EmployerJobs from "./pages/employer/EmployerJobs.jsx";
import JobForm from "./pages/employer/JobForm.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Everything inside needs a login. The sidebar layout wraps all of it. */}
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route element={<StudentOnly />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/opportunities" element={<Discover />} />
            <Route path="/opportunities/:id" element={<OpportunityDetails />} />
            <Route path="/saved" element={<Navigate to="/applications" replace />} />
            <Route path="/applications" element={<Tracker />} />
            <Route path="/submit" element={<Submit />} />
            <Route path="/my-applications" element={<MyApplications />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="/employer" element={<EmployerOnly />}>
            <Route index element={<EmployerHome />} />
            <Route path="jobs" element={<EmployerJobs />} />
            <Route path="jobs/new" element={<JobForm />} />
            <Route path="jobs/:id/edit" element={<JobForm />} />
            <Route path="applications" element={<EmployerApplications />} />
          </Route>

          {/* Every signed-in role */}
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />

          <Route path="/admin" element={<RequireAdmin />}>
            <Route index element={<AdminOverview />} />
            <Route path="opportunities" element={<AdminOpportunities />} />
            <Route path="submissions" element={<AdminSubmissions />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}