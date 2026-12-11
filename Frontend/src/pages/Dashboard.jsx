import { ArrowRight, Bell, Bookmark, Briefcase, CalendarDays, CheckCircle2, KanbanSquare, MapPin, Wifi } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { listApplications } from "../api/applications.js";
import { listMyJobApplications } from "../api/jobApplications.js";
import { listNotifications } from "../api/notifications.js";
import { listOpportunities, listSaved } from "../api/opportunities.js";
import { getProfile } from "../api/profile.js";
import DeadlineSticker from "../components/DeadlineSticker.jsx";
import SaveButton from "../components/SaveButton.jsx";
import Button from "../components/ui/Button.jsx";
import { TypeBadge } from "../components/ui/Badge.jsx";
import { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { APPLICATION_META, APPLICATION_STATUSES, JOB_APPLICATION_META, TYPE_META, formatDate, greeting } from "../lib/format.js";

const QUOTES = [
  { text: "Apply before you feel ready. Readiness usually arrives after the first application.", note: "A reminder for today" },
  { text: "A small project you finished beats a big one you only planned.", note: "A reminder for today" },
  { text: "Every rejection is one step closer to the opening that fits you.", note: "A reminder for today" },
  { text: "Consistency beats intensity. One application a day adds up.", note: "A reminder for today" },
  { text: "Skills are built in public. Share what you make, even when it is rough.", note: "A reminder for today" },
  { text: "Ask for feedback early. It is the cheapest way to improve.", note: "A reminder for today" },
  { text: "Your first role does not define your career. It starts it.", note: "A reminder for today" },
];
const QUOTE = QUOTES[Math.floor(Date.now() / 86_400_000) % QUOTES.length]; // changes once a day

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, reload } = useFetch(async () => {
    const [saved, applications, notifications, latest, closing, profile, jobApps] = await Promise.all([
      listSaved({ limit: 1 }),
      listApplications(),
      listNotifications({ limit: 1, unreadOnly: true }),
      listOpportunities({ sort: "newest", limit: 20 }),
      listOpportunities({ sort: "deadline", limit: 6 }),
      getProfile(),
      listMyJobApplications(),
    ]);
    // Listings are ranked by skill match behind the scenes, but the percentage is only shown on the listing page.
    const ranked = [...latest.items].sort((a, b) => (b.matchPercent ?? 0) - (a.matchPercent ?? 0)).slice(0, 4);
    return {
      saved: saved.meta.total,
      applications,
      unread: notifications.meta.unreadCount,
      active: latest.meta.total,
      recommended: ranked,
      closing: closing.items.filter((item) => item.deadline),
      skills: profile.skills,
      profile: profile.profile,
      jobApps,
    };
  }, []);

  const hasSkills = !!data && data.skills.length > 0;
  const counts = data ? Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, data.applications.filter((app) => app.status === status).length])) : {};
  const profileDone = data && hasSkills && !!data.profile?.college && !!data.profile?.bio;

  return (
    <div className="space-y-6">
      <Banner name={user.name.split(" ")[0]} />
      <ErrorNotice message={error} onRetry={reload} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile to="/opportunities" icon={Briefcase} tone="bg-navy-50 text-navy-700" label="Active opportunities" value={data?.active} />
        <Tile to="/applications" icon={KanbanSquare} tone="bg-emerald-50 text-emerald-700" label="Your applications" value={data?.applications.length} />
        <Tile to="/applications" icon={Bookmark} tone="bg-amber-50 text-amber-700" label="Saved opportunities" value={data?.saved} />
        <Tile to="/notifications" icon={Bell} tone="bg-rose-50 text-rose-700" label="Unread notifications" value={data?.unread} />
      </div>

      <div className="space-y-6">
        <section className="card-shadow overflow-hidden border bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">{hasSkills ? "Recommended for you" : "Latest listings"}</h2>
              <p className="text-[13px] text-slate-500">{hasSkills ? "Ordered by how well they fit your skills." : "Add skills to your profile to get these ordered for you."}</p>
            </div>
            <Link to="/opportunities" className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline">View all <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {!data && [1, 2, 3].map((n) => <li key={n} className="p-5"><Skeleton className="h-16 w-full" /></li>)}
            {data && data.recommended.length === 0 && <li className="px-6 py-10 text-center text-sm text-slate-500">No listings yet. Check back soon, or submit one yourself.</li>}
            {data?.recommended.map((item) => <RecommendedRow key={item.id} item={item} />)}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="card-shadow border bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900"><CalendarDays className="h-[18px] w-[18px] text-navy-700" /> Upcoming deadlines</h2>
              <Link to="/opportunities?sort=deadline" className="text-sm font-medium text-navy-700 hover:underline">View all</Link>
            </div>
            <ul className="mt-4 divide-y divide-slate-100">
              {!data && [1, 2, 3].map((n) => <li key={n} className="py-3"><Skeleton className="h-12 w-full" /></li>)}
              {data && data.closing.length === 0 && <li className="py-6 text-sm text-slate-500">Nothing closing soon.</li>}
              {data?.closing.slice(0, 5).map((item) => {
                const when = new Date(item.deadline);
                const meta = TYPE_META[item.type];
                return (
                  <li key={item.id}>
                    <Link to={`/opportunities/${item.id}`} className="-mx-3 flex items-center gap-4 rounded-lg px-3 py-3 transition hover:bg-slate-50">
                      <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
                        <span className="font-display text-xl font-semibold leading-none text-slate-900">{when.getDate()}</span>
                        <span className="mt-1 text-[11px] font-medium text-slate-500">{when.toLocaleDateString("en-GB", { month: "short" })}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-slate-900">{item.title}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-[13px] text-slate-500">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${meta.edge.replace("border-l-", "bg-")}`} />
                          <span className="truncate">{meta.label} at {item.organization}</span>
                        </span>
                      </span>
                      <span className="shrink-0"><DeadlineSticker deadline={item.deadline} /></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          {data && data.jobApps.length > 0 && (
            <section className="card-shadow overflow-hidden border bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h2 className="font-display text-base font-semibold text-slate-900">Applications on OpportunityHub</h2>
                <Link to="/my-applications" className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline">View all <ArrowRight className="h-4 w-4" /></Link>
              </div>
              <ul className="divide-y divide-slate-100">
                {data.jobApps.slice(0, 3).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-6 py-3 text-sm">
                    <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{item.opportunity.title}</span><span className="block truncate text-[13px] text-slate-500">{item.opportunity.organization}</span></span>
                    <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${JOB_APPLICATION_META[item.status].badge}`}>{JOB_APPLICATION_META[item.status].label}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <figure className="card-shadow border border-l-4 border-l-navy-600 bg-white px-7 py-6">
            <blockquote className="font-display text-xl font-medium leading-snug text-slate-900">"{QUOTE.text}"</blockquote>
            <figcaption className="mt-2 text-sm text-slate-500">{QUOTE.note}</figcaption>
          </figure>

          {data && (
            <Link to="/profile" className={`flex items-center gap-3 rounded-lg border px-4 py-3.5 transition hover:shadow-sm ${profileDone ? "border-emerald-200 bg-emerald-50" : "border-navy-200 bg-navy-50"}`}>
              <CheckCircle2 className={`h-7 w-7 shrink-0 ${profileDone ? "text-emerald-600" : "text-navy-300"}`} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-slate-900">{profileDone ? "Your profile is complete" : "Finish your profile"}</p>
                <p className="text-[13px] text-slate-600">{profileDone ? "You are all set to apply." : "Add your college, a short bio and skills."}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Banner({ name }) {
  return (
    <section className="keep-light relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-700 via-navy-800 to-navy-950 shadow-[0_24px_48px_-24px_rgb(13_23_58/0.7)]">
      <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:34px_34px]" />
      <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full bg-navy-400/30 blur-3xl" />
      <div className="relative grid items-center gap-8 px-8 py-10 md:grid-cols-[1fr_360px] md:px-12">
        <div>
          <p className="text-sm font-medium text-navy-200">{greeting()}, {name}</p>
          <h1 className="mt-2 max-w-lg font-display text-4xl font-semibold leading-[1.1] tracking-tight text-white sm:text-[44px]">Find your next opportunity</h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-navy-100">Internships, jobs, hackathons and research openings, ordered by what you know.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/opportunities" size="lg" variant="inverse" icon={ArrowRight}>Browse opportunities</Button>
            <Button to="/applications" size="lg" variant="ghost" className="!text-white hover:!bg-white/10">Open tracker</Button>
          </div>
        </div>
        <div className="relative hidden h-56 md:block [perspective:900px]" aria-hidden="true">
          <div className="absolute inset-0 [transform-style:preserve-3d] [transform:rotateX(8deg)_rotateY(-14deg)]">
            <MiniCard className="left-16 top-0 animate-float" edge="bg-violet-500" label="Research" title="Summer research lab" tag="28 days left" />
            <MiniCard className="left-8 top-[76px] [animation-delay:-2s] animate-float" edge="bg-orange-500" label="Hackathon" title="Campus AI hackathon" tag="3 days left" hot />
            <MiniCard className="left-0 top-[152px] [animation-delay:-4s] animate-float" edge="bg-sky-500" label="Internship" title="Frontend intern" tag="12 days left" />
          </div>
        </div>
      </div>
    </section>
  );
}

function MiniCard({ className, edge, label, title, tag, hot }) {
  return (
    <div className={`absolute w-72 overflow-hidden rounded-lg bg-white py-3 pl-5 pr-3 shadow-2xl shadow-navy-950/50 ${className}`}>
      <span className={`absolute inset-y-0 left-0 w-1.5 ${edge}`} />
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-slate-500">{label}</p>
          <p className="text-sm font-semibold text-slate-900">{title}</p>
        </div>
        <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${hot ? "bg-rose-100 text-rose-700" : "bg-marker text-ink"}`}>{tag}</span>
      </div>
    </div>
  );
}

function Tile({ to, icon: Icon, tone, label, value }) {
  return (
    <Link to={to} className="card-shadow group relative flex items-center gap-4 overflow-hidden border bg-white p-5 transition hover:-translate-y-0.5">
      <span className={`flex h-14 w-14 items-center justify-center rounded-xl ${tone}`}><Icon className="h-6 w-6" /></span>
      <div>
        <p className="font-display text-[32px] font-semibold leading-none tracking-tight text-slate-900">{value ?? "–"}</p>
        <p className="mt-2 text-[13px] font-medium text-slate-500">{label}</p>
      </div>
    </Link>
  );
}

function RecommendedRow({ item }) {
  const [saved, setSaved] = useState(item.isSaved ?? false);
  const skills = item.skills ?? [];
  return (
    <li className="relative flex items-start gap-4 px-6 py-4 transition hover:bg-slate-50">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white font-display text-lg font-semibold text-navy-700">
        {(item.organization || "?").charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <Link to={`/opportunities/${item.id}`} className="font-semibold text-slate-900 before:absolute before:inset-0 hover:text-navy-700">{item.title}</Link>
        <p className="text-[13px] text-slate-500">{item.organization}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <TypeBadge type={item.type} />
          <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
            {item.isRemote ? <Wifi className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}{item.isRemote ? "Remote" : item.location || "On-site"}
          </span>
          {skills.slice(0, 2).map((skill) => <span key={skill} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">{skill}</span>)}
        </div>
      </div>
      <div className="relative z-10 flex shrink-0 flex-col items-end gap-2">
        <SaveButton opportunityId={item.id} saved={saved} onChange={setSaved} />
        <DeadlineSticker deadline={item.deadline} />
      </div>
    </li>
  );
}