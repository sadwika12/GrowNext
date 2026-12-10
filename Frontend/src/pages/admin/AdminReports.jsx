import { Check, Flag, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { listReports, resolveReport } from "../../api/admin.js";
import { getErrorMessage } from "../../api/client.js";
import PageHeader from "../../components/PageHeader.jsx";
import { Badge } from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useFetch } from "../../hooks/useFetch.js";
import { LISTING_STATUS_META, REPORT_REASONS, timeAgo } from "../../lib/format.js";

const TABS = [
  { value: "OPEN", label: "Open" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "DISMISSED", label: "Dismissed" },
];

export default function AdminReports() {
  const toast = useToast();
  const [status, setStatus] = useState("OPEN");
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState(null);
  const [archive, setArchive] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useFetch(() => listReports({ status, page, limit: 10 }), [status, page]);

  async function submit(report, outcome, archiveOpportunity = false) {
    setBusy(true);
    try {
      await resolveReport(report.id, { status: outcome, archiveOpportunity });
      toast.success(outcome === "RESOLVED" ? "Report resolved. The reporter has been notified." : "Report dismissed.");
      setResolving(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      if (err.response?.status === 409) reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Reports" description="Listings that students flagged as expired, wrong or broken." />
      <Tabs value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={TABS} />
      <div className="mt-6">
        <ErrorNotice message={error} onRetry={reload} />
        {!data && loading && <Skeleton className="h-40" />}
        {data && data.items.length === 0 && <EmptyState icon={Flag} title={status === "OPEN" ? "No open reports" : "Nothing here yet"}>{status === "OPEN" ? "Nothing needs your attention right now." : "Closed reports appear in this list."}</EmptyState>}
        {data && data.items.length > 0 && (
          <ul className={`space-y-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {data.items.map((report) => (
              <li key={report.id} className="card-shadow flex flex-wrap items-start justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-rose-50 text-rose-800 ring-rose-200">{REPORT_REASONS[report.reason]}</Badge>
                    <Badge className={LISTING_STATUS_META[report.opportunity.status].badge}>Listing {LISTING_STATUS_META[report.opportunity.status].label.toLowerCase()}</Badge>
                  </div>
                  <p className="mt-2.5 font-semibold text-slate-900">
                    {report.opportunity.status === "PUBLISHED" ? <Link to={`/opportunities/${report.opportunity.id}`} className="hover:text-navy-800 hover:underline">{report.opportunity.title}</Link> : report.opportunity.title}
                  </p>
                  <p className="text-sm text-slate-500">{report.opportunity.organization}</p>
                  {report.details && <p className="mt-3 rounded-md bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">{report.details}</p>}
                  <p className="mt-3 text-[13px] text-slate-500">Reported by {report.reporter.name} ({report.reporter.email}), {timeAgo(report.createdAt)}</p>
                </div>
                {status === "OPEN" && (
                  <div className="flex gap-2">
                    <Button variant="secondary" icon={X} disabled={busy} onClick={() => submit(report, "DISMISSED")}>Dismiss</Button>
                    <Button icon={Check} onClick={() => { setArchive(report.reason === "EXPIRED"); setResolving(report); }}>Resolve</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <Pagination meta={data?.meta} onChange={setPage} />
      </div>

      <Modal
        open={!!resolving}
        onClose={() => setResolving(null)}
        size="sm"
        title="Resolve this report"
        description={resolving?.opportunity.title}
        footer={<><Button variant="ghost" onClick={() => setResolving(null)}>Cancel</Button><Button loading={busy} onClick={() => submit(resolving, "RESOLVED", archive)}>Resolve report</Button></>}
      >
        <label className="flex items-start gap-3 text-sm text-slate-800">
          <input type="checkbox" checked={archive} onChange={(event) => setArchive(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-navy-700 focus:ring-navy-500" />
          <span>
            Also archive this listing
            <span className="block text-[13px] text-slate-500">Students will no longer see it. You can publish it again from Manage listings.</span>
          </span>
        </label>
      </Modal>
    </div>
  );
}
