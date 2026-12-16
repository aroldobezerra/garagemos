import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/format";

type Tone = "accent" | "success" | "warning" | "danger" | "muted";

const tileTone: Record<Tone, string> = {
  accent: "bg-accent-surface text-accent",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  danger: "bg-danger-surface text-danger",
  muted: "bg-surface-muted text-muted",
};

interface IconTileProps {
  icon: LucideIcon;
  tone?: Tone;
  className?: string;
}

/** Pequeno bloco de cor por domínio: a cor vem dos tokens, nunca do componente. */
export function IconTile({ icon: Icon, tone = "accent", className }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-input-md w-input-md shrink-0 items-center justify-center rounded-md",
        tileTone[tone],
        className,
      )}
    >
      <Icon className="h-input-sm w-input-sm" />
    </span>
  );
}
