import { Bookmark } from "lucide-react";
import { useState } from "react";
import { getErrorMessage } from "../api/client.js";
import { saveOpportunity, unsaveOpportunity } from "../api/opportunities.js";
import { useToast } from "../context/ToastContext.jsx";
import Button from "./ui/Button.jsx";

// Optimistic: the bookmark flips instantly, and flips back with a message if the server says no.
// `saved` and `onChange` are controlled by the parent so lists and detail pages stay in sync.
export default function SaveButton({ opportunityId, saved, onChange, variant = "icon" }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(false);

  async function toggle(event) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    const next = !saved;
    setBusy(true);
    onChange(next);
    if (next) {
      setPop(true);
      setTimeout(() => setPop(false), 400);
    }
    try {
      await (next ? saveOpportunity(opportunityId) : unsaveOpportunity(opportunityId));
    } catch (error) {
      onChange(!next);
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const icon = <Bookmark className={`h-[18px] w-[18px] ${saved ? "fill-current" : ""} ${pop ? "animate-pop" : ""}`} />;

  if (variant === "full") {
    return (
      <Button variant="secondary" onClick={toggle} className={saved ? "!border-navy-300 !bg-navy-50 !text-navy-800" : ""}>
        {icon}
        {saved ? "Saved" : "Save for later"}
      </Button>
    );
  }
  return (
    <button
      onClick={toggle}
      aria-label={saved ? "Remove from saved" : "Save opportunity"}
      aria-pressed={saved}
      className={`relative z-10 -mr-1 -mt-1 rounded-md p-1.5 transition ${saved ? "text-navy-700" : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"}`}
    >
      {icon}
    </button>
  );
}
