import { ChevronDown, ExternalLink, Inbox, Mail } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { listApplicants, listMyJobs, reviewApplicant } from "../../api/employer.js";
import { getErrorMessage } from "../../api/client.js";
import PageHeader from "../../components/PageHeader.jsx";
import { Badge } from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import { Select } from "../../components/ui/Field.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useFetch } from "../../hooks/useFetch.js";
import { JOB_APPLICATION_META, formatDate, initials, timeAgo } from "../../lib/format.js";

const STATUS_FILTERS = [["", "All"], ["SUBMITTED", "New"], ["UNDER_REVIEW", "Under review"], ["SHORTLISTED", "Shortlisted"], ["HIRED", "Hired"], ["REJECTED", "Not selected"]];
const ACTIONS = [["UNDER_REVIEW", "Under review"], ["SHORTLISTED", "Shortlist"], ["HIRED", "Hire"], ["REJECTED", "Reject"]];

export default function EmployerApplications() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const jobId = params.get("jobId") ?? "";
  const status = params.get("status") ?? "";
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  const jobs = useFetch(() => listMyJobs(), []);
  const { data, loading, error, reload, setData } = useFetch(
    () => listApplicants({ page, limit: 10, jobId: jobId || undefined, status: status || undefined }),
    [page, jobId, status],
  );

  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    value ? next.set(name, value) : next.delete(name);
    setParams(next, { replace: true });
    setPage(1);
  }

  async function review(item, next) {
    if (item.status === next) return;
    const before = data;
    setData((current) => ({ ...current, items: current.items.map((row) => (row.id === item.id ? { ...row, status: next } : row)) }));
    try {
      await reviewApplicant(item.id, next);
      toast.success(`${item.applicant.name} marked as ${JOB_APPLICATION_META[next].label.toLowerCase()}. They have been notified.`);
    } catch (err) {
      setData(before);
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div>
      <PageHeader title="Applications" description="Everyone who applied to your jobs. Change a status and the student is notified." />
      <ErrorNotice message={error} onRetry={reload} />

      <div className="flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map(([value, label]) => (
          <button key={value} onClick={() => setFilter("status", value)} aria-pressed={status === value}
            className={`inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition ${status === value ? "bg-navy-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
            {label}
          </button>
        ))}
        <div className="w-full sm:ml-auto sm:w-64">
          <Select value={jobId} onChange={(event) => setFilter("jobId", event.target.value)} aria-label="Filter by job" className="!h-9 !rounded-full">
            <option value="">All jobs</option>
            {jobs.data?.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}
          </Select>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {!data && loading && [1, 2, 3].map((n) => <Skeleton key={n} className="h-20 w-full" />)}
        {data && data.items.length === 0 && (
          <EmptyState icon={Inbox} title="No applications here" action={<Button to="/employer/jobs" variant="secondary">View my listings</Button>}>
            {status || jobId ? "Nothing matches these filters." : "When students apply to your jobs, their applications will appear here."}
          </EmptyState>
        )}
        {data?.items.map((item) => {
          const open = openId === item.id;
          const { applicant } = item;
          const school = [applicant.profile?.college, applicant.profile?.branch].filter(Boolean).join(", ");
          return (
            <article key={item.id} className="card-shadow overflow-hidden border bg-white">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy-100 font-semibold text-navy-800">{initials(applicant.name)}</span>
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate font-semibold text-slate-900">{applicant.name}</p>
                  <p className="truncate text-[13px] text-slate-500">Applied for {item.opportunity.title}, {timeAgo(item.createdAt)}</p>
                </div>
                <Badge className={JOB_APPLICATION_META[item.status].badge}>{JOB_APPLICATION_META[item.status].label}</Badge>
                <button onClick={() => setOpenId(open ? null : item.id)} aria-expanded={open} className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline">
                  {open ? "Hide details" : "View details"} <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
                </button>
              </div>

              {open && (
                <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-5">
                  <div className="grid gap-6 md:grid-cols-[1fr_260px]">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Why they applied</h3>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{item.coverNote}</p>
                      {applicant.profile?.bio && (<><h3 className="mt-5 text-sm font-semibold text-slate-900">About them</h3><p className="mt-1.5 text-sm leading-relaxed text-slate-700">{applicant.profile.bio}</p></>)}
                    </div>
                    <dl className="space-y-3 text-sm">
                      <div><dt className="text-slate-500">Email</dt><dd><a href={`mailto:${applicant.email}`} className="inline-flex items-center gap-1.5 font-medium text-navy-700 hover:underline"><Mail className="h-3.5 w-3.5" />{applicant.email}</a></dd></div>
                      {school && <div><dt className="text-slate-500">College</dt><dd className="font-medium text-slate-900">{school}{applicant.profile?.graduationYear ? `, class of ${applicant.profile.graduationYear}` : ""}</dd></div>}
                      {item.resumeUrl && <div><dt className="text-slate-500">Resume</dt><dd><a href={item.resumeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-navy-700 hover:underline">Open resume <ExternalLink className="h-3.5 w-3.5" /></a></dd></div>}
                      <div><dt className="text-slate-500">Applied on</dt><dd className="font-medium text-slate-900">{formatDate(item.createdAt)}</dd></div>
                      {applicant.skills.length > 0 && (
                        <div><dt className="mb-1.5 text-slate-500">Skills</dt><dd className="flex flex-wrap gap-1.5">{applicant.skills.map((skill) => <span key={skill} className="rounded bg-white px-2 py-0.5 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">{skill}</span>)}</dd></div>
                      )}
                    </dl>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-3">
                <span className="mr-1 text-[13px] text-slate-500">Move to</span>
                {ACTIONS.map(([value, label]) => {
                  const active = item.status === value;
                  const reject = value === "REJECTED";
                  return (
                    <button key={value} onClick={() => review(item, value)} aria-pressed={active}
                      className={`h-8 rounded-full px-3.5 text-[13px] font-medium transition ${active ? (reject ? "bg-rose-600 text-white" : value === "HIRED" ? "bg-emerald-600 text-white" : "bg-navy-700 text-white") : `border bg-white hover:bg-slate-50 ${reject ? "border-rose-200 text-rose-700" : value === "HIRED" ? "border-emerald-200 text-emerald-700" : "border-slate-300 text-slate-700"}`}`}>
                      {label}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
      <Pagination meta={data?.meta} onChange={setPage} />
    </div>
  );
}