import Link from "next/link";
import { cn } from "@/lib/format";

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("card", className)}>
      {children}
    </section>
  );
}

export function CardHeader({ children }: { children: React.ReactNode }) {
  return <div className="card-header">{children}</div>;
}

export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="card-title">{children}</h3>;
}

export function CardSubtitle({ children }: { children: React.ReactNode }) {
  return <p className="card-subtitle">{children}</p>;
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
    <div className="section-header">
      {eyebrow && <span className="section-eyebrow">{eyebrow}</span>}
      <h1 className="section-title">{title}</h1>
      {description && <p className="section-description">{description}</p>}
      {actions && (
        <div className="action-bar flex-wrap min-w-0 sm:flex-row sm:items-center justify-between">
          <div className="w-full sm:w-auto">{actions}</div>
        </div>
      )}
    </div>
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
    <div className="empty-state">
      <div className="empty-state-icon">
        <svg className="w-8 h-8 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
      <h2 className="empty-state-title">{title}</h2>
      <p className="empty-state-description">{description}</p>
      {action && (
        <Link
          href={action.href}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:[background-color:var(--color-accent-hover)] active:[background-color:var(--color-accent-hover)]"
        >
          {action.label}
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton", className)} />;
}

export function SkeletonText({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton-text", className)} />;
}

export function SkeletonTitle({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton-title", className)} />;
}

export function SectionGroup({ title, description, action, children }: { title?: string; description?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="section-group">
      {title && (
        <div className="card-header flex-col sm:flex-row items-start sm:items-baseline justify-between gap-3">
          <div className="min-w-0 w-full sm:w-auto">
            <h3 className="card-title">{title}</h3>
            {description && <p className="card-subtitle">{description}</p>}
          </div>
          {action ? <div className="shrink-0 w-full sm:w-auto">{action}</div> : null}
        </div>
      )}
      {children}
    </div>
  );
}

interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  items: Array<{ id: string; label: string; icon?: React.ComponentType<{ className?: string }> }>;
  className?: string;
}

export function Tabs({ value, onValueChange, items, className }: TabsProps) {
  return (
    <div role="tablist" aria-label="Abas" className={cn("flex flex-wrap gap-1 border-b border-border pb-1", className)}>
      {items.map((item) => {
        const Icon = item.icon;
        const active = value === item.id;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            aria-controls={`panel-${item.id}`}
            id={`tab-${item.id}`}
            onClick={() => onValueChange(item.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 border-b-2 border-transparent",
              active
                ? "bg-accent-surface text-accent border-accent"
                : "text-text-muted hover:bg-surface-muted hover:text-text",
            )}
          >
            {Icon && <Icon aria-hidden="true" className="w-4 h-4" />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}