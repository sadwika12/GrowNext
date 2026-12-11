import { ExternalLink, FileText, Settings as SettingsIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { getProfile } from "../api/profile.js";
import PageHeader from "../components/PageHeader.jsx";
import Button from "../components/ui/Button.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { ROLE_LABELS, formatDate, initials } from "../lib/format.js";

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{children || <span className="font-normal text-slate-400">Not added</span>}</dd>
    </div>
  );
}

// Read-only view of the profile. Changes are made in Settings.
export default function Profile() {
  const { user } = useAuth();
  const { data, error, reload } = useFetch(() => getProfile(), []);
  const profile = data?.profile;

  return (
    <div className="max-w-3xl">
      <PageHeader title="Profile and skills" description="Your skills decide the match percentage shown on every listing." />
      <ErrorNotice message={error} onRetry={reload} />

      <div className="card-shadow mb-6 flex flex-wrap items-center gap-4 border bg-white p-5">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-100 font-display text-xl font-semibold text-navy-800">{initials(user.name)}</span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold text-slate-900">{user.name}</p>
          <p className="text-sm text-slate-500">{user.email}</p>
          <p className="text-[13px] text-slate-400">{ROLE_LABELS[user.role]} since {formatDate(user.createdAt)}</p>
        </div>
        <Button to="/settings" variant="secondary" size="sm" icon={SettingsIcon}>Update in Settings</Button>
      </div>

      {!data ? (
        <div className="space-y-4"><Skeleton className="h-56" /><Skeleton className="h-32" /></div>
      ) : (
        <div className="space-y-6">
          <section className="card-shadow border bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">About you</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <Detail label="Full name">{data.user.name}</Detail>
              <Detail label="Graduation year">{profile.graduationYear}</Detail>
              <Detail label="College">{profile.college}</Detail>
              <Detail label="Branch or major">{profile.branch}</Detail>
            </dl>
            <div className="mt-5">
              <p className="text-sm text-slate-500">Short bio</p>
              <p className="mt-0.5 whitespace-pre-line leading-relaxed text-slate-900">{profile.bio || <span className="text-slate-400">Not added</span>}</p>
            </div>
            <div className="mt-5">
              <p className="text-sm text-slate-500">Resume</p>
              {profile.resumeUrl ? (
                <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-navy-700 hover:bg-slate-100">
                  <FileText className="h-4 w-4" /> Open resume <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : <p className="mt-0.5 text-slate-400">Not added</p>}
            </div>
          </section>

          <section className="card-shadow border bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">Your skills</h2>
            {data.skills.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No skills added yet. <Link to="/settings" className="font-medium text-navy-700 hover:underline">Add them in Settings</Link>.</p>
            ) : (
              <ul className="mt-4 flex flex-wrap gap-2">
                {data.skills.map((skill) => <li key={skill} className="rounded-md bg-navy-50 px-3 py-1.5 text-sm font-medium text-navy-800 ring-1 ring-inset ring-navy-200">{skill}</li>)}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}