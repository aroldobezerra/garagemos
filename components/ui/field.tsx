"use client";

import * as React from "react";
import { cn } from "@/lib/format";

interface FieldShellProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}

function FieldShell({ id, label, hint, error, className, children }: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("grid gap-1", className)}>
      <label htmlFor={id} className="text-xs font-semibold text-text">
        {label}
      </label>
      {React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint && <span id={hintId} className="text-xs text-muted">{hint}</span>}
      {error && <span id={errorId} role="alert" className="text-xs text-danger">{error}</span>}
    </div>
  );
}

const controlClass =
  "w-full rounded-sm border border-border-input bg-surface px-3 text-sm text-text placeholder:text-muted " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg " +
  "aria-[invalid=true]:border-danger disabled:bg-surface-muted disabled:text-muted";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
};

export function InputField({ label, hint, error, fieldClassName, name, id, className, ...props }: InputProps) {
  const fieldId = id ?? name ?? React.useId();
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={fieldClassName}>
      <input id={fieldId} name={name} className={cn(controlClass, "h-input-md", className)} {...props} />
    </FieldShell>
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
};

export function SelectField({ label, hint, error, fieldClassName, name, id, className, children, ...props }: SelectProps) {
  const fieldId = id ?? name ?? React.useId();
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={fieldClassName}>
      <select id={fieldId} name={name} className={cn(controlClass, "h-input-md", className)} {...props}>
        {children}
      </select>
    </FieldShell>
  );
}

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
};

export function TextareaField({ label, hint, error, fieldClassName, name, id, className, rows = 4, ...props }: TextareaProps) {
  const fieldId = id ?? name ?? React.useId();
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={fieldClassName}>
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        className={cn(controlClass, "py-2", className)}
        {...props}
      />
    </FieldShell>
  );
}

type CheckboxProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function CheckboxField({ label, hint, id, name, className, ...props }: CheckboxProps) {
  const fieldId = id ?? name ?? React.useId();
  const hintId = hint ? `${fieldId}-hint` : undefined;
  return (
    <div className="grid gap-1">
      <div className="flex min-h-row items-center gap-2">
        <input
          id={fieldId}
          name={name}
          type="checkbox"
          className={cn(
            "h-4 w-4 rounded-sm border border-border-input accent-accent",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            className,
          )}
          aria-describedby={hintId}
          {...props}
        />
        <label htmlFor={fieldId} className="text-sm text-text">{label}</label>
      </div>
      {hint && <span id={hintId} className="text-xs text-muted">{hint}</span>}
    </div>
  );
}
