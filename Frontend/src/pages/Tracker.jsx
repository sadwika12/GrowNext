import { Archive, ArrowUpRight, Bookmark, CheckCircle2, ChevronDown, ExternalLink, KanbanSquare, MoreHorizontal, Plus, Trash2, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { createApplication, deleteApplication, listApplications, updateApplication } from "../api/applications.js";
import { getErrorMessage } from "../api/client.js";
import { listSaved, unsaveOpportunity } from "../api/opportunities.js";
import Confetti from "../components/Confetti.jsx";
import DeadlineSticker from "../components/DeadlineSticker.jsx";
import PageHeader from "../components/PageHeader.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../components/ui/EmptyState.jsx";
import Modal from "../components/ui/Modal.jsx";
import { Skeleton } from "../components/ui/Skeleton.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { TYPE_META, timeAgo } from "../lib/format.js";

// Where each backend status lives in the tracker.
//   Saved        bookmarked listings (not an application yet)
//   In progress  PLANNED       you opened the apply page but have not confirmed you finished
//   Applied      APPLIED       waiting to hear back
//   Interview    INTERVIEWING
//   Archived     OFFERED / REJECTED / WITHDRAWN
const TABS = [
  { value: "saved", label: "Saved" },
  { value: "progress", label: "In progress", statuses: ["PLANNED"] },
  { value: "applied", label: "Applied", statuses: ["APPLIED"] },
  { value: "interview", label: "Interview", statuses: ["INTERVIEWING"] },
  { value: "archived", label: "Archived", statuses: ["OFFERED", "REJECTED", "WITHDRAWN"] },
];

const OUTCOME = {
  OFFERED: { label: "Selected", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  REJECTED: { label: "Not selected", className: "bg-rose-50 text-rose-800 ring-rose-200" },
  WITHDRAWN: { label: "Withdrawn", className: "bg-slate-100 text-slate-700 ring-slate-200" },
};

const SORTS = { posted: "Date posted", deadline: "Deadline", updated: "Recently updated" };

const postedAt = (opp) => opp.publishedAt ?? opp.createdAt ?? null;
const time = (iso) => (iso ? new Date(iso).getTime() : 0);

export default function Tracker() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((item) => item.value === params.get("tab")) ? params.get("tab") : "saved";
  const [sort, setSort] = useState("posted");
  const [selected, setSelected] = useState(() => new Set());
  const [celebrating, setCelebrating] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const apps = useFetch(() => listApplications(), []);
  const saved = useFetch(() => listSaved({ limit: 50 }), []);
  const error = apps.error || saved.error;
  const loading = !apps.data || !saved.data;

  const setApps = apps.setData;
  const setSaved = saved.setData;

  const rows = useMemo(() => {
    if (loading) return [];
    const current = TABS.find((item) => item.value === tab);
    const list = tab === "saved"
      ? saved.data.items.map((opp) => ({ key: `s${opp.id}`, opp, updated: opp.savedAt }))
      : apps.data.filter((app) => current.statuses.includes(app.status)).map((app) => ({ key: `a${app.id}`, opp: app.opportunity, app, updated: app.updatedAt ?? app.createdAt }));
    const sorters = {
      posted: (a, b) => time(postedAt(b.opp)) - time(postedAt(a.opp)),
      deadline: (a, b) => (a.opp.deadline ? time(a.opp.deadline) : Infinity) - (b.opp.deadline ? time(b.opp.deadline) : Infinity),
      updated: (a, b) => time(b.updated) - time(a.updated),
    };
    return list.sort(sorters[sort]);
  }, [loading, tab, sort, apps.data, saved.data]);

  const counts = loading ? {} : {
    saved: saved.data.items.length,
    ...Object.fromEntries(TABS.filter((item) => item.statuses).map((item) => [item.value, apps.data.filter((app) => item.statuses.includes(app.status)).length])),
  };

  function changeTab(value) {
    setSelected(new Set());
    setParams(value === "saved" ? {} : { tab: value }, { replace: true });
  }

  function toggle(key) {
    setSelected((current) => {
      const next = new Set(current);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  const allSelected = rows.length > 0 && rows.every((row) => selected.has(row.key));

  // ---- actions -------------------------------------------------------------------------------

  async function patchApp(app, body, message) {
    const before = apps.data;
    setApps((list) => list.map((item) => (item.id === app.id ? { ...item, ...body } : item)));
    try {
      const result = await updateApplication(app.id, body);
      setApps((list) => list.map((item) => (item.id === app.id ? { ...item, ...result } : item)));
      if (message) toast.success(message);
      return true;
    } catch (err) {
      setApps(before);
      toast.error(getErrorMessage(err));
      return false;
    }
  }

  async function removeApp(app, message = "Removed from your tracker.") {
    try {
      await deleteApplication(app.id);
      setApps((list) => list.filter((item) => item.id !== app.id));
      toast.success(message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function unsave(opp, message = "Removed from saved.") {
    try {
      await unsaveOpportunity(opp.id);
      setSaved((current) => ({ ...current, items: current.items.filter((item) => item.id !== opp.id) }));
      if (message) toast.success(message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  // Apply from the Saved tab: open the official page, start tracking it, and move it out of Saved.
  async function applyFromSaved(opp) {
    if (opp.applyUrl) window.open(opp.applyUrl, "_blank", "noopener,noreferrer");
    const existing = apps.data.find((app) => app.opportunity.id === opp.id);
    try {
      let where = "In progress";
      if (!existing) {
        await createApplication({ opportunityId: opp.id });
      } else if (["OFFERED", "REJECTED", "WITHDRAWN"].includes(existing.status)) {
        // Applying again after it was archived: bring it back to In progress instead of leaving it in Archived.
        await updateApplication(existing.id, { status: "PLANNED" });
      } else {
        where = TABS.find((item) => item.statuses?.includes(existing.status)).label;
      }
      await apps.reload();
      await unsave(opp, null);
      toast.success(where === "In progress" ? "Moved to In progress. Tell us when you finish applying." : `Already in your ${where} tab.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function finishApplying(app) {
    return patchApp(app, { status: "APPLIED" }, "Moved to Applied.");
  }

  // The answer to "What was the update?"
  async function handleUpdate(app, outcome) {
    if (outcome === "INTERVIEW") return patchApp(app, { status: "INTERVIEWING" }, "Moved to Interview.");
    if (outcome === "SELECTED") {
      const ok = await patchApp(app, { status: "OFFERED" }, "Congratulations! Moved to Archived as Selected.");
      if (ok) {
        setCelebrating(true);
        setTimeout(() => setCelebrating(false), 2000);
      }
      return ok;
    }
    return false;
  }

  const archiveApp = (app) => patchApp(app, { status: "REJECTED" }, "Moved to Archived.");
  const withdrawApp = (app) => patchApp(app, { status: "WITHDRAWN" }, "Moved to Archived as Withdrawn.");

  function askDelete(app) {
    setConfirm({
      title: "Delete this job from your tracker?",
      body: `${app.opportunity.title} will be removed from your tracker. The listing itself stays on OpportunityHub.`,
      action: async () => { await removeApp(app); },
    });
  }

  async function bulk(kind) {
    const chosen = rows.filter((row) => selected.has(row.key));
    if (kind === "delete") {
      setConfirm({
        title: `Delete ${chosen.length} ${chosen.length === 1 ? "job" : "jobs"}?`,
        body: "They will be removed from your tracker.",
        action: async () => {
          await Promise.all(chosen.map((row) => (row.app ? removeApp(row.app, null) : unsave(row.opp, null))));
          setSelected(new Set());
          toast.success("Removed.");
        },
      });
      return;
    }
    await Promise.all(chosen.map((row) => withdrawApp(row.app)));
    setSelected(new Set());
  }

  // ---- render --------------------------------------------------------------------------------

  const empty = {
    saved: { icon: Bookmark, title: "Nothing saved yet", text: "Tap the bookmark on any listing to keep it here.", action: <Button to="/opportunities">Browse opportunities</Button> },
    progress: { icon: KanbanSquare, title: "Nothing in progress", text: "When you press Apply on a listing, it shows up here until you tell us you finished.", action: <Button to="/opportunities">Find an opportunity</Button> },
    applied: { icon: CheckCircle2, title: "No applications yet", text: "Once you confirm you finished applying, the listing moves here." },
    interview: { icon: KanbanSquare, title: "No interviews yet", text: "When an employer gets back to you with an interview, move it here from Applied." },
    archived: { icon: Archive, title: "Archive is empty", text: "Selected, not selected and withdrawn applications are kept here." },
  }[tab];

  return (
    <div>
      {celebrating && <Confetti />}
      <PageHeader title="Tracker" description="Everything you saved or applied for, in one place." />
      <ErrorNotice message={error} onRetry={() => { apps.reload(); saved.reload(); }} />

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((item) => {
          const active = item.value === tab;
          return (
            <button
              key={item.value}
              onClick={() => changeTab(item.value)}
              aria-pressed={active}
              className={`inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition ${active ? "bg-navy-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}
            >
              {item.label}{item.value !== "archived" && counts[item.value] !== undefined ? ` · ${counts[item.value]}` : ""}
            </button>
          );
        })}
        <label className="relative ml-auto">
          <span className="sr-only">Sort by</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)} className="h-9 cursor-pointer appearance-none rounded-full border border-slate-300 bg-white pl-4 pr-9 text-sm font-medium text-slate-700 hover:border-slate-400">
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        </label>
      </div>

      <section className="card-shadow mt-5 rounded-lg border border-slate-200 bg-white">
        <div className="flex min-h-12 items-center gap-3 border-b border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
          <input type="checkbox" aria-label="Select all" checked={allSelected} disabled={rows.length === 0} onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((row) => row.key)))} className="h-4 w-4 rounded border-slate-300 accent-navy-700" />
          {selected.size > 0 ? (
            <>
              <span className="font-medium">{selected.size} selected</span>
              <div className="ml-2 flex gap-2">
                {tab !== "saved" && tab !== "archived" && <Button size="sm" variant="secondary" icon={Archive} onClick={() => bulk("archive")}>Move to archive</Button>}
                <Button size="sm" variant="secondary" icon={Trash2} onClick={() => bulk("delete")} className="!text-rose-700">{tab === "saved" ? "Remove" : "Delete"}</Button>
              </div>
            </>
          ) : (
            <>
              <span className="flex-1">Jobs</span>
              <span className="hidden w-64 md:block">Notes</span>
              <span className="hidden w-56 md:block" />
              <span className="w-8" />
            </>
          )}
        </div>

        {loading && <div className="space-y-3 p-4">{[1, 2, 3].map((n) => <Skeleton key={n} className="h-14 w-full" />)}</div>}

        {!loading && rows.length === 0 && (
          <div className="p-6">
            <EmptyState icon={empty.icon} title={empty.title} action={empty.action}>{empty.text}</EmptyState>
          </div>
        )}

        <ul className="divide-y divide-slate-200">
          {rows.map((row) => (
            <TrackerRow
              key={row.key}
              tab={tab}
              row={row}
              checked={selected.has(row.key)}
              onCheck={() => toggle(row.key)}
              onApplyFromSaved={() => applyFromSaved(row.opp)}
              onUnsave={() => unsave(row.opp)}
              onFinished={() => finishApplying(row.app)}
              onUpdate={(outcome) => handleUpdate(row.app, outcome)}
              onArchive={() => archiveApp(row.app)}
              onWithdraw={() => withdrawApp(row.app)}
              onRestore={() => patchApp(row.app, { status: "APPLIED" }, "Moved back to Applied.")}
              onDelete={() => askDelete(row.app)}
              onNote={(notes) => patchApp(row.app, { notes }, null)}
              onDeleteRejected={() => removeApp(row.app, "Deleted from your tracker.")}
            />
          ))}
        </ul>
      </section>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        size="sm"
        title={confirm?.title ?? ""}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="danger" onClick={async () => { const run = confirm.action; setConfirm(null); await run(); }}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">{confirm?.body}</p>
      </Modal>
    </div>
  );
}

function TrackerRow({ tab, row, checked, onCheck, onApplyFromSaved, onUnsave, onFinished, onUpdate, onArchive, onWithdraw, onRestore, onDelete, onNote, onDeleteRejected }) {
  const { opp, app } = row;
  const [answer, setAnswer] = useState(null); // "no" once the person says no to a question
  const [popover, setPopover] = useState(false);
  const meta = TYPE_META[opp.type];
  const where = opp.isRemote ? "Remote" : opp.location || "Location not listed";
  const when = row.updated ? timeAgo(row.updated) : "";

  let status;
  if (tab === "saved") status = when ? `Saved ${when}` : "Saved";
  else if (tab === "progress") status = `Clicked apply ${when}`;
  else if (tab === "applied") status = `Applied ${when}`;
  else if (tab === "interview") status = `Interview stage, updated ${when}`;
  else status = `Archived ${when}`;

  const menu = {
    saved: [{ label: "View listing", to: `/opportunities/${opp.id}`, icon: ArrowUpRight }, { label: "Remove from saved", icon: Trash2, onClick: onUnsave, danger: true }],
    progress: [{ label: "View listing", to: `/opportunities/${opp.id}`, icon: ArrowUpRight }, { label: "Move to archive", icon: Archive, onClick: onWithdraw }, { label: "Delete", icon: Trash2, onClick: onDelete, danger: true }],
    archived: [{ label: "View listing", to: `/opportunities/${opp.id}`, icon: ArrowUpRight }, { label: "Move back to Applied", icon: Undo2, onClick: onRestore }, { label: "Delete", icon: Trash2, onClick: onDelete, danger: true }],
  };
  menu.applied = menu.progress;
  menu.interview = menu.progress;

  return (
    <li className={`flex flex-wrap items-start gap-x-3 gap-y-3 px-4 py-4 transition md:flex-nowrap md:items-center ${checked ? "bg-navy-50/60" : ""}`}>
      <input type="checkbox" aria-label={`Select ${opp.title}`} checked={checked} onChange={onCheck} className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-navy-700 md:mt-0" />

      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md font-display text-lg font-semibold ${meta.tile}`}>{(opp.organization || "?").charAt(0).toUpperCase()}</span>
        <div className="min-w-0">
          <Link to={`/opportunities/${opp.id}`} className="block font-semibold leading-snug text-slate-900 hover:text-navy-700 hover:underline">{opp.title}</Link>
          <p className="text-[13px] text-slate-600">{opp.organization} · {where}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>{status}</span>
            {tab !== "archived" && opp.deadline && <DeadlineSticker deadline={opp.deadline} />}
            {tab === "archived" && <span className={`rounded px-1.5 py-0.5 font-medium ring-1 ring-inset ${OUTCOME[app.status].className}`}>{OUTCOME[app.status].label}</span>}
          </p>
        </div>
      </div>

      <div className="order-last w-full pl-7 md:order-none md:w-64 md:pl-0">
        {app ? <NoteCell notes={app.notes} onSave={onNote} /> : <span className="text-sm text-slate-400">Apply to add notes</span>}
      </div>

      <div className="relative flex w-full items-center justify-end md:w-56">
        {tab === "saved" && (opp.applyUrl
          ? <Button size="sm" variant="secondary" icon={ExternalLink} onClick={onApplyFromSaved} className="!rounded-full !px-4 !text-navy-700">Apply</Button>
          : <Button size="sm" variant="secondary" to={`/opportunities/${opp.id}`} className="!rounded-full !px-4">View</Button>)}

        {tab === "progress" && (answer === "no"
          ? <p className="text-right text-[13px] text-slate-500">Still in progress</p>
          : <Question text="Did you finish applying?" onYes={onFinished} onNo={() => setAnswer("no")} />)}

        {tab === "applied" && (answer === "no"
          ? <p className="text-right text-[13px] text-slate-500">No update yet</p>
          : <Question text="Did you hear back?" onYes={() => setPopover(true)} onNo={() => setAnswer("no")} />)}

        {tab === "interview" && (
          <div className="text-right">
            <p className="mb-1.5 text-[13px] font-semibold text-slate-800">What was the update?</p>
            <button onClick={() => setPopover(true)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-400 bg-white px-4 text-[13px] font-medium text-slate-700 hover:border-slate-600">Select <ChevronDown className="h-3.5 w-3.5" /></button>
          </div>
        )}

        {tab === "archived" && app.status === "REJECTED" && (
          <button onClick={onDeleteRejected} className="text-[13px] font-medium text-slate-500 hover:text-rose-700">Delete</button>
        )}

        {popover && (
          <UpdatePopover
            options={tab === "applied" ? [["INTERVIEW", "Got an interview"], ["SELECTED", "Selected"], ["REJECTED", "Not moving forward"]] : [["SELECTED", "Selected"], ["REJECTED", "Not moving forward"]]}
            onClose={() => setPopover(false)}
            onSave={(value) => { setPopover(false); onUpdate(value); }}
            onArchive={() => { setPopover(false); onArchive(); }}
            onDelete={() => { setPopover(false); onDeleteRejected(); }}
          />
        )}
      </div>

      <RowMenu items={menu[tab]} />
    </li>
  );
}

function Question({ text, onYes, onNo }) {
  return (
    <div className="text-right">
      <p className="mb-1.5 text-[13px] font-semibold text-slate-800">{text}</p>
      <div className="flex justify-end gap-2">
        {[["Yes", onYes], ["No", onNo]].map(([label, handler]) => (
          <button key={label} onClick={handler} className="h-8 min-w-14 rounded-full border border-slate-400 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:border-navy-700 hover:bg-navy-50 hover:text-navy-800">{label}</button>
        ))}
      </div>
    </div>
  );
}

// Step 1: pick the update. Step 2 (only for "Not moving forward"): delete or archive the job.
function UpdatePopover({ options, onClose, onSave, onArchive, onDelete }) {
  const [value, setValue] = useState(options[0][0]);
  const [step, setStep] = useState("pick");
  return (
    <>
      <div className="fixed inset-0 z-20" onClick={onClose} />
      <div className="absolute right-0 top-full z-30 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-4 text-left shadow-xl" role="dialog" aria-label="Application update">
        {step === "pick" ? (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-900">What was the update?</legend>
              <div className="space-y-2">
                {options.map(([optionValue, label]) => (
                  <label key={optionValue} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-800">
                    <input type="radio" name="update" checked={value === optionValue} onChange={() => setValue(optionValue)} className="h-4 w-4 accent-navy-700" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
              <Button size="sm" onClick={() => (value === "REJECTED" ? setStep("rejected") : onSave(value))}>Save</Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-900">Sorry to hear that.</p>
            <p className="mt-1 text-[13px] text-slate-600">Do you want to delete this job or keep it in your archive?</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button size="sm" variant="secondary" icon={Trash2} onClick={onDelete} className="!text-rose-700">Delete</Button>
              <Button size="sm" icon={Archive} onClick={onArchive}>Archive</Button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function RowMenu({ items }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative shrink-0">
      <button onClick={() => setOpen(!open)} aria-label="More actions" aria-expanded={open} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800">
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <ul className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-slate-200 bg-white py-1.5 shadow-xl">
            {items.map(({ label, icon: Icon, to, onClick, danger }) => {
              const className = `flex w-full items-center gap-3 px-4 py-2 text-left text-sm font-medium hover:bg-slate-50 ${danger ? "text-rose-700" : "text-slate-800"}`;
              return (
                <li key={label}>
                  {to
                    ? <Link to={to} className={className}><Icon className="h-4 w-4" /> {label}</Link>
                    : <button className={className} onClick={() => { setOpen(false); onClick(); }}><Icon className="h-4 w-4" /> {label}</button>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function NoteCell({ notes, onSave }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(notes ?? "");

  function commit() {
    setEditing(false);
    const next = text.trim();
    if (next !== (notes ?? "")) onSave(next || null);
  }

  if (editing) {
    return (
      <input
        autoFocus
        value={text}
        maxLength={2000}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") { setText(notes ?? ""); setEditing(false); }
        }}
        placeholder="Contacts, dates, things to prepare"
        className="h-9 w-full rounded-md border border-navy-400 bg-white px-3 text-sm outline-none ring-2 ring-navy-100"
      />
    );
  }
  return (
    <button onClick={() => { setText(notes ?? ""); setEditing(true); }} className="flex max-w-full items-center gap-1.5 text-left text-sm font-medium text-slate-700 hover:text-navy-700">
      {notes ? <span className="line-clamp-2 font-normal">{notes}</span> : <><Plus className="h-4 w-4 shrink-0" /> Add note</>}
    </button>
  );
}