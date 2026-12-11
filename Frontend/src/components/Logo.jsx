import { Link } from "react-router-dom";

export default function Logo({ to = "/", onDark = false }) {
  return (
    <Link to={to} className={`inline-flex items-center font-display text-[22px] font-extrabold leading-none tracking-tight ${onDark ? "text-white" : "text-black"}`}>
      <img src="/NextGrow_ Learn, Grow, Achieve.png" alt="GrowNext" className="h-9 w-9 rounded-full" />
      GrowNext
    </Link>
  );
}