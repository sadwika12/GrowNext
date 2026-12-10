import { Inbox } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getErrorMessage, getFieldErrors } from "../api/client.js";
import { createSubmission, listMySubmissions } from "../api/submissions.js";
import OpportunityCard from "../components/OpportunityCard.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { Badge, TypeBadge } from "../components/ui/Badge.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { Field, Input, Select, Textarea } from "../components/ui/Field.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import Tabs from "../components/ui/Tabs.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { REVIEW_META, TYPES, TYPE_META, dateInputToIso, formatDate, timeAgo } from "../lib/format.js";

const EMPTY = { title: "", organization: "", type: "INTERNSHIP", description: "", applyUrl: "", sourceUrl: "", deadline: "" };

export default function Submit() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "mine" ? "mine" : "new";
  const setTab = (value) => setParams(value === "mine" ? { tab: "mine" } : {}, { replace: true });

  return (
    <div>
      <PageHeader title="Submit an opportunity" description="Found something other students should see? Send it in. An admin checks every submission before it goes live." />
      <Tabs value={tab} onChange={setTab} options={[{ value: "new", label: "New submission" }, { value: "mine", label: "My submissions" }]} />
      <div className="mt-7">{tab === "new" ? <NewSubmission onSent={() => setTab("mine")} /> : <MySubmissions />}</div>
    </div>
  );
}

function NewSubmission({ onSent }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);

  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSending(true);
    setFormError("");
    setFieldErrors({});
    // The API rejects empty strings for optional fields, so only send what was filled in.
    const payload = { title: form.title, organization: form.organization, type: form.type, description: form.description };
    if (form.applyUrl.trim()) payload.applyUrl = form.applyUrl.trim();
    if (form.sourceUrl.trim()) payload.sourceUrl = form.sourceUrl.trim();
    if (form.deadline) payload.deadline = dateInputToIso(form.deadline);
    try {
      await createSubmission(payload);
      toast.success("Submitted. You will get a notification when it has been reviewed.");
      setForm(EMPTY);
      onSent();
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSending(false);
    }
  }

  const preview = {
    type: form.type,
    title: form.title,
    organization: form.organization,
    skills: [],
    deadline: form.deadline ? dateInputToIso(form.deadline) : null,
    isRemote: false,
    location: null,
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <form onSubmit={handleSubmit} noValidate className="card-shadow space-y-5 rounded-lg border border-slate-200 bg-white p-6 sm:p-7">
        {formError && !Object.keys(fieldErrors).length && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{formError}</p>}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Title" htmlFor="title" error={fieldErrors.title} className="sm:col-span-2">
            <Input id="title" name="title" value={form.title} onChange={handleChange} placeholder="Frontend developer intern" maxLength={200} />
          </Field>
          <Field label="Organization" htmlFor="organization" error={fieldErrors.organization}>
            <Input id="organization" name="organization" value={form.organization} onChange={handleChange} placeholder="Company, club or lab" maxLength={150} />
          </Field>
          <Field label="Type" htmlFor="type" error={fieldErrors.type}>
            <Select id="type" name="type" value={form.type} onChange={handleChange}>
              {TYPES.map((value) => <option key={value} value={value}>{TYPE_META[value].label}</option>)}
            </Select>
          </Field>
        </div>

        <Field label="Description" htmlFor="description" error={fieldErrors.description} hint="What the opportunity is, who it is for and what to prepare. At least 10 characters.">
          <Textarea id="description" name="description" value={form.description} onChange={handleChange} rows={6} maxLength={5000} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Apply link (optional)" htmlFor="applyUrl" error={fieldErrors.applyUrl}>
            <Input id="applyUrl" name="applyUrl" type="url" value={form.applyUrl} onChange={handleChange} placeholder="https://" />
          </Field>
          <Field label="Where you found it (optional)" htmlFor="sourceUrl" error={fieldErrors.sourceUrl}>
            <Input id="sourceUrl" name="sourceUrl" type="url" value={form.sourceUrl} onChange={handleChange} placeholder="https://" />
          </Field>
          <Field label="Deadline (optional)" htmlFor="deadline" error={fieldErrors.deadline}>
            <Input id="deadline" name="deadline" type="date" value={form.deadline} onChange={handleChange} min={new Date().toISOString().slice(0, 10)} />
          </Field>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-5">
          <Button type="submit" size="lg" loading={sending}>Send for review</Button>
        </div>
      </form>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-3 text-sm font-medium text-slate-700">Preview</p>
        <OpportunityCard item={preview} preview />
        <p className="mt-3 text-[13px] leading-relaxed text-slate-500">This is roughly how your listing will look once it is approved. An admin may add skills and fix small details.</p>
      </aside>
    </div>
  );
}

function MySubmissions() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => listMySubmissions({ page, limit: 10 }), [page]);

  return (
    <div>
      <ErrorNotice message={error} onRetry={reload} />
      {!data && loading && <Skeleton className="h-28" />}
      {data && data.items.length === 0 && (
        <EmptyState icon={Inbox} title="You have not submitted anything yet">Use the New submission tab to send your first listing.</EmptyState>
      )}
      {data && data.items.length > 0 && (
        <ul className="space-y-3">
          {data.items.map((item) => (
            <li key={item.id} className="card-shadow rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <TypeBadge type={item.type} />
                  <p className="mt-2 font-semibold text-slate-900">{item.title}</p>
                  <p className="text-sm text-slate-500">{item.organization}</p>
                </div>
                <Badge className={REVIEW_META[item.status].badge}>{REVIEW_META[item.status].label}</Badge>
              </div>
              <p className="mt-3 text-[13px] text-slate-500">
                Sent {timeAgo(item.createdAt)}
                {item.deadline && <> and closes {formatDate(item.deadline)}</>}
              </p>
              {item.reviewNote && (
                <p className="mt-3 rounded-md bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                  <span className="font-medium">Note from the reviewer:</span> {item.reviewNote}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pagination meta={data?.meta} onChange={setPage} />
    </div>
  );
}
