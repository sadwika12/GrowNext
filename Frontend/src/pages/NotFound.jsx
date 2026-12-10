import Button from "../components/ui/Button.jsx";
import Logo from "../components/Logo.jsx";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Logo />
      <h1 className="mt-10 font-display text-5xl font-semibold text-ink">Page not found</h1>
      <p className="mt-3 max-w-sm text-slate-600">The page you are looking for does not exist, or it has moved.</p>
      <div className="mt-7 flex gap-3">
        <Button to="/">Go to home</Button>
        <Button to="/dashboard" variant="secondary">Open dashboard</Button>
      </div>
    </div>
  );
}
