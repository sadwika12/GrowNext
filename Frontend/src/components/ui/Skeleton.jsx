export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded bg-slate-200/80 ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="rounded-lg border border-l-4 border-slate-200 border-l-slate-200 bg-white p-5">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="mt-4 h-4 w-4/5" />
      <Skeleton className="mt-2 h-3.5 w-1/2" />
      <div className="mt-5 flex gap-2">
        <Skeleton className="h-5 w-14" />
        <Skeleton className="h-5 w-16" />
      </div>
      <Skeleton className="mt-6 h-3.5 w-2/3" />
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}
