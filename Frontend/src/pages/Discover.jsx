import { SearchX, Tag, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { listOpportunities } from "../api/opportunities.js";
import OpportunityCard from "../components/OpportunityCard.jsx";
import PageHeader from "../components/PageHeader.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../components/ui/EmptyState.jsx";
import { Input, Select, Toggle } from "../components/ui/Field.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { CardGridSkeleton } from "../components/ui/Skeleton.jsx";
import { useDebounce } from "../hooks/useDebounce.js";
import { useFetch } from "../hooks/useFetch.js";
import { TYPES, TYPE_META } from "../lib/format.js";

// A text filter that lives in the URL: typing updates the box instantly and the URL after a short pause.
function useUrlText(key, params, update) {
  const current = params.get(key) ?? "";
  const [value, setValue] = useState(current);
  const debounced = useDebounce(value, 350);

  useEffect(() => setValue(current), [current]); // URL changed from outside (e.g. the top search box)
  useEffect(() => {
    if (value === debounced && debounced !== current) update({ [key]: debounced, page: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return [value, setValue];
}

export default function Discover() {
  const [params, setParams] = useSearchParams();
  const type = params.get("type") ?? "";
  const remote = params.get("remote") === "true";
  const sort = params.get("sort") ?? "newest";
  const page = Number(params.get("page") ?? 1);

  function update(changes) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "" || value === false) next.delete(key);
      else next.set(key, String(value));
    }
    setParams(next, { replace: true });
  }

  const [search, setSearch] = useUrlText("q", params, update);
  const [skill, setSkill] = useUrlText("skill", params, update);

  const { data, loading, error, reload } = useFetch(
    () =>
      listOpportunities({
        page,
        limit: 9,
        q: params.get("q") ?? "",
        type,
        isRemote: remote ? true : undefined,
        skill: params.get("skill") ?? "",
        sort: sort === "newest" ? undefined : sort,
      }),
    [params.toString()],
  );

  const hasFilters = ["q", "type", "remote", "skill"].some((key) => params.get(key)) || sort !== "newest";

  return (
    <div>
      <PageHeader title="Opportunities" description="Search published listings and filter by type, skill, location or deadline." />

      <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 card-shadow">
        <div className=" rid gap-3 md:grid-cols-[1fr_220px]">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by title, organization or description" aria-label="Search" />
          <div className="relative">
            <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={skill} onChange={(event) => setSkill(event.target.value)} placeholder="Skill, e.g. python" aria-label="Filter by skill" className="pl-9" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => update({ type: null, page: null })} className={`h-9 rounded-md px-3.5 text-sm font-medium transition ${!type ? "bg-ink text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
            All types
          </button>
          {TYPES.map((value) => {
            const Icon = TYPE_META[value].icon;
            const active = type === value;
            return (
              <button key={value} onClick={() => update({ type: active ? null : value, page: null })} aria-pressed={active} className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition ${active ? "bg-ink text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
                <Icon className="h-3.5 w-3.5" />
                {TYPE_META[value].label}
              </button>
            );
          })}
          <div className="flex items-center gap-2 lg:ml-auto">
            <Toggle checked={remote} onChange={(value) => update({ remote: value, page: null })} label="Remote only" />
            <Select value={sort} onChange={(event) => update({ sort: event.target.value, page: null })} aria-label="Sort by" className="w-44">
              <option value="newest">Newest first</option>
              <option value="deadline">Closing soonest</option>
            </Select>
          </div>
        </div>
      </div>

      <div className="mb-4 mt-6 flex min-h-9 items-center justify-between gap-3 text-sm text-slate-600">
        <p>{data ? `${data.meta.total} ${data.meta.total === 1 ? "opportunity" : "opportunities"}` : " "}</p>
        {hasFilters && (
          <button onClick={() => setParams({}, { replace: true })} className="inline-flex items-center gap-1 font-medium text-navy-700 hover:underline">
            <X className="h-3.5 w-3.5" /> Clear all filters
          </button>
        )}
      </div>

      <ErrorNotice message={error} onRetry={reload} />

      {!data && loading && <CardGridSkeleton />}
      {data && data.items.length === 0 && (
        <EmptyState icon={SearchX} title="No opportunities match these filters" action={hasFilters && <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}>
          Try a broader keyword, remove a filter, or check back later as new listings are added.
        </EmptyState>
      )}
      {data && data.items.length > 0 && (
        <div className={`grid gap-4 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? "opacity-60" : ""}`}>
          {data.items.map((item) => (
            <OpportunityCard key={item.id} item={item} />
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} onChange={(next) => { update({ page: next > 1 ? next : null }); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </div>
  );
}
