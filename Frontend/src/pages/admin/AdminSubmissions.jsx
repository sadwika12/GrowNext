import { Check, ExternalLink, Inbox, X } from "lucide-react";
import { useState } from "react";
import { approveSubmission, listSubmissionsForReview, rejectSubmission } from "../../api/admin.js";
import { getErrorMessage, getFieldErrors } from "../../api/client.js";
import PageHeader from "../../components/PageHeader.jsx";
import SkillInput from "../../components/SkillInput.jsx";
import { TypeBadge } from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import { Field, Textarea } from "../../components/ui/Field.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useFetch } from "../../hooks/useFetch.js";
import { formatDate, timeAgo } from "../../lib/format.js";

const TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export default function AdminSubmissions() {
  const [status, setStatus] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState(null); // { submission, action: "approve" | "reject" }
  const { data, loading, error, reload } = useFetch(() => listSubmissionsForReview({ status, page, limit: 8 }), [status, page]);

  return (
    <div>
      <PageHeader title="Submissions" description="Check the details and the apply link before approving. Approving publishes the listing and notifies the student." />
      <Tabs value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={TABS} />
      <div className="mt-6">
        <ErrorNotice message={error} onRetry={reload} />
        {!data && loading && <Skeleton className="h-40" />}
        {data && data.items.length === 0 && (
          <EmptyState icon={Inbox} title={status === "PENDING" ? "No submissions waiting" : "Nothing here yet"}>
            {status === "PENDING" ? "New submissions from students will show up here." : "Reviewed submissions appear in this list."}
          </EmptyState>
        )}
        {data && data.items.length > 0 && (
          <ul className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {data.items.map((item) => (
              <li key={item.id} className="card-shadow rounded-lg border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <TypeBadge type={item.type} />
                    <h2 className="mt-2.5 text-[17px] font-semibold text-slate-900">{item.title}</h2>
                    <p className="text-sm text-slate-600">{item.organization}</p>
                  </div>
                  {status === "PENDING" && (
                    <div className="flex gap-2">
                      <Button variant="secondary" icon={X} onClick={() => setReview({ submission: item, action: "reject" })}>Reject</Button>
                      <Button icon={Check} onClick={() => setReview({ submission: item, action: "approve" })}>Approve</Button>
                    </div>
                  )}
                </div>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">{item.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-slate-500">
                  <span>By {item.submittedBy.name} ({item.submittedBy.email})</span>
                  <span>Sent {timeAgo(item.createdAt)}</span>
                  <span>Deadline: {formatDate(item.deadline)}</span>
                  {item.applyUrl && <a href={item.applyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline">Apply link <ExternalLink className="h-3 w-3" /></a>}
                  {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline">Source <ExternalLink className="h-3 w-3" /></a>}
                </div>
                {item.reviewNote && <p className="mt-3 rounded-md bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700"><span className="font-medium">Review note:</span> {item.reviewNote}</p>}
              </li>
            ))}
          </ul>
        )}
        <Pagination meta={data?.meta} onChange={setPage} />
      </div>

      <ReviewModal review={review} onClose={() => setReview(null)} onDone={reload} />
    </div>
  );
}

function ReviewModal({ review, onClose, onDone }) {
  const toast = useToast();
  const [note, setNote] = useState("");
  const [skills, setSkills] = useState([]);
  const [busy, setBusy] = useState(false);
  const [noteError, setNoteError] = useState("");
  const [lastId, setLastId] = useState(null);

  const key = review ? `${review.action}-${review.submission.id}` : null;
  if (key !== lastId) {
    setLastId(key);
    setNote("");
    setSkills([]);
    setNoteError("");
  }

  if (!review) return <Modal open={false} onClose={onClose} />;
  const approving = review.action === "approve";

  async function handleConfirm() {
    setBusy(true);
    setNoteError("");
    try {
      if (approving) {
        await approveSubmission(review.submission.id, { note: note.trim() || undefined, skills });
        toast.success("Approved. The listing is live and the student has been notified.");
      } else {
        await rejectSubmission(review.submission.id, { note: note.trim() });
        toast.success("Rejected. The student has been notified.");
      }
      onClose();
      onDone();
    } catch (error) {
      setNoteError(getFieldErrors(error).note ?? "");
      toast.error(getErrorMessage(error));
      if (error.response?.status === 409) onDone(); // someone else already reviewed it
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={approving ? "Approve this submission" : "Reject this submission"}
      description={review.submission.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={approving ? "primary" : "danger"} loading={busy} onClick={handleConfirm} disabled={!approving && note.trim().length < 3}>
            {approving ? "Approve and publish" : "Reject submission"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {approving && <Field label="Skills to tag (optional)" hint="Helps the skill-match percentage work for students."><SkillInput value={skills} onChange={setSkills} /></Field>}
        <Field label={approving ? "Note for the student (optional)" : "Why is it being rejected?"} htmlFor="review-note" error={noteError} hint={approving ? undefined : "The student sees this message."}>
          <Textarea id="review-note" value={note} onChange={(event) => setNote(event.target.value)} rows={4} maxLength={500} placeholder={approving ? "Thanks for sharing this." : "For example: this duplicates an existing listing."} />
        </Field>
      </div>
    </Modal>
  );
}
