import { cn } from "@/lib/format";

type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "accent" | "muted";

const tones: Record<Tone, string> = {
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  danger: "bg-danger-surface text-danger",
  info: "bg-info-surface text-info",
  neutral: "bg-surface-muted text-text-muted",
  accent: "bg-accent-surface text-accent",
  muted: "bg-surface-muted text-text-muted",
};

export function Badge({
  tone = "neutral",
  children,
  className,
  label,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)} aria-label={label}>
      {children}
    </span>
  );
}