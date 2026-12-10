import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createJob, listMyJobs, updateJob } from "../../api/employer.js";
import { getErrorMessage, getFieldErrors } from "../../api/client.js";
import OpportunityCard from "../../components/OpportunityCard.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import SkillInput from "../../components/SkillInput.jsx";
import Button from "../../components/ui/Button.jsx";
import { Field, Input, Textarea, Toggle } from "../../components/ui/Field.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useFetch } from "../../hooks/useFetch.js";
import { TYPE_META, dateInputToIso, toDateInput } from "../../lib/format.js";

const TYPE_CHOICES = ["JOB", "INTERNSHIP"];

export default function JobForm() {
  const { id } = useParams();
  const editing = !!id;
  // There is no "get one job" endpoint, so the list is loaded and the job picked out of it.
  const { data: jobs, error } = useFetch(() => (editing ? listMyJobs() : Promise.resolve([])), [id]);
  const original = editing && jobs ? jobs.find((job) => job.id === Number(id)) : null;

  if (editing && !jobs && !error) return <Skeleton className="mx-auto h-96 max-w-3xl" />;
  if (editing && !original) {
    return <EmptyState title="Job not found" action={<Button to="/employer/jobs" variant="secondary">Back to my listings</Button>}>It may belong to another account or no longer exist.</EmptyState>;
  }
  return <Editor original={original} />;
}

function Editor({ original }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const editing = !!original;

  const initial = {
    title: original?.title ?? "",
    type: original?.type ?? "JOB",
    organization: original?.organization ?? user.companyName ?? "",
    location: original?.location ?? "",
    isRemote: original?.isRemote ?? false,
    salary: original?.salary ?? "",
    deadline: original?.deadline ? toDateInput(original.deadline) : "",
    skills: original?.skills ?? [],
    description: original?.description ?? "",
  };
  const [form, setForm] = useState(initial);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(null); // "PUBLISHED" | "DRAFT" while a request is running

  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const handleChange = (event) => set(event.target.name, event.target.value);

  async function save(status) {
    setSaving(status);
    setFormError("");
    setFieldErrors({});
    try {
      if (editing) {
        // Send only what changed: the API rejects a past deadline even if it was not edited.
        const body = {};
        if (form.title !== initial.title) body.title = form.title;
        if (form.type !== initial.type) body.type = form.type;
        if (form.organization !== initial.organization) body.organization = form.organization;
        if (form.location !== initial.location) body.location = form.location.trim() || null;
        if (form.isRemote !== initial.isRemote) body.isRemote = form.isRemote;
        if (form.salary !== initial.salary) body.salary = form.salary.trim() || null;
        if (form.deadline !== initial.deadline) body.deadline = form.deadline ? dateInputToIso(form.deadline) : null;
        if (form.description !== initial.description) body.description = form.description;
        if (JSON.stringify(form.skills) !== JSON.stringify(initial.skills)) body.skills = form.skills;
        if (status && status !== original.status) body.status = status;
        if (Object.keys(body).length === 0) {
          toast.success("Nothing to save. No changes were made.");
          navigate("/employer/jobs");
          return;
        }
        await updateJob(original.id, body);
        toast.success("Changes saved.");
      } else {
        const body = { title: form.title, type: form.type, description: form.description, isRemote: form.isRemote, status, skills: form.skills };
        if (form.organization.trim()) body.organization = form.organization.trim();
        if (form.location.trim()) body.location = form.location.trim();
        if (form.salary.trim()) body.salary = form.salary.trim();
        if (form.deadline) body.deadline = dateInputToIso(form.deadline);
        await createJob(body);
        toast.success(status === "PUBLISHED" ? "Published. Students can apply now." : "Saved as a draft.");
      }
      navigate("/employer/jobs");
    } catch (err) {
      setFieldErrors(getFieldErrors(err));
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  }

  const preview = {
    id: 0, type: form.type, title: form.title, organization: form.organization || user.companyName,
    location: form.location, isRemote: form.isRemote, deadline: form.deadline ? dateInputToIso(form.deadline) : null,
    skills: form.skills, matchPercent: null, isSaved: false, applicationStatus: null,
  };

  return (
    <div>
      <PageHeader title={editing ? "Edit job" : "Post a job"} description={editing ? "Update the details students see." : "Your listing goes live as soon as you publish it. No review is needed."} />
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <form onSubmit={(event) => { event.preventDefault(); save(!editing || original.status === "DRAFT" ? "PUBLISHED" : original.status); }} className="card-shadow space-y-5 border bg-white p-6 sm:p-8" noValidate>
          {formError && !Object.keys(fieldErrors).length && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{formError}</p>}

          <Field label="Job title" htmlFor="title" error={fieldErrors.title}>
            <Input id="title" name="title" value={form.title} onChange={handleChange} placeholder="Frontend developer" autoFocus />
          </Field>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-800">Type</span>
            <div className="flex gap-3" role="radiogroup" aria-label="Job type">
              {TYPE_CHOICES.map((value) => (
                <button key={value} type="button" role="radio" aria-checked={form.type === value} onClick={() => set("type", value)}
                  className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${form.type === value ? "border-navy-600 bg-navy-50 text-navy-900 ring-2 ring-navy-600/20" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
                  {TYPE_META[value].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Company" htmlFor="organization" error={fieldErrors.organization}>
              <Input id="organization" name="organization" value={form.organization} onChange={handleChange} />
            </Field>
            <Field label="Salary or stipend (optional)" htmlFor="salary" error={fieldErrors.salary}>
              <Input id="salary" name="salary" value={form.salary} onChange={handleChange} placeholder="e.g. 20,000 per month" />
            </Field>
            <Field label="Location" htmlFor="location" error={fieldErrors.location}>
              <Input id="location" name="location" value={form.location} onChange={handleChange} placeholder="Hyderabad" disabled={form.isRemote} />
            </Field>
            <Field label="Apply by (optional)" htmlFor="deadline" error={fieldErrors.deadline}>
              <Input id="deadline" name="deadline" type="date" value={form.deadline} onChange={handleChange} min={new Date().toISOString().slice(0, 10)} />
            </Field>
          </div>
          <Toggle checked={form.isRemote} onChange={(value) => set("isRemote", value)} label="This role is remote" />

          <Field label="Description" htmlFor="description" error={fieldErrors.description} hint="What the role involves, what you expect and what the student will learn. At least 10 characters.">
            <Textarea id="description" name="description" value={form.description} onChange={handleChange} rows={8} maxLength={5000} />
          </Field>

          <Field label="Skills needed" error={fieldErrors.skills} hint="Students see how well their own skills match these.">
            <SkillInput value={form.skills} onChange={(skills) => set("skills", skills)} />
          </Field>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Button type="button" variant="ghost" onClick={() => navigate("/employer/jobs")}>Cancel</Button>
            {(!editing || original.status === "DRAFT") && <Button type="button" variant="secondary" loading={saving === "DRAFT"} onClick={() => save("DRAFT")}>Save as draft</Button>}
            <Button type="submit" size="lg" loading={!!saving && saving !== "DRAFT"}>{!editing ? "Publish job" : original.status === "DRAFT" ? "Publish job" : "Save changes"}</Button>
          </div>
        </form>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-sm font-medium text-slate-700">Preview</p>
          <OpportunityCard item={preview} preview />
          <p className="mt-3 text-[13px] leading-relaxed text-slate-500">This is how students will see your listing when they browse.</p>
        </aside>
      </div>
    </div>
  );
}