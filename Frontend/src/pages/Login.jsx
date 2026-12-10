import { CheckCircle2, Lock } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getErrorMessage, getFieldErrors } from "../api/client.js";
import AuthLayout from "../components/AuthLayout.jsx";
import PasswordInput from "../components/PasswordInput.jsx";
import Button from "../components/ui/Button.jsx";
import { Field, Input } from "../components/ui/Field.jsx";
import { destination } from "../lib/routes.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const reason = location.state?.reason; // e.g. "Log in to browse opportunities."

  const [form, setForm] = useState({ email: location.state?.email ?? "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setFormError("");
    setFieldErrors({});
    try {
      const loggedIn = await login(form);
      navigate(destination(loggedIn, from), { replace: true });
    } catch (error) {
      setFieldErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout heading="Your next opportunity is probably already listed." text="Log in to search listings, save the ones you like and keep track of every application.">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Log in</h1>
      <p className="mt-1.5 text-slate-600">Use the email and password you registered with.</p>

      {location.state?.created && (
        <div role="status" className="mt-6 flex items-start gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          Your account is ready. Log in to continue.
        </div>
      )}

      {reason && (
        <div className="mt-6 flex items-start gap-2.5 rounded-md border border-navy-200 bg-navy-50 px-3.5 py-3 text-sm text-navy-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          {reason}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        {formError && !Object.keys(fieldErrors).length && (
          <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">{formError}</p>
        )}
        <Field label="Email" htmlFor="email" error={fieldErrors.email}>
          <Input id="email" type="email" name="email" value={form.email} onChange={handleChange} autoComplete="email" placeholder="you@college.edu" autoFocus />
        </Field>
        <Field label="Password" htmlFor="password" error={fieldErrors.password}>
          <PasswordInput id="password" name="password" value={form.password} onChange={handleChange} autoComplete="current-password" />
        </Field>
        <Button type="submit" size="lg" loading={submitting} className="w-full">Log in</Button>
      </form>

      <p className="mt-7 text-sm text-slate-600">
        New here?{" "}
        <Link to="/register" state={location.state} className="font-medium text-navy-700 underline underline-offset-2 hover:text-navy-900">Create an account</Link>
      </p>
    </AuthLayout>
  );
}