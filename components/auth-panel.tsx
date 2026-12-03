import { Wrench } from "lucide-react";
import { PRODUCT_NAME } from "@/lib/brand";

export function AuthPanel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="app-background flex min-h-screen items-center justify-center bg-bg px-4 py-8">
      <section className="w-full max-w-md rounded-lg border border-border bg-surface p-6 shadow-card">
        <div className="mb-6 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent-surface text-accent">
            <Wrench aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="grid gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">{PRODUCT_NAME}</p>
            <h1 className="text-xl font-bold text-text">{title}</h1>
            <p className="text-sm text-muted">{description}</p>
          </div>
        </div>
        {children}
      </section>
    </main>
  );
}
