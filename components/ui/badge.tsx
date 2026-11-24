import { cn } from "@/lib/format";

type Tone = "accent" | "success" | "warning" | "danger" | "muted";

const tones: Record<Tone, string> = {
  accent: "bg-accent-surface text-accent",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  danger: "bg-danger-surface text-danger",
  muted: "bg-surface-muted text-muted",
};

export function Badge({
  tone = "muted",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center rounded-pill px-2 py-1 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
