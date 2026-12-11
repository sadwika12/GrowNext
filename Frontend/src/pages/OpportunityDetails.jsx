import { ArrowLeft, Building2, CalendarDays, CheckCircle2, ExternalLink, Flag, KanbanSquare, MapPin, Wifi } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage, getFieldErrors } from "../api/client.js";
import { createApplication } from "../api/applications.js";
import { getOpportunity, reportOpportunity } from "../api/opportunities.js";
import DeadlineRing from "../components/DeadlineRing.jsx";
import SaveButton from "../components/SaveButton.jsx";
import { Badge, TypeBadge } from "../components/ui/Badge.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { Field, Input, Select, Textarea } from "../components/ui/Field.jsx";
import Modal from "../components/ui/Modal.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { getProfile } from "../api/profile.js";
import ResumeField from "../components/ResumeField.jsx";
import { applyToJob } from "../api/jobApplications.js";
import { useToast } from "../context/ToastContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { JOB_APPLICATION_META, APPLICATION_META, REPORT_REASONS, TYPE_META, deadlineInfo, formatDate } from "../lib/format.js";

export default function OpportunityDetails() {
  const { id } = useParams();
  const toast = useToast();
  const { data, loading, error, setData, reload } = useFetch(async () => {
    const [opportunity, profile] = await Promise.all([getOpportunity(id), getProfile().catch(() => null)]);
    return { opportunity, mySkills: profile?.skills ?? [] };
  }, [id]);

  const [tracking, setTracking] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);

  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackLink />
        <EmptyState title="This listing is not available" action={<Button to="/opportunities" variant="secondary">Back to opportunities</Button>}>
          {error} It may have been removed or closed.
        </EmptyState>
      </div>
    );
  }
  if (!data) return <DetailsSkeleton />;

  const { opportunity, mySkills } = data;
  const meta = TYPE_META[opportunity.type];
  const info = deadlineInfo(opportunity.deadline);
  const patch = (changes) => setData((current) => ({ ...current, opportunity: { ...current.opportunity, ...changes } }));

  async function handleTrack() {
    setTracking(true);
    try {
      await createApplication({ opportunityId: opportunity.id });
      patch({ applicationStatus: "PLANNED" });
      toast.success("Added to In progress in your tracker.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTracking(false);
    }
  }

  // Pressing Apply starts tracking the listing as "In progress"; the Tracker later asks if you finished.
  async function handleApply() {
    if (opportunity.applicationStatus) return;
    try {
      await createApplication({ opportunityId: opportunity.id });
      patch({ applicationStatus: "PLANNED" });
      toast.success("Added to In progress in your tracker.");
    } catch {
      /* the apply page still opens; tracking can be done by hand */
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <BackLink />
      <ErrorNotice message={error} onRetry={reload} />

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_300px]">
        <article className={`card-shadow rounded-lg border border-l-4 border-slate-200 bg-white p-7 sm:p-9 ${meta.edge}`}>
          <TypeBadge type={opportunity.type} />
          <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-slate-900">{opportunity.title}</h1>
          <p className="mt-2 flex items-center gap-2 text-[17px] text-slate-600">
            <Building2 className="h-4 w-4 text-slate-400" />
            {opportunity.organization}
          </p>

          <dl className="mt-6 grid gap-x-6 gap-y-4 border-y border-slate-100 py-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Location</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-900">
                {opportunity.isRemote ? <Wifi className="h-4 w-4 text-slate-400" /> : <MapPin className="h-4 w-4 text-slate-400" />}
                {opportunity.isRemote ? "Remote" : opportunity.location || "Not listed"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Deadline</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-900">
                <CalendarDays className="h-4 w-4 text-slate-400" />
                {formatDate(opportunity.deadline)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Posted</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{formatDate(opportunity.publishedAt ?? opportunity.createdAt)}</dd>
            </div>
            {opportunity.salary && (
              <div>
                <dt className="text-slate-500">Pay</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{opportunity.salary}</dd>
              </div>
            )}
          </dl>

          <h2 className="mt-7 font-display text-lg font-semibold text-slate-900">About this opportunity</h2>
          <p className="mt-2 whitespace-pre-line leading-[1.7] text-slate-700">{opportunity.description}</p>

          <h2 className="mt-8 font-display text-lg font-semibold text-slate-900">Skills needed</h2>
          {opportunity.skills.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No specific skills listed.</p>
          ) : (
            <>
              <div className="mt-3 flex flex-wrap gap-2">
                {opportunity.skills.map((skill) => {
                  const have = mySkills.includes(skill);
                  return (
                    <span key={skill} className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm ring-1 ring-inset ${have ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-50 text-slate-700 ring-slate-200"}`}>
                      {have && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {skill}
                    </span>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[13px] text-slate-500">
                {mySkills.length ? "Skills you have listed are ticked." : <>Add your skills in your <Link to="/profile" className="font-medium text-navy-700 underline underline-offset-2">profile</Link> to see which ones you already have.</>}
              </p>
            </>
          )}

          {opportunity.sources.length > 0 && (
            <>
              <h2 className="mt-8 font-display text-lg font-semibold text-slate-900">Found on</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {opportunity.sources.map((source) => (
                  <li key={source.id}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-navy-700 hover:underline">
                      {source.name}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-9 border-t border-slate-100 pt-5">
            <button onClick={() => setReportOpen(true)} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-rose-700">
              <Flag className="h-4 w-4" /> Report a problem with this listing
            </button>
          </div>
        </article>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="card-shadow space-y-5 rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-4">
              <DeadlineRing deadline={opportunity.deadline} size={64} />
              <div>
                <p className="font-display text-lg font-semibold leading-tight text-slate-900">{info.tone === "expired" ? "Closed" : info.tone === "none" ? "Open" : info.text}</p>
                <p className="text-sm text-slate-500">{opportunity.deadline ? `Closes ${formatDate(opportunity.deadline)}` : "No closing date listed"}</p>
              </div>
            </div>

            {opportunity.matchPercent !== null && (
              <div>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="text-slate-600">Skill match</span>
                  <span className="font-semibold text-slate-900">{opportunity.matchPercent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-navy-600 transition-all duration-700" style={{ width: `${opportunity.matchPercent}%` }} />
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {opportunity.acceptsApplications ? (
                opportunity.jobApplicationStatus ? (
                  <Link to="/my-applications" className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm transition hover:border-emerald-300">
                    <span className="flex items-center gap-2 font-medium text-emerald-900"><CheckCircle2 className="h-4 w-4" /> You applied</span>
                    <Badge className={JOB_APPLICATION_META[opportunity.jobApplicationStatus].badge}>{JOB_APPLICATION_META[opportunity.jobApplicationStatus].label}</Badge>
                  </Link>
                ) : info.tone === "expired" ? (
                  <p className="rounded-md bg-slate-100 px-3.5 py-3 text-sm text-slate-600">Applications for this job have closed.</p>
                ) : (
                  <Button onClick={() => setApplyOpen(true)} className="w-full">Apply now</Button>
                )
              ) : (
                opportunity.applyUrl && <Button href={opportunity.applyUrl} target="_blank" rel="noopener noreferrer" onClick={handleApply} icon={ExternalLink} className="w-full">Apply on the official page</Button>
              )}
              <div className="grid">
                <SaveButton variant="full" opportunityId={opportunity.id} saved={opportunity.isSaved} onChange={(next) => patch({ isSaved: next })} />
              </div>
              {opportunity.acceptsApplications ? null : opportunity.applicationStatus ? (
                <Link to="/applications" className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm transition hover:border-slate-300">
                  <span className="flex items-center gap-2 text-slate-700"><KanbanSquare className="h-4 w-4" /> In your tracker</span>
                  <Badge className={APPLICATION_META[opportunity.applicationStatus].badge}>{APPLICATION_META[opportunity.applicationStatus].label}</Badge>
                </Link>
              ) : (
                <Button variant="secondary" icon={KanbanSquare} loading={tracking} onClick={handleTrack} className="w-full">Track this application</Button>
              )}
            </div>
          </div>
        </aside>
      </div>

      <ApplyModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        opportunity={opportunity}
        onApplied={() => { setApplyOpen(false); patch({ jobApplicationStatus: "SUBMITTED" }); toast.success("Application sent. You can follow its status under My applications."); }}
      />
      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} opportunityId={opportunity.id} />
    </div>
  );
}

function ApplyModal({ open, onClose, opportunity, onApplied }) {
  const [coverNote, setCoverNote] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");

  // Start from the resume saved on the profile, if there is one.
  useEffect(() => {
    if (!open) return;
    getProfile().then(({ profile }) => setResumeUrl((current) => current || profile.resumeUrl || "")).catch(() => {});
  }, [open]);

  async function handleSend() {
    setSending(true);
    setErrors({});
    setFormError("");
    try {
      const body = { opportunityId: opportunity.id, coverNote };
      if (resumeUrl.trim()) body.resumeUrl = resumeUrl.trim();
      await applyToJob(body);
      setCoverNote("");
      setResumeUrl("");
      onApplied();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Apply to ${opportunity.organization}`} description={opportunity.title}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={sending} onClick={handleSend}>Send application</Button></>}>
      <div className="space-y-4">
        {formError && !Object.keys(errors).length && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{formError}</p>}
        <Field label="Why are you a good fit?" htmlFor="coverNote" error={errors.coverNote} hint="Two or three sentences about your skills or projects is enough.">
          <Textarea id="coverNote" value={coverNote} onChange={(event) => setCoverNote(event.target.value)} rows={6} maxLength={2000} placeholder="I have built..." />
        </Field>
        <Field label="Resume (optional)">
          <ResumeField value={resumeUrl} onChange={setResumeUrl} error={errors.resumeUrl} />
        </Field>
        <p className="text-[13px] text-slate-500">The employer also sees your name, email, college and skills from your profile.</p>
      </div>
    </Modal>
  );
}

function BackLink() {
  return (
    <Link to="/opportunities" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
      <ArrowLeft className="h-4 w-4" /> All opportunities
    </Link>
  );
}

function ReportModal({ open, onClose, opportunityId }) {
  const toast = useToast();
  const [reason, setReason] = useState("EXPIRED");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSend() {
    setSending(true);
    try {
      await reportOpportunity({ opportunityId, reason, details: details.trim() || undefined });
      toast.success("Report sent. An admin will review it.");
      setDetails("");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Report this listing"
      description="Tell us what is wrong and an admin will take a look."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={sending} onClick={handleSend}>Send report</Button></>}
    >
      <div className="space-y-4">
        <Field label="What is the problem?" htmlFor="reason">
          <Select id="reason" value={reason} onChange={(event) => setReason(event.target.value)}>
            {Object.entries(REPORT_REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field label="More details (optional)" htmlFor="details">
          <Textarea id="details" value={details} onChange={(event) => setDetails(event.target.value)} maxLength={1000} rows={4} placeholder="For example: the deadline passed last week." />
        </Field>
      </div>
    </Modal>
  );
}

function DetailsSkeleton() {
  return (
    <div className="mx-auto max-w-5xl">
      <Skeleton className="h-4 w-32" />
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="rounded-lg border border-slate-200 bg-white p-9">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="mt-5 h-8 w-3/4" />
          <Skeleton className="mt-3 h-5 w-1/3" />
          <Skeleton className="mt-10 h-4 w-full" />
          <Skeleton className="mt-3 h-4 w-full" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </div>
    </div>
  );
}