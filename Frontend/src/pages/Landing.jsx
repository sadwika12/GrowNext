import { ArrowRight, Bell, Check, GripVertical, Kanban, Lock, Plus, Search, SlidersHorizontal, Target } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import HeroScene from "../components/HeroScene.jsx";
import Logo from "../components/Logo.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import OpportunityCard from "../components/OpportunityCard.jsx";
import TiltCard from "../components/TiltCard.jsx";
import Button from "../components/ui/Button.jsx";
import { Input, Select } from "../components/ui/Field.jsx";
import { Badge, TypeBadge } from "../components/ui/Badge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { APPLICATION_META, REVIEW_META, TYPES, TYPE_META } from "../lib/format.js";

const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString();

// Made-up listings, only used to show what the real cards look like.
const FEATURED = [
  { id: "f1", type: "INTERNSHIP", title: "Software engineering intern", organization: "Example Corp", skills: ["javascript", "react"], location: "Remote", isRemote: true, deadline: inDays(14), matchPercent: 100 },
  { id: "f2", type: "JOB", title: "Graduate software engineer", organization: "Sample Systems", skills: ["java", "sql"], location: "Bengaluru", isRemote: false, deadline: inDays(30), matchPercent: 50 },
  { id: "f3", type: "RESEARCH", title: "Research assistant, crop yield ML", organization: "Example Research Lab", skills: ["python", "statistics"], location: "Hyderabad", isRemote: false, deadline: inDays(21), matchPercent: 67 },
  { id: "f4", type: "HACKATHON", title: "Campus AI hackathon", organization: "Sample Student Club", skills: ["python", "machine learning"], location: "Online", isRemote: true, deadline: inDays(6) },
];

const STRIP = [
  [SlidersHorizontal, "Filter properly", "By type, skill, remote and deadline"],
  [Target, "See your skill match", "How many required skills you already have"],
  [Kanban, "Track applications", "Saved, applied, interview, archived"],
  [Bell, "Hear back", "Updates when your submissions are reviewed"],
];

function HeroSearch({ guest }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [skill, setSkill] = useState("");

  function submit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (type) params.set("type", type);
    if (skill.trim()) params.set("skill", skill.trim().toLowerCase());
    // Guests are sent to log in by the route guard and come back to these filters afterwards.
    navigate(`/opportunities${params.size ? `?${params}` : ""}`);
  }

  return (
    <form onSubmit={submit} className="card-shadow mt-8 max-w-xl rounded-xl border border-slate-200 bg-white p-3">
      <label className="relative block">
        <span className="sr-only">Search opportunities</span>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search by title, organization or keyword" className="pl-10" />
      </label>
      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
        <Select value={type} onChange={(event) => setType(event.target.value)} aria-label="Type">
          <option value="">All types</option>
          {TYPES.map((value) => <option key={value} value={value}>{TYPE_META[value].label}</option>)}
        </Select>
        <Input value={skill} onChange={(event) => setSkill(event.target.value)} placeholder="Skill, e.g. python" aria-label="Skill" />
        <Button type="submit" icon={guest ? Lock : Search}>Search</Button>
      </div>
    </form>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const guest = !user;
  const navLinks = [["Browse", "/opportunities"], ["Tracker", "/applications"], ["Notifications", "/notifications"]];

  return (
    <div className="min-h-screen bg-ground">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-ground/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-8 text-lg font-medium text-slate-700 md:flex">
            {navLinks.map(([label, to]) => (
              <Link key={to} to={to} className="hover:text-navy-700">{label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Button to="/dashboard" size="lg">Go to dashboard</Button>
            ) : (
              <>
                <Button to="/login" variant="secondary" size="lg">Log in</Button>
                <Button to="/register" size="lg">Sign up</Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_72%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-5 pb-14 pt-12 lg:grid-cols-[1.1fr_480px] lg:pb-16 lg:pt-14">
          <div>
            <h1 className="font-display text-[44px] font-semibold leading-[1.04] tracking-tight text-ink sm:text-6xl">
              Discover. Apply. Track.
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-slate-600">
              Internships, jobs, hackathons, competitions and research openings for college students, with every deadline in one place.
            </p>

            <HeroSearch guest={guest} />

            {guest ? (
              <p className="mt-4 flex max-w-xl items-start gap-2 text-sm text-slate-500">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Listings are for signed-in students.{" "}
                  <Link to="/register" className="whitespace-nowrap font-medium text-navy-700 underline underline-offset-2 hover:text-navy-900">Create a free account</Link>
                  {" "}or{" "}
                  <Link to="/login" className="whitespace-nowrap font-medium text-navy-700 underline underline-offset-2 hover:text-navy-900">log in</Link>
                  {" "}to search, or to{" "}
                  <Link to="/submit" className="whitespace-nowrap font-medium text-navy-700 underline underline-offset-2 hover:text-navy-900">post an opportunity</Link>.
                </span>
              </p>
            ) : (
              <p className="mt-4 flex items-center gap-3 text-sm text-slate-500">
                Signed in as {user.name}.
                <Link to="/submit" className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline"><Plus className="h-3.5 w-3.5" /> Post an opportunity</Link>
              </p>
            )}
          </div>

          <div className="relative">
            <HeroScene />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Strip */}
      <section className="border-y border-slate-200 bg-white">
        <ul className="mx-auto grid max-w-6xl gap-5 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
          {STRIP.map(([Icon, title, text]) => (
            <li key={title} className="card-shadow flex flex-col items-start gap-4 border bg-slate-50/60 p-7 transition hover:-translate-y-0.5">
              <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-navy-100 text-navy-700"><Icon className="h-8 w-8" /></span>
              <span>
                <span className="block font-display text-xl font-semibold leading-snug text-slate-900">{title}</span>
                <span className="mt-1.5 block text-base leading-relaxed text-slate-600">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------------------------------------------------------- Featured */}
      <section className="mx-auto max-w-6xl px-5 pb-6 pt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Featured opportunities</h2>
            <p className="mt-1.5 text-sm text-slate-500">Sample listings, made up to show how real ones look.</p>
          </div>
          <Link to="/opportunities" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-navy-700 hover:text-navy-900">
            View all {guest ? <Lock className="h-3.5 w-3.5" /> : <ArrowRight className="h-4 w-4" />}
          </Link>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED.map((item) => <OpportunityCard key={item.id} item={item} preview />)}
        </div>
      </section>

      {/* ---------------------------------------------------------------- Types */}
      <section id="types" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="max-w-xl font-display text-3xl font-semibold tracking-tight text-ink">Look for the kind of opportunity you want</h2>
        <p className="mt-2 max-w-xl text-slate-600">Five types of listing, each with its own colour so you can tell them apart at a glance.</p>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {TYPES.map((type) => {
            const meta = TYPE_META[type];
            const Icon = meta.icon;
            return (
              <TiltCard key={type}>
                <Link to={`/opportunities?type=${type}`} className={`card-shadow flex h-full flex-col rounded-lg border border-l-4 border-slate-200 bg-white p-5 ${meta.edge}`}>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-md ${meta.tile}`}><Icon className="h-5 w-5" /></span>
                  <span className="mt-4 font-display text-lg font-semibold text-slate-900">{meta.plural}</span>
                  <span className="mt-1 text-sm leading-snug text-slate-600">{meta.blurb}</span>
                </Link>
              </TiltCard>
            );
          })}
        </div>
      </section>

      {/* ---------------------------------------------------------------- How it works */}
      <section id="how" className="scroll-mt-20 border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-xl font-display text-3xl font-semibold tracking-tight text-ink">From search to offer in three steps</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              ["Make a free account", "Sign up with your email. You get a student account, and you can submit listings from it too."],
              ["Search and save", "Filter by type, skill, remote or deadline. Save the listings you want to come back to."],
              ["Track each application", "Listings move from Saved to Applied to Interview as you go, with notes on each one."],
            ].map(([title, text], index) => (
              <li key={title} className="relative pl-14">
                <span className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border-2 border-navy-700 font-display text-lg font-semibold text-navy-800">{index + 1}</span>
                <h3 className="font-display text-xl font-semibold text-slate-900">{title}</h3>
                <p className="mt-1.5 leading-relaxed text-slate-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Features */}
      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 space-y-24 px-5 py-24">
        <FeatureRow title="Search that works the way students look" text="Combine keywords with type, skill, remote and closing-date filters. Add your skills to your profile and every listing shows how many of its required skills you already have.">
          <SearchIllustration />
        </FeatureRow>
        <FeatureRow reverse title="A tracker that asks the right questions" text="Tell it when you finish applying and when you hear back. Selected or not, every result lands in your archive, with notes and deadlines kept alongside.">
          <BoardIllustration />
        </FeatureRow>
        <FeatureRow title="Add listings the community should see" text="Found something good? Submit it from your student account. An admin reviews every submission before it goes live, and you get a notification with the decision.">
          <SubmissionIllustration />
        </FeatureRow>
      </section>

      {/* ---------------------------------------------------------------- Contribute */}
      <section id="contribute" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-24">
        <div className="relative overflow-hidden rounded-xl bg-navy-900 px-8 py-14 text-white sm:px-14">
          <div className="bg-grid absolute inset-0 opacity-[0.07] [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
          <div className="relative max-w-xl">
            <h2 className="font-display text-3xl font-semibold tracking-tight">Know an opening your classmates would want?</h2>
            <p className="mt-3 text-navy-100">Submit it for review. Once an admin approves it, it goes live for every student on the platform.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/submit" variant="inverse" size="lg" icon={guest ? Lock : Plus}>Submit an opportunity</Button>
              {guest && <Button to="/register" size="lg" className="border border-white/30 text-white hover:bg-white/10" variant="ghost">Create account</Button>}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Employers */}
      <section id="hiring" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-24">
        <div className="card-shadow flex flex-col gap-6 border bg-white px-8 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">Hiring students or fresh graduates?</h2>
            <p className="mt-2 text-slate-600">Create an employer account, post a job or internship, and review applications from one place. Employer listings go live straight away.</p>
          </div>
          <Button to="/register?role=employer" size="lg">Post a job</Button>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Footer banner */}
      <section className="px-5 pb-20 pt-6">
        <div className="keep-light mx-auto flex max-w-6xl flex-col items-start gap-8 rounded-2xl bg-gradient-to-br from-navy-700 to-navy-500 px-8 py-12 shadow-xl sm:px-14 sm:py-14 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">Your next opportunity is already listed.</h2>
            <p className="mt-3 text-lg leading-relaxed text-navy-50">Create a free account, add your skills and see which internships, jobs and hackathons fit you best.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button to="/register" size="lg" variant="inverse">Create free account</Button>
            <Button to="/login" size="lg" variant="ghost" className="border border-white/40 text-white hover:bg-white/10">Log in</Button>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function FeatureRow({ title, text, reverse = false, children }) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className={reverse ? "lg:order-2" : ""}>
        <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink">{title}</h2>
        <p className="mt-3 max-w-md text-[17px] leading-relaxed text-slate-600">{text}</p>
      </div>
      <div className={reverse ? "lg:order-1" : ""}>{children}</div>
    </div>
  );
}

// ---- Illustrations: small static mock-ups of the real screens, tilted toward the pointer on hover.

function SearchIllustration() {
  return (
    <TiltCard max={5}>
      <div className="card-shadow rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex h-10 items-center gap-2 rounded-md border border-slate-300 px-3 text-sm text-slate-500">
          <Search className="h-4 w-4" /> python internship
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-md bg-ink px-3 py-1.5 text-[13px] font-medium text-white">Internship</span>
          <span className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px] text-slate-700">Remote only</span>
          <span className="rounded-md border border-slate-300 px-3 py-1.5 text-[13px] text-slate-700">Closing soon</span>
        </div>
        {[["Data analyst intern", "Sample Analytics", "80% skill match"], ["ML research assistant", "Example Lab", "50% skill match"]].map(([title, org, match]) => (
          <div key={title} className="mt-3 flex items-center justify-between rounded-md border border-l-4 border-slate-200 border-l-sky-500 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">{title}</p>
              <p className="text-xs text-slate-500">{org}</p>
            </div>
            <Badge className="bg-navy-50 text-navy-800 ring-navy-200">{match}</Badge>
          </div>
        ))}
      </div>
    </TiltCard>
  );
}

function BoardIllustration() {
  const columns = [
    ["PLANNED", ["Open-source fellowship", "Design contest", "Hackathon in Pune"]],
    ["APPLIED", ["Frontend intern", "Data science intern"]],
    ["OFFERED", ["Research assistant", "Summer analyst"]],
  ];
  return (
    <TiltCard max={5}>
      <div className="card-shadow grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-100 p-4 pb-6">
        {columns.map(([status, cards]) => (
          <div key={status}>
            <p className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold text-slate-600">
              <span className={`h-2 w-2 rounded-full ${APPLICATION_META[status].bar}`} />
              {APPLICATION_META[status].label}
            </p>
            <div className="space-y-2">
              {cards.map((title, index) => (
                <div key={title} className={`rounded-md border border-slate-200 bg-white p-2.5 text-[12.5px] font-medium leading-snug text-slate-800 ${status === "APPLIED" && index === 0 ? "-rotate-2 shadow-lg" : "shadow-sm"}`}>
                  {status === "APPLIED" && index === 0 && <GripVertical className="mb-1 h-3 w-3 text-slate-400" />}
                  {title}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </TiltCard>
  );
}

function SubmissionIllustration() {
  return (
    <TiltCard max={5}>
      <div className="card-shadow rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <TypeBadge type="COMPETITION" />
            <p className="mt-2.5 text-[15px] font-semibold text-slate-900">Inter-college robotics contest</p>
            <p className="text-sm text-slate-500">Sample Tech Club</p>
          </div>
          <Badge className={REVIEW_META.PENDING.badge}>{REVIEW_META.PENDING.label}</Badge>
        </div>
        <div className="mt-4 rounded-md bg-slate-50 p-3 text-[13px] leading-relaxed text-slate-600">
          An admin checks the details and the apply link, then approves or rejects it. You will get a notification either way.
        </div>
        <div className="mt-3 flex items-center gap-2 text-[13px] text-emerald-700">
          <Check className="h-4 w-4" /> Approved listings appear for all students
        </div>
      </div>
    </TiltCard>
  );
}