import { ArrowRight, Briefcase, CheckCircle2, FilePlus2, Inbox, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { getEmployerStats, listApplicants, listMyJobs } from "../../api/employer.js";
import Button from "../../components/ui/Button.jsx";
import { Badge, TypeBadge } from "../../components/ui/Badge.jsx";
import { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useFetch } from "../../hooks/useFetch.js";
import { JOB_APPLICATION_META, TYPE_META, greeting, initials, timeAgo } from "../../lib/format.js";

export default function EmployerHome() {
  const { user } = useAuth();
  const { data, error, reload } = useFetch(async () => {
    const [stats, newest, jobs] = await Promise.all([getEmployerStats(), listApplicants({ limit: 5 }), listMyJobs()]);
    return { stats, applications: newest.items, jobs };
  }, []);
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <section className="keep-light relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-700 via-navy-800 to-navy-950 px-8 py-10 shadow-[0_24px_48px_-24px_rgb(13_23_58/0.7)] md:px-12">
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:34px_34px]" />
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full bg-navy-400/30 blur-3xl" />
        <div className="relative max-w-xl">
          <p className="text-sm font-medium text-navy-200">{greeting()}, {user.name.split(" ")[0]}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-white sm:text-[44px]">Hire students who are ready to start</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-navy-100">
            {stats && stats.newApplications > 0 ? `${stats.newApplications} new ${stats.newApplications === 1 ? "application is" : "applications are"} waiting for you.` : "Post a job, and applications will arrive here for you to review."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/employer/jobs/new" size="lg" variant="inverse" icon={FilePlus2}>Post a job</Button>
            <Button to="/employer/applications" size="lg" variant="ghost" className="!text-white hover:!bg-white/10">Review applications</Button>
          </div>
        </div>
      </section>
      <ErrorNotice message={error} onRetry={reload} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat to="/employer/jobs" icon={Briefcase} tone="bg-navy-50 text-navy-700" label="Live job listings" value={stats?.activeJobs} />
        <Stat to="/employer/applications" icon={Users} tone="bg-emerald-50 text-emerald-700" label="Applications received" value={stats?.totalApplications} />
        <Stat to="/employer/applications?status=SUBMITTED" icon={Inbox} tone="bg-amber-50 text-amber-700" label="Waiting for review" value={stats?.newApplications} />
        <Stat to="/employer/applications?status=HIRED" icon={CheckCircle2} tone="bg-rose-50 text-rose-700" label="Students hired" value={stats?.hired} />
      </div>

      <Section title="Latest applications" subtitle="The newest people who applied to your jobs." to="/employer/applications" link="View all">
        {!data && [1, 2, 3].map((n) => <li key={n} className="px-6 py-4"><Skeleton className="h-12 w-full" /></li>)}
        {data && data.applications.length === 0 && <li className="px-6 py-10 text-center text-sm text-slate-500">No applications yet. Once a student applies, you will see them here.</li>}
        {data?.applications.map((item) => (
          <li key={item.id} className="flex items-center gap-4 px-6 py-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">{initials(item.applicant.name)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{item.applicant.name}</p>
              <p className="truncate text-[13px] text-slate-500">Applied for {item.opportunity.title}, {timeAgo(item.createdAt)}</p>
            </div>
            <Badge className={JOB_APPLICATION_META[item.status].badge}>{JOB_APPLICATION_META[item.status].label}</Badge>
            <Button size="sm" variant="secondary" to={`/employer/applications?jobId=${item.opportunity.id}`}>Review</Button>
          </li>
        ))}
      </Section>

      <Section title="Your job listings" subtitle="Edit a listing or close it once the position is filled." to="/employer/jobs" link="Manage listings">
        {!data && [1, 2].map((n) => <li key={n} className="px-6 py-4"><Skeleton className="h-12 w-full" /></li>)}
        {data && data.jobs.length === 0 && (
          <li className="px-6 py-10 text-center text-sm text-slate-500">
            You have not posted anything yet. <Link to="/employer/jobs/new" className="font-medium text-navy-700 underline underline-offset-2">Post your first job</Link>.
          </li>
        )}
        {data?.jobs.slice(0, 5).map((job) => (
          <li key={job.id} className="flex items-center gap-4 px-6 py-3.5">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md font-display text-lg font-semibold ${TYPE_META[job.type].tile}`}>{job.title.charAt(0).toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{job.title}</p>
              <p className="truncate text-[13px] text-slate-500">{job.applicantCount} {job.applicantCount === 1 ? "applicant" : "applicants"}{job.newApplicantCount > 0 ? `, ${job.newApplicantCount} new` : ""}</p>
            </div>
            <span className="hidden sm:block"><TypeBadge type={job.type} /></span>
            <StatusBadge status={job.status} />
          </li>
        ))}
      </Section>

      <section className="card-shadow border bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900">Hiring pipeline</h2>
        <p className="text-[13px] text-slate-500">Where every application you received stands right now.</p>
        <ol className="mt-5 grid gap-3 sm:grid-cols-4">
          {[
            ["Received", stats?.totalApplications, "bg-sky-50 text-sky-800"],
            ["Waiting for review", stats?.newApplications, "bg-amber-50 text-amber-800"],
            ["Shortlisted", stats?.shortlisted, "bg-violet-50 text-violet-800"],
            ["Hired", stats?.hired, "bg-emerald-50 text-emerald-800"],
          ].map(([label, value, tone]) => (
            <li key={label} className={`rounded-lg px-4 py-4 ${tone}`}>
              <p className="font-display text-3xl font-semibold leading-none">{value ?? "–"}</p>
              <p className="mt-2 text-[13px] font-medium">{label}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export function StatusBadge({ status }) {
  const meta = { PUBLISHED: ["Live", "bg-emerald-50 text-emerald-800 ring-emerald-200"], DRAFT: ["Draft", "bg-slate-100 text-slate-700 ring-slate-200"], ARCHIVED: ["Closed", "bg-rose-50 text-rose-800 ring-rose-200"] }[status];
  return <Badge className={meta[1]}>{meta[0]}</Badge>;
}

function Stat({ to, icon: Icon, tone, label, value }) {
  return (
    <Link to={to} className="card-shadow group flex items-center gap-4 border bg-white p-5 transition hover:-translate-y-0.5">
      <span className={`flex h-14 w-14 items-center justify-center rounded-xl ${tone}`}><Icon className="h-6 w-6" /></span>
      <div>
        <p className="font-display text-[32px] font-semibold leading-none tracking-tight text-slate-900">{value ?? "–"}</p>
        <p className="mt-2 text-[13px] font-medium text-slate-500">{label}</p>
      </div>
    </Link>
  );
}

function Section({ title, subtitle, to, link, children }) {
  return (
    <section className="card-shadow overflow-hidden border bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">{title}</h2>
          <p className="text-[13px] text-slate-500">{subtitle}</p>
        </div>
        <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline">{link} <ArrowRight className="h-4 w-4" /></Link>
      </div>
      <ul className="divide-y divide-slate-100">{children}</ul>
    </section>
  );
}