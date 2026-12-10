import { Building2, MapPin, Wifi } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { APPLICATION_META, JOB_APPLICATION_META, TYPE_META } from "../lib/format.js";
import DeadlineSticker from "./DeadlineSticker.jsx";
import SaveButton from "./SaveButton.jsx";
import { Badge, TypeBadge } from "./ui/Badge.jsx";

// A listing as an index card: coloured type edge on the left, deadline sticker at the bottom.
// The title link is stretched over the whole card (after:absolute) so the save button stays a real,
// separate button on top of it.
export default function OpportunityCard({ item, onSaveChange, preview = false }) {
  const [saved, setSaved] = useState(item.isSaved ?? false);
  const meta = TYPE_META[item.type];
  const skills = item.skills ?? [];

  function handleSaveChange(next) {
    setSaved(next);
    onSaveChange?.(item.id, next);
  }

  return (
    <article
      className={`card-shadow relative flex flex-col rounded-lg border border-l-4 border-slate-200 bg-white p-5 transition duration-200 ${meta?.edge ?? ""} ${
        preview ? "" : "hover:-translate-y-0.5 hover:border-slate-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <TypeBadge type={item.type} />
        {!preview && <SaveButton opportunityId={item.id} saved={saved} onChange={handleSaveChange} />}
      </div>

      <h3 className="mt-3 text-[15.5px] font-semibold leading-snug text-slate-900">
        {preview ? (
          item.title || "Your opportunity title"
        ) : (
          <Link to={`/opportunities/${item.id}`} className="after:absolute after:inset-0 after:content-[''] hover:text-navy-800">
            {item.title}
          </Link>
        )}
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        {item.organization || "Organization"}
      </p>

      {skills.length > 0 && (
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {skills.slice(0, 3).map((skill) => (
            <span key={skill} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              {skill}
            </span>
          ))}
          {skills.length > 3 && <span className="px-1 py-0.5 text-xs text-slate-400">+{skills.length - 3} more</span>}
        </div>
      )}

      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-slate-100 pt-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            {item.isRemote ? <Wifi className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
            {item.isRemote ? "Remote" : item.location || "Location not listed"}
          </span>
          <DeadlineSticker deadline={item.deadline} />
        </div>
      </div>

      {(item.matchPercent !== null && item.matchPercent !== undefined) || item.applicationStatus || item.acceptsApplications ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.matchPercent !== null && item.matchPercent !== undefined && (
            <Badge className="bg-navy-50 text-navy-800 ring-navy-200">{item.matchPercent}% skill match</Badge>
          )}
          {item.acceptsApplications && (
            item.jobApplicationStatus
              ? <Badge className={JOB_APPLICATION_META[item.jobApplicationStatus].badge}>{JOB_APPLICATION_META[item.jobApplicationStatus].label}</Badge>
              : <Badge className="bg-emerald-50 text-emerald-800 ring-emerald-200">Apply here</Badge>
          )}
          {item.applicationStatus && <Badge className={APPLICATION_META[item.applicationStatus].badge}>{APPLICATION_META[item.applicationStatus].label}</Badge>}
        </div>
      ) : null}
    </article>
  );
}