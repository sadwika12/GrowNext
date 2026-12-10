import { Clock } from "lucide-react";
import { deadlineInfo } from "../lib/format.js";

// The marker-yellow "sticker" that makes deadlines the first thing you see on a listing.
export default function DeadlineSticker({ deadline }) {
  const info = deadlineInfo(deadline);
  if (info.tone === "none") return <span className="text-xs text-slate-500">No deadline</span>;
  if (info.tone === "expired") return <span className="text-xs text-slate-400">Closed</span>;
  if (info.tone === "ok") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
        <Clock className="h-3.5 w-3.5" />
        {info.text}
      </span>
    );
  }
  const tone = info.tone === "urgent" ? "bg-rose-100 text-rose-800" : "bg-marker text-ink";
  return (
    <span className={`inline-flex -rotate-1 items-center gap-1 rounded-[3px] px-2 py-0.5 text-xs font-semibold shadow-[0_1px_0_rgb(18_26_43/0.12)] ${tone}`}>
      <Clock className="h-3 w-3" />
      {info.text}
    </span>
  );
}
