import { useState } from "react";
import { Briefcase, GraduationCap } from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { getErrorMessage, getFieldErrors } from "../api/client.js";
import AuthLayout from "../components/AuthLayout.jsx";
import PasswordInput from "../components/PasswordInput.jsx";
import Button from "../components/ui/Button.jsx";
import { Field, Input } from "../components/ui/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";

// 0 = too short, 1 = okay, 2 = good, 3 = strong
function passwordScore(password) {
  if (password.length < 8) return 0;
  let score = 1;
  if (/[a-zA-Z]/.test(password) && /\d/.test(password)) score += 1;
  if (password.length >= 12) score += 1;
  return score;
}
const SCORE_LABELS = ["Use at least 8 characters", "Okay", "Good", "Strong"];
const SCORE_COLORS = ["bg-slate-300", "bg-rose-500", "bg-amber-500", "bg-emerald-500"];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  const [form, setForm] = useState({ name: "", email: "", password: "", role: params.get("role") === "employer" ? "EMPLOYER" : "STUDENT", companyName: "" });
  const isEmployer = form.role === "EMPLOYER";
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const score = passwordScore(form.password);
  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setFormError("");
    setFieldErrors({});
    try {
      // Only send the company name for employers; the API rejects empty optional fields.
      const body = { name: form.name, email: form.email, password: form.password, role: form.role };
      if (isEmployer) body.companyName = form.companyName;
      await register(body);
      navigate("/login", { replace: true, state: { from: location.state?.from, email: form.email, created: true } });
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout heading={isEmployer ? "Post a job and meet students who fit it." : "One account to search, save and track."} text={isEmployer ? "Employer listings go live straight away. Applications arrive in one place where you can shortlist and hire." : "A student account lets you search, apply, track and also submit opportunities you find."}>
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Create your account</h1>
      <p className="mt-1.5 text-slate-600">It is free and takes about a minute.</p>

      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
        {[["STUDENT", "I am a student", "Find and apply", GraduationCap], ["EMPLOYER", "I am hiring", "Post jobs", Briefcase]].map(([value, title, text, Icon]) => (
          <button key={value} type="button" role="radio" aria-checked={form.role === value} onClick={() => setForm({ ...form, role: value })}
            className={`flex items-center gap-3 rounded-lg border p-3.5 text-left transition ${form.role === value ? "border-navy-600 bg-navy-50 ring-2 ring-navy-600/20" : "border-slate-300 bg-white hover:border-slate-400"}`}>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${form.role === value ? "bg-navy-700 text-white" : "bg-slate-100 text-slate-600"}`}><Icon className="h-[18px] w-[18px]" /></span>
            <span><span className="block text-sm font-semibold text-slate-900">{title}</span><span className="block text-xs text-slate-500">{text}</span></span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        {formError && !Object.keys(fieldErrors).length && (
          <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{formError}</p>
        )}
        <Field label="Full name" htmlFor="name" error={fieldErrors.name}>
          <Input id="name" name="name" value={form.name} onChange={handleChange} autoComplete="name" placeholder="Asha Rao" autoFocus />
        </Field>
        {isEmployer && (
          <Field label="Company name" htmlFor="companyName" error={fieldErrors.companyName}>
            <Input id="companyName" name="companyName" value={form.companyName} onChange={handleChange} autoComplete="organization" placeholder="Acme Technologies" />
          </Field>
        )}
        <Field label="Email" htmlFor="email" error={fieldErrors.email}>
          <Input id="email" type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" placeholder={isEmployer ? "you@company.com" : "you@college.edu"} />
        </Field>
        <Field label="Password" htmlFor="password" error={fieldErrors.password}>
          <PasswordInput id="password" name="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
          <div className="mt-2.5 flex items-center gap-3">
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((segment) => (
                <span key={segment} className={`h-1 flex-1 rounded-full transition-colors ${score >= segment ? SCORE_COLORS[score] : "bg-slate-200"}`} />
              ))}
            </div>
            <span className="w-44 text-right text-xs text-slate-500">{form.password ? SCORE_LABELS[score] : "8 to 72 characters"}</span>
          </div>
        </Field>
        <Button type="submit" size="lg" loading={submitting} className="w-full">Create account</Button>
      </form>

      <p className="mt-7 text-sm text-slate-600">
        Already have an account?{" "}
        <Link to="/login" state={location.state} className="font-medium text-navy-700 underline underline-offset-2 hover:text-navy-900">Log in</Link>
      </p>
    </AuthLayout>
  );
}