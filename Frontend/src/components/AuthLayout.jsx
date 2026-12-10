import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import HeroScene from "./HeroScene.jsx";
import Logo from "./Logo.jsx";

// Shared frame for login and register: navy panel with the 3D cards on the left, the form on the right.
export default function AuthLayout({ heading, text, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-10 text-white lg:flex">
        <div className="bg-grid absolute inset-0 opacity-[0.06]" />
        <div className="relative">
          <Logo light />
          <h2 className="mt-14 max-w-md font-display text-[34px] font-semibold leading-tight tracking-tight">{heading}</h2>
          <p className="mt-3 max-w-md leading-relaxed text-navy-100">{text}</p>
        </div>
        <div className="relative mb-6 mt-4">
          <HeroScene compact />
        </div>
      </aside>

      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" /> Back to home
          </Link>
          <div className="lg:hidden"><Logo /></div>
        </div>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}
