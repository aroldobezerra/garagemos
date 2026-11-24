"use client";

import * as React from "react";
import { cn } from "@/lib/format";

type Variant = "primary" | "secondary" | "success" | "warning" | "danger" | "ghost";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
}

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-95",
  secondary: "bg-surface border border-border-input hover:bg-surface-muted",
  success: "bg-success text-on-accent hover:brightness-95",
  warning: "bg-warning text-on-accent hover:brightness-95",
  danger: "bg-danger text-on-accent hover:brightness-95",
  ghost: "bg-transparent text-accent hover:bg-accent-surface",
};

const sizes: Record<Size, string> = {
  sm: "h-input-sm px-3 text-xs",
  md: "h-input-md px-4 text-sm",
  lg: "h-input-lg px-6 text-base",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading = false, fullWidth = false, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-sm font-semibold transition-[filter,background-color] duration-fast ease-brand",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        variants[variant],
        sizes[size],
        fullWidth && "w-full",
        (disabled || loading) && "cursor-not-allowed opacity-60",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin-slow rounded-pill border-2 border-current border-r-transparent"
        />
      )}
      {children}
    </button>
  );
});
