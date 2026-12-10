import { Briefcase, FilePlus2, Pencil, Users } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { closeJob, listMyJobs, updateJob } from "../../api/employer.js";
import { getErrorMessage } from "../../api/client.js";
import DeadlineSticker from "../../components/DeadlineSticker.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Button from "../../components/ui/Button.jsx";
import { TypeBadge } from "../../components/ui/Badge.jsx";
import EmptyState, { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import Modal from "../../components/ui/Modal.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useFetch } from "../../hooks/useFetch.js";
import { TYPE_META, timeAgo } from "../../lib/format.js";
import { StatusBadge } from "./EmployerHome.jsx";

const FILTERS = [["ALL", "All"], ["PUBLISHED", "Live"], ["DRAFT", "Drafts"], ["ARCHIVED", "Closed"]];

export default function EmployerJobs() {
  const toast = useToast();
  const [filter, setFilter] = useState("ALL");
  const [closing, setClosing] = useState(null);
  const { data, error, reload, setData } = useFetch(() => listMyJobs(), []);

  const jobs = data ? data.filter((job) => filter === "ALL" || job.status === filter) : [];
  const count = (key) => (data ? data.filter((job) => key === "ALL" || job.status === key).length : 0);

  async function setStatus(job, status, message) {
    try {
      await updateJob(job.id, { status });
      setData((list) => list.map((item) => (item.id === job.id ? { ...item, status } : item)));
      toast.success(message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function confirmClose() {
    const job = closing;
    setClosing(null);
    try {
      await closeJob(job.id);
      setData((list) => list.map((item) => (item.id === job.id ? { ...item, status: "ARCHIVED" } : item)));
      toast.success("Position closed. It no longer shows to students.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div>
      <PageHeader title="My job listings" description="Edit your listings, or close a position once it is filled." actions={<Button to="/employer/jobs/new" icon={FilePlus2}>Post a job</Button>} />
      <ErrorNotice message={error} onRetry={reload} />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button key={value} onClick={() => setFilter(value)} aria-pressed={filter === value}
            className={`inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition ${filter === value ? "bg-navy-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
            {label} · {count(value)}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {!data && [1, 2, 3].map((n) => <Skeleton key={n} className="h-24 w-full" />)}
        {data && jobs.length === 0 && (
          <EmptyState icon={Briefcase} title={filter === "ALL" ? "No jobs posted yet" : "Nothing here"} action={<Button to="/employer/jobs/new" icon={FilePlus2}>Post a job</Button>}>
            Listings you post go live straight away. Students can then apply, and their applications show up under Applications.
          </EmptyState>
        )}
        {jobs.map((job) => (
          <article key={job.id} className="card-shadow flex flex-wrap items-center gap-x-5 gap-y-3 border bg-white p-5">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md font-display text-lg font-semibold ${TYPE_META[job.type].tile}`}>{job.title.charAt(0).toUpperCase()}</span>
            <div className="min-w-0 flex-1 basis-64">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-semibold text-slate-900">{job.title}</h2>
                <StatusBadge status={job.status} />
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-500">
                <TypeBadge type={job.type} />
                <span>{job.isRemote ? "Remote" : job.location || "Location not listed"}</span>
                <span>Posted {timeAgo(job.publishedAt ?? job.createdAt)}</span>
                {job.status === "PUBLISHED" && job.deadline && <DeadlineSticker deadline={job.deadline} />}
              </p>
            </div>
            <Link to={`/employer/applications?jobId=${job.id}`} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2 text-sm text-slate-700 transition hover:bg-navy-50">
              <Users className="h-4 w-4 text-slate-500" />
              <span><span className="font-semibold text-slate-900">{job.applicantCount}</span> {job.applicantCount === 1 ? "applicant" : "applicants"}{job.newApplicantCount > 0 && <span className="ml-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">{job.newApplicantCount} new</span>}</span>
            </Link>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" icon={Pencil} to={`/employer/jobs/${job.id}/edit`}>Edit</Button>
              {job.status === "PUBLISHED" && <Button size="sm" variant="secondary" onClick={() => setClosing(job)} className="!text-rose-700">Close position</Button>}
              {job.status === "ARCHIVED" && <Button size="sm" onClick={() => setStatus(job, "PUBLISHED", "Reopened. Students can apply again.")}>Reopen</Button>}
              {job.status === "DRAFT" && <Button size="sm" onClick={() => setStatus(job, "PUBLISHED", "Published. Students can see it now.")}>Publish</Button>}
            </div>
          </article>
        ))}
      </div>

      <Modal open={!!closing} onClose={() => setClosing(null)} size="sm" title="Close this position?"
        footer={<><Button variant="secondary" onClick={() => setClosing(null)}>Keep open</Button><Button variant="danger" onClick={confirmClose}>Close position</Button></>}>
        <p className="text-sm text-slate-600"><span className="font-semibold">{closing?.title}</span> will stop showing to students. You keep every application, and you can reopen it later.</p>
      </Modal>
    </div>
  );
}