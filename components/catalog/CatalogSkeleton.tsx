export function ProductGridSkeleton() {
  return (
    <div
      aria-hidden
      className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col rounded-2xl border border-border/60 bg-card p-3 sm:p-4"
        >
          <div className="mb-2 h-32 animate-pulse rounded-xl bg-muted sm:mb-3 sm:h-44 md:h-52" />
          <div className="mb-2 h-3 w-1/3 animate-pulse rounded bg-muted" />
          <div className="mb-2 h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}
