export default function Loading() {
  return (
    <div
      role="status"
      aria-label="در حال بارگذاری"
      className="mx-auto flex max-w-7xl items-center justify-center px-4 py-24"
    >
      <div className="size-10 animate-spin rounded-full border-4 border-muted border-t-accent" />
    </div>
  );
}
