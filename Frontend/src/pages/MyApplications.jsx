import { Check, ClipboardCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { listMyJobApplications, withdrawJobApplication } from "../api/jobApplications.js";
import { getErrorMessage } from "../api/client.js";
import PageHeader from "../components/PageHeader.jsx";
import { Badge, TypeBadge } from "../components/ui/Badge.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../components/ui/EmptyState.jsx";
import Modal from "../components/ui/Modal.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { JOB_APPLICATION_META, JOB_APPLICATION_STEPS, TYPE_META, timeAgo } from "../lib/format.js";

export default function MyApplications() {
  const toast = useToast();
  const { data, error, reload, setData } = useFetch(() => listMyJobApplications(), []);
  const [withdrawing, setWithdrawing] = useState(null);

  async function confirmWithdraw() {
    const item = withdrawing;
    setWithdrawing(null);
    try {
      await withdrawJobApplication(item.id);
      setData((list) => list.filter((row) => row.id !== item.id));
      toast.success("Application withdrawn.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div>
      <PageHeader title="My applications" description="Jobs you applied to on OpportunityHub, and where each one stands." />
      <ErrorNotice message={error} onRetry={reload} />

      <div className="space-y-4">
        {!data && [1, 2].map((n) => <Skeleton key={n} className="h-36 w-full" />)}
        {data && data.length === 0 && (
          <EmptyState icon={ClipboardCheck} title="You have not applied to anything here yet" action={<Button to="/opportunities">Browse opportunities</Button>}>
            Jobs posted by employers have an Apply now button. Your applications and their status show up on this page.
          </EmptyState>
        )}
        {data?.map((item) => {
          const { opportunity } = item;
          const rejected = item.status === "REJECTED";
          const reached = JOB_APPLICATION_STEPS.indexOf(item.status);
          const canWithdraw = item.status === "SUBMITTED" || item.status === "UNDER_REVIEW";
          return (
            <article key={item.id} className="card-shadow border bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start gap-4">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md font-display text-lg font-semibold ${TYPE_META[opportunity.type].tile}`}>{opportunity.organization.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1 basis-56">
                  <Link to={`/opportunities/${opportunity.id}`} className="font-semibold text-slate-900 hover:text-navy-700 hover:underline">{opportunity.title}</Link>
                  <p className="text-[13px] text-slate-500">{opportunity.organization} · {opportunity.isRemote ? "Remote" : opportunity.location || "Location not listed"}</p>
                  <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-500"><TypeBadge type={opportunity.type} /> Applied {timeAgo(item.createdAt)}</p>
                </div>
                <Badge className={JOB_APPLICATION_META[item.status].badge}>{JOB_APPLICATION_META[item.status].label}</Badge>
              </div>

              <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Application progress">
                {JOB_APPLICATION_STEPS.map((step, index) => {
                  const done = !rejected && index <= reached;
                  return (
                    <li key={step}>
                      <div className={`h-1.5 rounded-full ${done ? (step === "HIRED" ? "bg-emerald-500" : "bg-navy-600") : rejected && index === 0 ? "bg-rose-400" : "bg-slate-200"}`} />
                      <p className={`mt-2 flex items-center gap-1 text-xs ${done ? "font-semibold text-slate-900" : "text-slate-400"}`}>
                        {done && <Check className="h-3 w-3" />}{JOB_APPLICATION_META[step].label}
                      </p>
                    </li>
                  );
                })}
              </ol>
              {rejected && <p className="mt-3 text-[13px] text-rose-700">The employer decided not to take this application forward. Keep applying, you only need one yes.</p>}

              {canWithdraw && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <button onClick={() => setWithdrawing(item)} className="text-[13px] font-medium text-slate-500 hover:text-rose-700">Withdraw application</button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <Modal open={!!withdrawing} onClose={() => setWithdrawing(null)} size="sm" title="Withdraw this application?"
        footer={<><Button variant="secondary" onClick={() => setWithdrawing(null)}>Keep it</Button><Button variant="danger" onClick={confirmWithdraw}>Withdraw</Button></>}>
        <p className="text-sm text-slate-600">Your application for <span className="font-semibold">{withdrawing?.opportunity.title}</span> will be removed. You can apply again later if it is still open.</p>
      </Modal>
    </div>
  );
}