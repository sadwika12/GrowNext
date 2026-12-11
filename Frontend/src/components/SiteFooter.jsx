import { Link } from "react-router-dom";
import Button from "./ui/Button.jsx";
import Logo from "./Logo.jsx";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      ["Browse all", "/opportunities"],
      ["Internships", "/opportunities?type=INTERNSHIP"],
      ["Jobs", "/opportunities?type=JOB"],
      ["Hackathons", "/opportunities?type=HACKATHON"],
      ["Competitions", "/opportunities?type=COMPETITION"],
      ["Research", "/opportunities?type=RESEARCH"],
    ],
  },
  {
    title: "For students",
    links: [
      ["Create an account", "/register"],
      ["Add your skills", "/profile"],
      ["Track applications", "/applications"],
      ["Submit an opportunity", "/submit"],
      ["Log in", "/login"],
    ],
  },
  {
    title: "For employers",
    links: [
      ["Employer sign up", "/register?role=employer"],
      ["Post a job", "/employer/jobs/new"],
      ["Review applications", "/employer/applications"],
      ["Employer log in", "/login"],
    ],
  },
];

// Full-width dark footer: brand, three link columns and a call to action, with a small legal line underneath.
export default function SiteFooter() {
  return (
    <footer className="keep-light w-full bg-[#050b21] text-white">
      <div className="mx-auto max-w-6xl px-5 pb-8 pt-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo onDark />
            <p className="mt-4 text-[15px] leading-relaxed text-navy-100">
              One place for internships, jobs, hackathons and research openings, with a tracker for everything you apply to.
            </p>
            <Button to="/register" variant="inverse" size="lg" className="mt-6">Get started free</Button>
          </div>

          {COLUMNS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="font-display text-base font-semibold text-white">{title}</h2>
              <ul className="mt-4 space-y-3">
                {links.map(([label, to]) => (
                  <li key={label}>
                    <Link to={to} className="text-[15px] text-navy-100 transition hover:text-white hover:underline">{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/15 pt-6 text-sm text-navy-200 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} GrowNext. A student project.</p>
          <p>The listings on this page are made-up samples.</p>
        </div>
      </div>
    </footer>
  );
}