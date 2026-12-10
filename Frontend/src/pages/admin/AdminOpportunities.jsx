import { Archive, ExternalLink, Pencil, Plus, RotateCcw, SearchX } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { archiveOpportunity, listAllOpportunities, updateOpportunity } from "../../api/admin.js";
import { getErrorMessage } from "../../api/client.js";
import PageHeader from "../../components/PageHeader.jsx";
import { Badge, TypeBadge } from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import { Input } from "../../components/ui/Field.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useFetch } from "../../hooks/useFetch.js";
import { LISTING_STATUS_META, formatDate } from "../../lib/format.js";
import OpportunityFormModal from "./OpportunityFormModal.jsx";

const TABS = [
  { value: "", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Drafts" },
  { value: "ARCHIVED", label: "Archived" },
];

export default function AdminOpportunities() {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounce(search.trim(), 350);
  const [params] = useSearchParams();
  const [form, setForm] = useState({ open: params.get("new") === "1", original: null });

  const { data, loading, error, reload } = useFetch(() => listAllOpportunities({ status, q, page, limit: 10 }), [status, q, page]);

  async function archive(item) {
    try {
      await archiveOpportunity(item.id);
      toast.success(`"${item.title}" was archived.`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function restore(item) {
    try {
      await updateOpportunity(item.id, { status: "PUBLISHED" });
      toast.success(`"${item.title}" is published again.`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div>
      <PageHeader
        title="Manage listings"
        description="Create, edit and archive opportunities. Archived listings disappear for students but stay in saved lists and trackers."
        actions={<Button icon={Plus} onClick={() => setForm({ open: true, original: null })}>New listing</Button>}
      />

      <Tabs value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={TABS} />
      <div className="my-5 max-w-sm">
        <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by title or organization" aria-label="Search listings" />
      </div>

      <ErrorNotice message={error} onRetry={reload} />
      {!data && loading && <Skeleton className="h-64" />}
      {data && data.items.length === 0 && <EmptyState icon={SearchX} title="No listings found">Change the filters, or create a new listing.</EmptyState>}
      {data && data.items.length > 0 && (
        <div className={`card-shadow overflow-x-auto rounded-lg border border-slate-200 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[13px] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Listing</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Deadline</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((item) => (
                <tr key={item.id} className="align-middle hover:bg-slate-50/60">
                  <td className="max-w-xs px-4 py-3">
                    <p className="truncate font-medium text-slate-900">{item.title}</p>
                    <p className="truncate text-[13px] text-slate-500">{item.organization}</p>
                  </td>
                  <td className="px-4 py-3"><TypeBadge type={item.type} /></td>
                  <td className="px-4 py-3"><Badge className={LISTING_STATUS_META[item.status].badge}>{LISTING_STATUS_META[item.status].label}</Badge></td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(item.deadline)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {item.status === "PUBLISHED" && (
                        <Link to={`/opportunities/${item.id}`} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label={`View ${item.title}`} title="View as a student"><ExternalLink className="h-4 w-4" /></Link>
                      )}
                      <button onClick={() => setForm({ open: true, original: item })} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label={`Edit ${item.title}`} title="Edit"><Pencil className="h-4 w-4" /></button>
                      {item.status === "ARCHIVED" ? (
                        <button onClick={() => restore(item)} className="rounded-md p-2 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700" aria-label={`Publish ${item.title} again`} title="Publish again"><RotateCcw className="h-4 w-4" /></button>
                      ) : (
                        <button onClick={() => archive(item)} className="rounded-md p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700" aria-label={`Archive ${item.title}`} title="Archive"><Archive className="h-4 w-4" /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={data?.meta} onChange={setPage} />

      <OpportunityFormModal open={form.open} original={form.original} onClose={() => setForm({ open: false, original: null })} onSaved={reload} />
    </div>
  );
}