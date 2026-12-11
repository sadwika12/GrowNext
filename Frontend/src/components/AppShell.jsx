import {
  ArrowLeft, Bell, Briefcase, ClipboardCheck, FilePlus2, Flag, Gauge, Inbox, KanbanSquare, LayoutDashboard, ListChecks, LogOut, Menu, Moon, PlusCircle, Search, Settings, Sun, User, Users,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { listNotifications, markAllRead } from "../api/notifications.js";
import { listOpportunities } from "../api/opportunities.js";
import { useDebounce } from "../hooks/useDebounce.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useApplyTheme, useTheme } from "../context/ThemeContext.jsx";
import { homePath } from "../lib/routes.js";
import { ROLE_LABELS, TYPE_META, initials, timeAgo } from "../lib/format.js";
import Logo from "./Logo.jsx";

const ACCOUNT = [
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/settings", label: "Settings", icon: Settings },
];

const STUDENT_NAV = [
  {
    items: [
      { to: "/dashboard", label: "Home", icon: LayoutDashboard },
      { to: "/opportunities", label: "Browse opportunities", icon: Search },
      { to: "/my-applications", label: "My applications", icon: ClipboardCheck },
      { to: "/applications", label: "Tracker", icon: KanbanSquare },
    ],
  },
  { title: "Contribute", items: [{ to: "/submit", label: "Submit an opportunity", icon: PlusCircle }] },
  { title: "Account", items: [{ to: "/profile", label: "Profile and skills", icon: User }, ...ACCOUNT] },
];

const EMPLOYER_NAV = [
  {
    items: [
      { to: "/employer", label: "Home", icon: LayoutDashboard, end: true },
      { to: "/employer/jobs", label: "My job listings", icon: Briefcase },
      { to: "/employer/jobs/new", label: "Post a job", icon: FilePlus2 },
      { to: "/employer/applications", label: "Applications", icon: Inbox },
    ],
  },
  { title: "Account", items: ACCOUNT },
];

const ADMIN_NAV = [
  {
    items: [
      { to: "/admin", label: "Dashboard", icon: Gauge, end: true },
      { to: "/admin/opportunities", label: "Manage listings", icon: ListChecks },
      { to: "/admin/submissions", label: "Submissions", icon: Inbox },
      { to: "/admin/reports", label: "Reports", icon: Flag },
      { to: "/admin/users", label: "Users", icon: Users },
    ],
  },
  { title: "Account", items: [{ to: "/settings", label: "Settings", icon: Settings }] },
];

const NAV_BY_ROLE = { ADMIN: ADMIN_NAV, EMPLOYER: EMPLOYER_NAV };

function SidebarContent() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const groups = NAV_BY_ROLE[user.role] ?? STUDENT_NAV;

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] shrink-0 items-center border-b border-slate-200 bg-white px-5"><Logo to={homePath(user)} /></div>
      <nav className="flex-1 space-y-7 overflow-y-auto px-3 pb-6 pt-3">
        {groups.map((group, index) => (
          <div key={group.title ?? index}>
            {group.title && <p className="mb-2 px-3 text-xs font-semibold text-navy-300/70">{group.title}</p>}
            <ul className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                        isActive ? "bg-white/10 font-semibold text-white before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-marker" : "text-navy-200 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg bg-white/5 p-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-600 text-sm font-semibold text-white">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-navy-300">{ROLE_LABELS[user.role]}</p>
          </div>
          <button onClick={handleLogout} className="rounded-md p-2 text-navy-300 hover:bg-white/10 hover:text-white" aria-label="Log out" title="Log out">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ items: [], unread: 0 });
  const wrapper = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    listNotifications({ limit: 5 })
      .then(({ items, meta }) => setState({ items, unread: meta.unreadCount }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => !wrapper.current?.contains(event.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  async function handleMarkAll() {
    await markAllRead().catch(() => {});
    load();
  }

  return (
    <div ref={wrapper} className="relative">
      <button
        onClick={() => { setOpen((value) => !value); if (!open) load(); }}
        className="relative rounded-md p-2 text-slate-600 hover:bg-slate-200/60"
        aria-label={`Notifications${state.unread ? `, ${state.unread} unread` : ""}`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {state.unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white">{state.unread > 9 ? "9+" : state.unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] animate-modal-in overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            {state.unread > 0 && <button onClick={handleMarkAll} className="text-[13px] font-medium text-navy-700 hover:underline">Mark all as read</button>}
          </div>
          {state.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">Nothing yet. Decisions on your submissions show up here.</p>
          ) : (
            <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
              {state.items.map((item) => (
                <li key={item.id} className={`px-4 py-3 text-sm ${item.isRead ? "text-slate-500" : "bg-navy-50/50 text-slate-800"}`}>
                  <p className="leading-snug">{item.message}</p>
                  <p className="mt-1 text-xs text-slate-400">{timeAgo(item.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => { setOpen(false); navigate("/notifications"); }} className="block w-full border-t border-slate-200 px-4 py-2.5 text-center text-[13px] font-medium text-slate-700 hover:bg-slate-50">
            See all notifications
          </button>
        </div>
      )}
    </div>
  );
}

function ThemeToggle() {
  const { resolved, setMode } = useTheme();
  const dark = resolved === "dark";
  return (
    <button onClick={() => setMode(dark ? "light" : "dark")} className="rounded-md p-2 text-slate-600 hover:bg-slate-200/60" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}>
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

function SearchBox({ inputRef }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState(null);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef(null);
  const text = query.trim();
  const debounced = useDebounce(text, 250);

  useEffect(() => {
    if (debounced.length < 2) { setResults(null); return undefined; }
    let stale = false;
    listOpportunities({ q: debounced, limit: 6 })
      .then(({ items }) => { if (!stale) { setResults(items); setActive(-1); } })
      .catch(() => { if (!stale) setResults([]); });
    return () => { stale = true; };
  }, [debounced]);

  useEffect(() => {
    const onDown = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const showList = open && text.length >= 2;
  const items = results ?? [];

  function goToResults() {
    navigate(text ? `/opportunities?q=${encodeURIComponent(text)}` : "/opportunities");
    setOpen(false);
    inputRef.current?.blur();
  }
  function openItem(item) {
    navigate(`/opportunities/${item.id}`);
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  }
  function onKeyDown(event) {
    if (event.key === "Escape") { setOpen(false); return; }
    if (!showList || items.length === 0) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => (i + 1) % items.length); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => (i <= 0 ? items.length - 1 : i - 1)); }
  }
  function onSubmit(event) {
    event.preventDefault();
    if (showList && active >= 0 && items[active]) openItem(items[active]);
    else goToResults();
  }

  return (
    <div ref={wrapRef} className="relative w-full max-w-2xl">
      <form onSubmit={onSubmit} role="search">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={showList}
          aria-autocomplete="list"
          autoComplete="off"
          aria-label="Search opportunities"
          placeholder="Search internships, jobs, hackathons and more"
          className="h-12 w-full rounded-full border border-slate-300 bg-white pl-11 pr-12 text-[15px] shadow-sm placeholder:text-slate-400 focus:border-navy-500 focus:outline-none focus:ring-4 focus:ring-navy-500/15"
        />
        <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 text-[11px] text-slate-400 sm:block">/</kbd>
      </form>
      {showList && (
        <div className="card-shadow absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {results === null && <p className="px-4 py-3 text-sm text-slate-500">Searching...</p>}
          {results && items.length === 0 && <p className="px-4 py-3 text-sm text-slate-500">No matches for "{text}". Try a different word.</p>}
          {items.length > 0 && (
            <ul role="listbox">
              {items.map((item, index) => {
                const meta = TYPE_META[item.type];
                const Icon = meta.icon;
                return (
                  <li key={item.id} role="option" aria-selected={index === active}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => openItem(item)}
                      onMouseEnter={() => setActive(index)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${index === active ? "bg-slate-100" : "hover:bg-slate-50"}`}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${meta.tile}`}><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-900">{item.title}</span>
                        <span className="block truncate text-[13px] text-slate-500">{item.organization}, {meta.label}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {items.length > 0 && (
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={goToResults} className="w-full border-t border-slate-100 px-4 py-2.5 text-left text-sm font-medium text-navy-700 hover:bg-slate-50">
              See all results for "{text}"
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function BackButton() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const home = homePath(user);
  if (pathname === home) return null;
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(home));
  return (
    <button type="button" onClick={goBack} className="mb-5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-200/60 hover:text-slate-900">
      <ArrowLeft className="h-4 w-4" /> Back
    </button>
  );
}

export default function AppShell() {
  useApplyTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isStudent = user.role === "STUDENT" || user.role === "CONTRIBUTOR";

  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Press "/" anywhere to jump to the search box.
  useEffect(() => {
    const onKey = (event) => {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="keep-light fixed inset-y-0 left-0 z-30 hidden w-64 bg-navy-950 lg:block">
        <SidebarContent />
      </aside>

      {menuOpen && <div className="fixed inset-0 z-40 animate-fade-in bg-ink/40 lg:hidden" onClick={() => setMenuOpen(false)} />}
      <aside className={`keep-light fixed inset-y-0 left-0 z-50 w-64 bg-navy-950 transition-transform duration-200 lg:hidden ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-20 flex h-[72px] items-center gap-3 border-b border-slate-200/70 bg-white/70 px-4 backdrop-blur-md sm:px-6">
        <button onClick={() => setMenuOpen(true)} className="rounded-md p-2 text-slate-600 hover:bg-slate-200/60 lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex flex-1 justify-center">
          {isStudent ? (
            <SearchBox inputRef={searchRef} />
          ) : (
            <p className="text-lg font-bold text-slate-600">{user.role === "EMPLOYER" ? user.companyName ?? "Employer area" : "Admin area"}</p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {user.role !== "ADMIN" && <NotificationBell />}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-9 sm:px-6">
        <BackButton />
        <Outlet />
      </main>
    </div>
  );
}