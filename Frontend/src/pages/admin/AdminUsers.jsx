import { Users } from "lucide-react";
import { useState } from "react";
import { listUsers } from "../../api/admin.js";
import PageHeader from "../../components/PageHeader.jsx";
import EmptyState, { ErrorNotice } from "../../components/ui/EmptyState.jsx";
import { Input, Select } from "../../components/ui/Field.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import { Skeleton } from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useDebounce } from "../../hooks/useDebounce.js";
import { useFetch } from "../../hooks/useFetch.js";
import { ROLE_LABELS, formatDate, initials } from "../../lib/format.js";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounce(search.trim(), 350);
  const { data, loading, error, reload } = useFetch(() => listUsers({ q, role, page, limit: 12 }), [q, role, page]);

  return (
    <div>
      <PageHeader title="Users" description="Everyone with an account, and the role each person holds." />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
        <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by name or email" aria-label="Search users" />
        <Select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} aria-label="Filter by role">
          <option value="">All roles</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
      </div>

      <ErrorNotice message={error} onRetry={reload} />
      {!data && loading && <Skeleton className="h-64" />}
      {data && data.items.length === 0 && <EmptyState icon={Users} title="No users found">Try a different name, email or role.</EmptyState>}
      {data && data.items.length > 0 && (
        <div className={`card-shadow overflow-x-auto rounded-lg border border-slate-200 bg-white transition-opacity ${loading ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[13px] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((person) => (
                <tr key={person.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-[13px] font-semibold text-navy-800">{initials(person.name)}</span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{person.name}{person.id === me.id && <span className="ml-2 text-xs font-normal text-slate-400">You</span>}</p>
                        <p className="truncate text-[13px] text-slate-500">{person.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(person.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded px-2 py-0.5 text-xs font-medium ring-1 ring-inset bg-navy-50 text-navy-800 ring-navy-200">{ROLE_LABELS[person.role]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination meta={data?.meta} onChange={setPage} />

    </div>
  );
}