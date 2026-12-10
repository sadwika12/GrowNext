import { Bookmark } from "lucide-react";
import { useState } from "react";
import { listSaved } from "../api/opportunities.js";
import OpportunityCard from "../components/OpportunityCard.jsx";
import PageHeader from "../components/PageHeader.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState, { ErrorNotice } from "../components/ui/EmptyState.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { CardGridSkeleton } from "../components/ui/Skeleton.jsx";
import { useFetch } from "../hooks/useFetch.js";

export default function Saved() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload, setData } = useFetch(() => listSaved({ page, limit: 9 }), [page]);

  // Un-saving removes the card straight away; the total in the heading follows.
  function handleSaveChange(id, saved) {
    if (saved) return;
    setData((current) => ({
      items: current.items.filter((item) => item.id !== id),
      meta: { ...current.meta, total: current.meta.total - 1 },
    }));
  }

  return (
    <div>
      <PageHeader title="Saved" description={data ? `${data.meta.total} ${data.meta.total === 1 ? "listing" : "listings"} saved for later.` : "Listings you have bookmarked."} />
      <ErrorNotice message={error} onRetry={reload} />
      {!data && loading && <CardGridSkeleton count={3} />}
      {data && data.items.length === 0 && (
        <EmptyState icon={Bookmark} title="Nothing saved yet" action={<Button to="/opportunities">Browse opportunities</Button>}>
          Tap the bookmark on any listing to keep it here.
        </EmptyState>
      )}
      {data && data.items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((item) => (
            <OpportunityCard key={item.id} item={item} onSaveChange={handleSaveChange} />
          ))}
        </div>
      )}
      <Pagination meta={data?.meta} onChange={setPage} />
    </div>
  );
}
