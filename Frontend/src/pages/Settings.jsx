import { Check, LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import Button from "../components/ui/Button.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { ROLE_LABELS, initials } from "../lib/format.js";

const MODES = [
  { value: "light", label: "Light", text: "Bright and clean", icon: Sun, swatch: "bg-gradient-to-br from-white to-slate-200" },
  { value: "dark", label: "Dark", text: "Easy on the eyes at night", icon: Moon, swatch: "bg-gradient-to-br from-[#1c2748] to-[#0a1124]" },
  { value: "system", label: "System", text: "Match your device", icon: Monitor, swatch: "bg-gradient-to-r from-white to-[#0a1124]" },
];

export default function Settings() {
  const { user, logout } = useAuth();
  const { mode, setMode } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" description="Choose how OpportunityHub looks and check which account you are using." />

      <section className="card-shadow border bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900">Appearance</h2>
        <p className="mt-1 text-sm text-slate-500">The choice is saved in this browser.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Colour mode">
          {MODES.map(({ value, label, text, icon: Icon, swatch }) => {
            const active = mode === value;
            return (
              <button key={value} role="radio" aria-checked={active} onClick={() => setMode(value)}
                className={`relative rounded-lg border p-3 text-left transition ${active ? "border-navy-600 ring-2 ring-navy-600/25" : "border-slate-200 hover:border-slate-300"}`}>
                <span className={`block h-16 rounded-md border border-slate-200 ${swatch}`} />
                <span className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-900"><Icon className="h-4 w-4" /> {label}</span>
                <span className="text-xs text-slate-500">{text}</span>
                {active && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-navy-700 text-white"><Check className="h-3 w-3" /></span>}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card-shadow mt-6 border bg-white p-6">
        <h2 className="font-display text-lg font-semibold text-slate-900">Account</h2>
        <div className="mt-5 flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-100 font-display text-lg font-semibold text-navy-800">{initials(user.name)}</span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
          </div>
        </div>
        <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Account type</dt><dd className="mt-0.5 font-medium text-slate-900">{ROLE_LABELS[user.role]}</dd></div>
          {user.companyName && <div><dt className="text-slate-500">Company</dt><dd className="mt-0.5 font-medium text-slate-900">{user.companyName}</dd></div>}
        </dl>
        <div className="mt-6 border-t border-slate-100 pt-5">
          <Button variant="secondary" icon={LogOut} onClick={async () => { await logout(); navigate("/"); }}>Log out</Button>
        </div>
      </section>
    </div>
  );
}