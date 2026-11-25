import Link from "next/link";
import { cn } from "@/lib/format";

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg border border-card-border bg-card p-4 shadow-card", className)}>
      {children}
    </section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="grid gap-1">
        {eyebrow && <span className="text-xs font-semibold uppercase tracking-wide text-accent">{eyebrow}</span>}
        <h1 className="text-xl font-bold text-text">{title}</h1>
        {description && <p className="max-w-content text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="rounded-md border border-border bg-surface-muted px-4 py-12 text-center">
      <p className="text-sm font-semibold text-text">{title}</p>
      <p className="mx-auto mt-1 max-w-content text-sm text-muted">{description}</p>
      {action && (
        <Link
          href={action.href}
          className="mt-4 inline-flex h-input-md items-center rounded-sm bg-accent px-4 text-sm font-semibold text-on-accent hover:brightness-95"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("h-4 rounded-sm bg-surface-muted", className)} />;
}
