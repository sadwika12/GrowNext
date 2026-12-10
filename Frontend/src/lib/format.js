import { Briefcase, Building2, Code2, FlaskConical, Trophy } from "lucide-react";

// Tailwind only generates classes it can see as complete strings, so each style is written out in full.
export const TYPE_META = {
  INTERNSHIP: {
    label: "Internship",
    plural: "Internships",
    blurb: "Summer and semester roles with real teams.",
    icon: Briefcase,
    badge: "bg-sky-50 text-sky-800 ring-sky-200",
    edge: "border-l-sky-500",
    tile: "bg-sky-100 text-sky-700",
  },
  JOB: {
    label: "Job",
    plural: "Jobs",
    blurb: "Entry-level and graduate openings.",
    icon: Building2,
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    edge: "border-l-emerald-500",
    tile: "bg-emerald-100 text-emerald-700",
  },
  HACKATHON: {
    label: "Hackathon",
    plural: "Hackathons",
    blurb: "Build something in a weekend.",
    icon: Code2,
    badge: "bg-orange-50 text-orange-800 ring-orange-200",
    edge: "border-l-orange-500",
    tile: "bg-orange-100 text-orange-700",
  },
  COMPETITION: {
    label: "Competition",
    plural: "Competitions",
    blurb: "Coding contests and challenges.",
    icon: Trophy,
    badge: "bg-rose-50 text-rose-800 ring-rose-200",
    edge: "border-l-rose-500",
    tile: "bg-rose-100 text-rose-700",
  },
  RESEARCH: {
    label: "Research",
    plural: "Research",
    blurb: "Labs and projects looking for students.",
    icon: FlaskConical,
    badge: "bg-violet-50 text-violet-800 ring-violet-200",
    edge: "border-l-violet-500",
    tile: "bg-violet-100 text-violet-700",
  },
};
export const TYPES = Object.keys(TYPE_META);

export const APPLICATION_STATUSES = ["PLANNED", "APPLIED", "INTERVIEWING", "OFFERED", "REJECTED", "WITHDRAWN"];
export const APPLICATION_META = {
  PLANNED: { label: "Planned", badge: "bg-slate-100 text-slate-700 ring-slate-200", bar: "bg-slate-400" },
  APPLIED: { label: "Applied", badge: "bg-sky-50 text-sky-800 ring-sky-200", bar: "bg-sky-500" },
  INTERVIEWING: { label: "Interviewing", badge: "bg-amber-50 text-amber-800 ring-amber-200", bar: "bg-amber-500" },
  OFFERED: { label: "Offered", badge: "bg-emerald-50 text-emerald-800 ring-emerald-200", bar: "bg-emerald-500" },
  REJECTED: { label: "Rejected", badge: "bg-rose-50 text-rose-800 ring-rose-200", bar: "bg-rose-500" },
  WITHDRAWN: { label: "Withdrawn", badge: "bg-slate-100 text-slate-600 ring-slate-200", bar: "bg-slate-300" },
};

export const REVIEW_META = {
  PENDING: { label: "Pending review", badge: "bg-amber-50 text-amber-800 ring-amber-200" },
  APPROVED: { label: "Approved", badge: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  REJECTED: { label: "Not accepted", badge: "bg-rose-50 text-rose-800 ring-rose-200" },
};

export const LISTING_STATUS_META = {
  PUBLISHED: { label: "Published", badge: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  DRAFT: { label: "Draft", badge: "bg-slate-100 text-slate-700 ring-slate-200" },
  ARCHIVED: { label: "Archived", badge: "bg-rose-50 text-rose-800 ring-rose-200" },
};

export const REPORT_REASONS = {
  EXPIRED: "The listing has expired",
  WRONG_INFO: "Some details are wrong",
  BROKEN_LINK: "The apply link is broken",
  SPAM: "Spam, or not a real opportunity",
  OTHER: "Something else",
};

export const ROLE_LABELS = { STUDENT: "Student", CONTRIBUTOR: "Contributor", EMPLOYER: "Employer", ADMIN: "Admin" };

// Applications made through OpportunityHub itself; the employer moves them along.
export const JOB_APPLICATION_STEPS = ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "HIRED"];
export const JOB_APPLICATION_META = {
  SUBMITTED: { label: "Applied", badge: "bg-sky-50 text-sky-800 ring-sky-200" },
  UNDER_REVIEW: { label: "Under review", badge: "bg-amber-50 text-amber-800 ring-amber-200" },
  SHORTLISTED: { label: "Shortlisted", badge: "bg-violet-50 text-violet-800 ring-violet-200" },
  HIRED: { label: "Hired", badge: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  REJECTED: { label: "Not selected", badge: "bg-rose-50 text-rose-800 ring-rose-200" },
};

// ---------------------------------------------------------------- Dates

const DAY = 86_400_000;

export function formatDate(iso, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "No deadline";
  return new Date(iso).toLocaleDateString("en-IN", options);
}

export function daysLeft(iso) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / DAY);
}

// tone: none | ok | soon | urgent | expired
export function deadlineInfo(iso) {
  const days = daysLeft(iso);
  if (days === null) return { days: null, tone: "none", text: "No deadline" };
  if (days < 0) return { days, tone: "expired", text: "Closed" };
  if (days === 0) return { days, tone: "urgent", text: "Closes today" };
  const tone = days <= 3 ? "urgent" : days <= 14 ? "soon" : "ok";
  return { days, tone, text: `${days} ${days === 1 ? "day" : "days"} left` };
}

export function timeAgo(iso) {
  const seconds = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return formatDate(iso);
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

// <input type="date"> works with local "YYYY-MM-DD" strings.
export function toDateInput(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export const dateInputToIso = (value) => new Date(`${value}T23:59:00`).toISOString();