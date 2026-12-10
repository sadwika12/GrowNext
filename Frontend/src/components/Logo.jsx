import { Link } from "react-router-dom";



export default function Logo({ to = "/", light = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5">
      <img src="/jobportal.webp" alt="GrowNext" className="h-9 w-8 rounded-full" />
      <span className={`font-display text-[25px] font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>GrowNext</span>
    </Link>
  );
}