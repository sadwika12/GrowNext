import { useEffect, useState } from "react";
import { getErrorMessage, getFieldErrors } from "../api/client.js";
import { getProfile, setSkills, updateProfile } from "../api/profile.js";
import PageHeader from "../components/PageHeader.jsx";
import ResumeField from "../components/ResumeField.jsx";
import SkillInput from "../components/SkillInput.jsx";
import Button from "../components/ui/Button.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { Field, Input, Textarea } from "../components/ui/Field.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { ROLE_LABELS, formatDate, initials } from "../lib/format.js";

export default function Profile() {
  const { user } = useAuth();
  const { data, error, reload } = useFetch(() => getProfile(), []);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Profile and skills" description="Your skills decide the match percentage shown on every listing." />
      <ErrorNotice message={error} onRetry={reload} />

      <div className="card-shadow mb-6 flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-100 font-display text-xl font-semibold text-navy-800">{initials(user.name)}</span>
        <div>
          <p className="font-display text-lg font-semibold text-slate-900">{user.name}</p>
          <p className="text-sm text-slate-500">{user.email}</p>
          <p className="text-[13px] text-slate-400">{ROLE_LABELS[user.role]} since {formatDate(user.createdAt)}</p>
        </div>
      </div>

      {!data ? (
        <div className="space-y-4"><Skeleton className="h-64" /><Skeleton className="h-40" /></div>
      ) : (
        <div className="space-y-6">
          <DetailsForm initial={data.profile} initialName={data.user.name} />
          <SkillsForm initial={data.skills} />
        </div>
      )}
    </div>
  );
}

function DetailsForm({ initial, initialName }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: initialName,
    college: initial.college ?? "",
    branch: initial.branch ?? "",
    graduationYear: initial.graduationYear ?? "",
    bio: initial.bio ?? "",
    resumeUrl: initial.resumeUrl ?? "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    try {
      // Empty boxes are sent as null so they clear the stored value.
      await updateProfile({
        name: form.name.trim(),
        college: form.college.trim() || null,
        branch: form.branch.trim() || null,
        graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
        bio: form.bio.trim() || null,
        resumeUrl: form.resumeUrl.trim() || null,
      });
      toast.success("Profile saved.");
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card-shadow space-y-5 rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-semibold text-slate-900">About you</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name" error={fieldErrors.name}><Input id="name" name="name" value={form.name} onChange={handleChange} /></Field>
        <Field label="Graduation year" htmlFor="graduationYear" error={fieldErrors.graduationYear}><Input id="graduationYear" name="graduationYear" type="number" min="2000" max="2100" value={form.graduationYear} onChange={handleChange} placeholder="2028" /></Field>
        <Field label="College" htmlFor="college" error={fieldErrors.college}><Input id="college" name="college" value={form.college} onChange={handleChange} /></Field>
        <Field label="Branch or major" htmlFor="branch" error={fieldErrors.branch}><Input id="branch" name="branch" value={form.branch} onChange={handleChange} /></Field>
      </div>
      <Field label="Short bio" htmlFor="bio" error={fieldErrors.bio} hint={`${form.bio.length}/500`}>
        <Textarea id="bio" name="bio" value={form.bio} onChange={handleChange} maxLength={500} rows={4} />
      </Field>
      <Field label="Resume" error={fieldErrors.resumeUrl}>
        <ResumeField value={form.resumeUrl} onChange={(resumeUrl) => setForm((current) => ({ ...current, resumeUrl }))} />
      </Field>
      <div className="flex justify-end"><Button type="submit" loading={saving}>Save profile</Button></div>
      <p className="hidden">{user.id}</p>
    </form>
  );
}

function SkillsForm({ initial }) {
  const toast = useToast();
  const [skills, setSkillList] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const changed = skills.join("|") !== saved.join("|");

  // Warn before leaving the page with unsaved skill changes.
  useEffect(() => {
    if (!changed) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  async function handleSave() {
    setSaving(true);
    try {
      const result = await setSkills(skills);
      setSkillList(result.skills);
      setSaved(result.skills);
      toast.success("Skills saved. Match percentages are updated.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card-shadow space-y-4 rounded-lg border border-slate-200 bg-white p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-900">Your skills</h2>
        <p className="mt-0.5 text-sm text-slate-500">Add up to 30. Listings show how many of their required skills you already have.</p>
      </div>
      <SkillInput value={skills} onChange={setSkillList} max={30} />
      <div className="flex items-center justify-end gap-3">
        {changed && <span className="text-[13px] text-slate-500">Unsaved changes</span>}
        <Button onClick={handleSave} loading={saving} disabled={!changed}>Save skills</Button>
      </div>
    </section>
  );
}