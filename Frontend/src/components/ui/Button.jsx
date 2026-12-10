import { Link } from "react-router-dom";
import Spinner from "./Spinner.jsx";

const variants = {
  primary: "bg-gradient-to-b from-navy-600 to-navy-700 text-white shadow-[0_1px_2px_rgb(13_23_58/0.3),inset_0_1px_0_rgb(255_255_255/0.14)] hover:from-navy-700 hover:to-navy-800",
  secondary: "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 shadow-sm",
  ghost: "text-slate-700 hover:bg-slate-200/60",
  danger: "bg-rose-600 text-white hover:bg-rose-700 shadow-sm",
  inverse: "bg-white text-navy-900 hover:bg-navy-50 shadow-sm",
};

const sizes = {
  sm: "h-8 gap-1.5 px-3 text-[13px]",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2.5 px-6 text-[15px]",
};

// One button for everything. Pass `to` for an in-app link, `href` for an external one.
export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon: Icon,
  to,
  href,
  className = "",
  children,
  disabled,
  ...rest
}) {
  const classes = `inline-flex select-none items-center justify-center rounded-lg font-medium transition active:translate-y-px disabled:pointer-events-none disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`;
  const content = (
    <>
      {loading ? <Spinner /> : Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      {children}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={classes} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button type="button" className={classes} disabled={disabled || loading} {...rest}>
      {content}
    </button>
  );
}