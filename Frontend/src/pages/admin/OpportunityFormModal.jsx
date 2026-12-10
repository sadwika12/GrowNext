import { useState } from "react";
import { getErrorMessage, getFieldErrors } from "../../api/client.js";
import { createOpportunity, updateOpportunity } from "../../api/admin.js";
import SkillInput from "../../components/SkillInput.jsx";
import Button from "../../components/ui/Button.jsx";
import { Field, Input, Select, Textarea } from "../../components/ui/Field.jsx";
import Modal from "../../components/ui/Modal.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { TYPES, TYPE_META, dateInputToIso, toDateInput } from "../../lib/format.js";

const blank = { title: "", organization: "", type: "INTERNSHIP", location: "", isRemote: false, applyUrl: "", deadline: "", status: "PUBLISHED", description: "", skills: [], sourceName: "", sourceUrl: "" };

function fromOpportunity(item) {
  return {
    ...blank,
    title: item.title,
    organization: item.organization,
    type: item.type,
    location: item.location ?? "",
    isRemote: item.isRemote,
    applyUrl: item.applyUrl ?? "",
    deadline: toDateInput(item.deadline),
    status: item.status,
    description: item.description,
    skills: item.skills,
  };
}

// Create: send everything that was filled in. Edit: send only what changed, because the API
// rejects a deadline that is already in the past even if it is unchanged.
function buildPayload(form, original) {
  if (!original) {
    const payload = { title: form.title, organization: form.organization, type: form.type, description: form.description, isRemote: form.isRemote, status: form.status, skills: form.skills };
    if (form.location.trim()) payload.location = form.location.trim();
    if (form.applyUrl.trim()) payload.applyUrl = form.applyUrl.trim();
    if (form.deadline) payload.deadline = dateInputToIso(form.deadline);
    if (form.sourceName.trim() && form.sourceUrl.trim()) payload.sources = [{ name: form.sourceName.trim(), url: form.sourceUrl.trim() }];
    return payload;
  }

  const before = fromOpportunity(original);
  const changes = {};
  for (const key of ["title", "organization", "type", "description", "isRemote", "status"]) {
    if (form[key] !== before[key]) changes[key] = form[key];
  }
  for (const key of ["location", "applyUrl"]) {
    if (form[key].trim() !== before[key]) changes[key] = form[key].trim() || null;
  }
  if (form.deadline !== before.deadline) changes.deadline = form.deadline ? dateInputToIso(form.deadline) : null;
  if ([...form.skills].sort().join("|") !== [...before.skills].sort().join("|")) changes.skills = form.skills;
  return changes;
}

export default function OpportunityFormModal({ open, onClose, original, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(blank);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadedFor, setLoadedFor] = useState(null);

  // Reset the form each time the modal opens (for a new item, or for a different one).
  const key = open ? (original?.id ?? "new") : null;
  if (key !== loadedFor) {
    setLoadedFor(key);
    if (open) {
      setForm(original ? fromOpportunity(original) : blank);
      setFieldErrors({});
    }
  }

  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const handleChange = (event) => set(event.target.name, event.target.value);

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = buildPayload(form, original);
    if (original && Object.keys(payload).length === 0) {
      toast.success("No changes to save.");
      onClose();
      return;
    }
    setSaving(true);
    setFieldErrors({});
    try {
      const saved = original ? await updateOpportunity(original.id, payload) : await createOpportunity(payload);
      toast.success(original ? "Listing updated." : "Listing created.");
      onSaved(saved);
      onClose();
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={original ? "Edit listing" : "New listing"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="opportunity-form" loading={saving}>{original ? "Save changes" : "Create listing"}</Button>
        </>
      }
    >
      <form id="opportunity-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Title" htmlFor="f-title" error={fieldErrors.title} className="sm:col-span-2"><Input id="f-title" name="title" value={form.title} onChange={handleChange} /></Field>
          <Field label="Organization" htmlFor="f-org" error={fieldErrors.organization}><Input id="f-org" name="organization" value={form.organization} onChange={handleChange} /></Field>
          <Field label="Type" htmlFor="f-type" error={fieldErrors.type}>
            <Select id="f-type" name="type" value={form.type} onChange={handleChange}>{TYPES.map((value) => <option key={value} value={value}>{TYPE_META[value].label}</option>)}</Select>
          </Field>
          <Field label="Location" htmlFor="f-location" error={fieldErrors.location}><Input id="f-location" name="location" value={form.location} onChange={handleChange} placeholder="City, or leave empty" /></Field>
          <Field label="Deadline" htmlFor="f-deadline" error={fieldErrors.deadline}><Input id="f-deadline" name="deadline" type="date" value={form.deadline} onChange={handleChange} /></Field>
          <Field label="Apply link" htmlFor="f-apply" error={fieldErrors.applyUrl}><Input id="f-apply" name="applyUrl" type="url" value={form.applyUrl} onChange={handleChange} placeholder="https://" /></Field>
          <Field label="Status" htmlFor="f-status" error={fieldErrors.status}>
            <Select id="f-status" name="status" value={form.status} onChange={handleChange}>
              <option value="PUBLISHED">Published (visible to students)</option>
              <option value="DRAFT">Draft (hidden)</option>
              {original && <option value="ARCHIVED">Archived (hidden)</option>}
            </Select>
          </Field>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-800">
          <input type="checkbox" checked={form.isRemote} onChange={(event) => set("isRemote", event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-navy-700 focus:ring-navy-500" />
          This opportunity can be done remotely
        </label>

        <Field label="Description" htmlFor="f-description" error={fieldErrors.description}><Textarea id="f-description" name="description" value={form.description} onChange={handleChange} rows={6} /></Field>

        <Field label="Skills needed" error={fieldErrors.skills}><SkillInput value={form.skills} onChange={(value) => set("skills", value)} /></Field>

        {!original && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Source name (optional)" htmlFor="f-sname" hint="For example: Company careers page"><Input id="f-sname" name="sourceName" value={form.sourceName} onChange={handleChange} /></Field>
            <Field label="Source link (optional)" htmlFor="f-surl" error={fieldErrors["sources.0.url"]}><Input id="f-surl" name="sourceUrl" type="url" value={form.sourceUrl} onChange={handleChange} placeholder="https://" /></Field>
          </div>
        )}
      </form>
    </Modal>
  );
}
