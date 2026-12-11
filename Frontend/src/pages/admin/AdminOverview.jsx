import { ArrowRight, Flag, FolderPlus, Inbox, ListChecks, ShieldCheck, UserPlus, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { getStats, listReports, listSubmissionsForReview, listUsers } from "../../api/admin.js";
import Button from "../../components/ui/Button.jsx";
import { TypeBadge } from "../../components/ui/Badge.jsx";
import { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useFetch } from "../../hooks/useFetch.js";
import { REPORT_REASONS, TYPES, TYPE_META, greeting, timeAgo } from "../../lib/format.js";

export default function AdminOverview() {
  const { user } = useAuth();
  const { data, error, reload } = useFetch(async () => {
    const [stats, submissions, reports, users] = await Promise.all([
      getStats(),
      listSubmissionsForReview({ status: "PENDING", limit: 4 }),
      listReports({ status: "OPEN", limit: 4 }),
      listUsers({ limit: 4 }),
    ]);
    return { stats, submissions: submissions.items, reports: reports.items, users: users.items };
  }, []);

  const stats = data?.stats;
  const waiting = stats ? stats.pendingSubmissions + stats.openReports : 0;

  // One feed from the newest submissions, reports and sign-ups.
  const activity = data
    ? [
        ...data.submissions.map((item) => ({ key: `s${item.id}`, icon: Inbox, tone: "bg-amber-100 text-amber-700", title: "New submission", text: item.title, at: item.createdAt })),
        ...data.reports.map((item) => ({ key: `r${item.id}`, icon: Flag, tone: "bg-rose-100 text-rose-700", title: "New report", text: item.opportunity.title, at: item.createdAt })),
        ...data.users.map((item) => ({ key: `u${item.id}`, icon: UserPlus, tone: "bg-navy-100 text-navy-700", title: "New user registered", text: item.email, at: item.createdAt })),
      ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6)
    : [];

  return (
    <div className="space-y-6">
      <section className="keep-light relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-700 via-navy-800 to-navy-950 px-8 py-8 shadow-[0_24px_48px_-24px_rgb(13_23_58/0.7)]">
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:34px_34px]" />
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-navy-400/30 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-navy-200">{greeting()}, {user.name.split(" ")[0]}</p>
            <h1 className="mt-1.5 font-display text-4xl font-semibold tracking-tight text-white">Admin dashboard</h1>
            <p className="mt-3 max-w-lg text-[15px] text-navy-100">
              {waiting > 0 ? `${waiting} ${waiting === 1 ? "item needs" : "items need"} your attention: ${stats.pendingSubmissions} to review and ${stats.openReports} reported.` : stats ? "Everything is reviewed. Nothing is waiting for you." : "Checking what is waiting for you."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button to="/admin/opportunities?new=1" size="lg" variant="inverse" icon={FolderPlus}>Add opportunity</Button>
            <Button to="/admin/submissions" size="lg" variant="ghost" className="!text-white hover:!bg-white/10">Review submissions</Button>
          </div>
        </div>
      </section>
      <ErrorNotice message={error} onRetry={reload} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat to="/admin/opportunities" icon={ListChecks} tone="bg-navy-50 text-navy-700" label="Published listings" value={stats?.publishedOpportunities} note={stats ? `${stats.applications} applications tracked` : ""} />
        <Stat to="/admin/submissions" icon={Inbox} tone="bg-emerald-50 text-emerald-700" label="Submissions waiting" value={stats?.pendingSubmissions} note={stats && stats.pendingSubmissions > 0 ? "Needs a decision" : "All reviewed"} urgent={stats?.pendingSubmissions > 0} />
        <Stat to="/admin/users" icon={Users} tone="bg-amber-50 text-amber-700" label="Registered users" value={stats?.users} note="Students, employers and admins" />
        <Stat to="/admin/reports" icon={Flag} tone="bg-rose-50 text-rose-700" label="Open reports" value={stats?.openReports} note={stats && stats.openReports > 0 ? "Listings flagged by students" : "Nothing flagged"} urgent={stats?.openReports > 0} />
      </div>

      <div className="space-y-6">
        <div className="space-y-6">
          <Panel title="Pending reviews" to="/admin/submissions" linkLabel="View all">
            {!data && <Rows />}
            {data && data.submissions.length === 0 && <Clear text="No submissions are waiting." />}
            {data?.submissions.map((item) => (
              <li key={item.id} className="flex items-center gap-4 px-6 py-3.5">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md font-display text-lg font-semibold ${TYPE_META[item.type].tile}`}>{item.organization.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{item.title}</p>
                  <p className="truncate text-[13px] text-slate-500">Submitted by {item.submittedBy.name}, {timeAgo(item.createdAt)}</p>
                </div>
                <span className="hidden sm:block"><TypeBadge type={item.type} /></span>
                <Button size="sm" to="/admin/submissions">Review</Button>
              </li>
            ))}
          </Panel>

          <Panel title="Open reports" to="/admin/reports" linkLabel="View all">
            {!data && <Rows />}
            {data && data.reports.length === 0 && <Clear text="No open reports." />}
            {data?.reports.map((report) => (
              <li key={report.id} className="flex items-center gap-4 px-6 py-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-700"><Flag className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{report.opportunity.title}</p>
                  <p className="truncate text-[13px] text-slate-500">{REPORT_REASONS[report.reason]}, reported by {report.reporter.name}</p>
                </div>
                <span className="hidden text-[13px] text-slate-400 sm:block">{timeAgo(report.createdAt)}</span>
                <Button size="sm" variant="secondary" to="/admin/reports">Open</Button>
              </li>
            ))}
          </Panel>

          <section className="card-shadow border bg-white p-5">
            <h2 className="font-display text-base font-semibold text-slate-900">Published by type</h2>
            <ul className="mt-4 divide-y divide-slate-100">
              {TYPES.map((type) => {
                const Icon = TYPE_META[type].icon;
                const count = stats ? stats.publishedByType[type] ?? 0 : 0;
                const total = stats ? Object.values(stats.publishedByType).reduce((sum, n) => sum + n, 0) || 1 : 1;
                return (
                  <li key={type} className="flex items-center gap-4 py-3 text-sm">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${TYPE_META[type].tile}`}><Icon className="h-[18px] w-[18px]" /></span>
                    <span className="w-32 shrink-0 font-medium text-slate-800">{TYPE_META[type].plural}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-navy-600 transition-all duration-700" style={{ width: `${(count / total) * 100}%` }} /></span>
                    <span className="w-8 shrink-0 text-right font-semibold text-slate-900">{stats ? count : "–"}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card-shadow border bg-white p-5">
            <h2 className="font-display text-base font-semibold text-slate-900">Quick actions</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Quick to="/admin/opportunities?new=1" icon={FolderPlus} label="Add opportunity" tone="bg-navy-50 text-navy-800 hover:border-navy-300" />
              <Quick to="/admin/submissions" icon={Inbox} label="Review submissions" tone="bg-emerald-50 text-emerald-800 hover:border-emerald-300" />
              <Quick to="/admin/reports" icon={Flag} label="View reports" tone="bg-rose-50 text-rose-800 hover:border-rose-300" />
              <Quick to="/admin/users" icon={Users} label="Manage users" tone="bg-amber-50 text-amber-800 hover:border-amber-300" />
            </div>
          </section>

          <section className="card-shadow border bg-white p-5">
            <h2 className="font-display text-base font-semibold text-slate-900">Recent activity</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {!data && [1, 2, 3].map((n) => <li key={n} className="py-3"><Skeleton className="h-10 w-full" /></li>)}
              {data && activity.length === 0 && <li className="py-6 text-sm text-slate-500">Nothing has happened yet.</li>}
              {activity.map(({ key, icon: Icon, tone, title, text, at }) => (
                <li key={key} className="flex items-center gap-3 py-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon className="h-[18px] w-[18px]" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{title}</p>
                    <p className="truncate text-[13px] text-slate-500">{text}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(at)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ to, icon: Icon, tone, label, value, note, urgent }) {
  return (
    <Link to={to} className={`card-shadow group flex items-center gap-4 border bg-white p-5 transition hover:-translate-y-0.5 ${urgent ? "border-amber-300" : "border-slate-200 hover:border-slate-300"}`}>
      <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0">
        <p className="font-display text-[32px] font-semibold leading-none tracking-tight text-slate-900">{value ?? "–"}</p>
        <p className="mt-1.5 text-[13px] font-medium text-slate-700">{label}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">{note}</p>
      </div>
    </Link>
  );
}

function Panel({ title, to, linkLabel, children }) {
  return (
    <section className="card-shadow overflow-hidden border bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <h2 className="font-display text-lg font-semibold text-slate-900">{title}</h2>
        <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline">{linkLabel} <ArrowRight className="h-4 w-4" /></Link>
      </div>
      <ul className="divide-y divide-slate-100">{children}</ul>
    </section>
  );
}

const Rows = () => [1, 2].map((n) => <li key={n} className="px-6 py-4"><Skeleton className="h-11 w-full" /></li>);

const Clear = ({ text }) => (
  <li className="flex items-center gap-3 px-6 py-6 text-sm text-slate-600"><ShieldCheck className="h-5 w-5 text-emerald-600" /> {text} You are all caught up.</li>
);

function Quick({ to, icon: Icon, label, tone }) {
  return (
    <Link to={to} className={`flex flex-col items-center gap-2 rounded-lg border border-transparent px-3 py-4 text-center text-[13px] font-semibold transition hover:-translate-y-0.5 ${tone}`}>
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
}