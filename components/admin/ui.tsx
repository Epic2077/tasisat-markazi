import type { ReactNode } from "react";

export const inputClass =
  "h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20";

export const textareaClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-7 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20";

export const selectClass = inputClass;

export const btnPrimary =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-bold text-foreground transition-colors hover:bg-accent/80 disabled:opacity-50";

export const btnSecondary =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 text-sm font-medium transition-colors hover:border-accent/60 hover:text-accent";

export const btnDanger =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10";

export const cardClass = "rounded-2xl border border-border/70 bg-card p-5 shadow-sm";

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-black sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Notice({ kind, children }: { kind: "success" | "error" | "info"; children: ReactNode }) {
  const styles =
    kind === "success"
      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
      : kind === "error"
        ? "border-destructive/30 bg-destructive/5 text-destructive"
        : "border-sky-300 bg-sky-50 text-sky-800";
  return <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${styles}`}>{children}</div>;
}

export function StatusBadge({ status }: { status: string }) {
  const label = status === "published" ? "منتشرشده" : status === "archived" ? "بایگانی" : "پیش‌نویس";
  const styles =
    status === "published"
      ? "bg-emerald-100 text-emerald-700"
      : status === "archived"
        ? "bg-muted text-muted-foreground"
        : "bg-amber-100 text-amber-800";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}>{label}</span>;
}

export function toDatetimeLocalValue(value: Date | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
