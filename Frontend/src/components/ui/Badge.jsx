import { TYPE_META } from "../../lib/format.js";

export function Badge({ className = "", children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>{children}</span>
  );
}

export function TypeBadge({ type }) {
  const meta = TYPE_META[type];
  if (!meta) return null;
  const Icon = meta.icon;
  return (
    <Badge className={meta.badge}>
      <Icon className="h-3 w-3" />
      {meta.label}
    </Badge>
  );
}
