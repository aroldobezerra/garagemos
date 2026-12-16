"use client";

import * as React from "react";
import { cn } from "@/lib/format";

interface FieldShellProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  labelHidden?: boolean;
  children: React.ReactNode;
}

function FieldShell({ id, label, hint, error, className, labelHidden, children }: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("form-group", className)}>
      <label htmlFor={id} className={cn("form-label", labelHidden && "sr-only")}>
        {label}
      </label>
      {React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint && <span id={hintId} className="text-xs text-text-muted mt-1 block">{hint}</span>}
      {error && <span id={errorId} role="alert" className="text-xs text-danger mt-1 block">{error}</span>}
    </div>
  );
}

const controlClass =
  "block w-full rounded-lg border border-border-input bg-surface px-4 py-3 text-base text-text placeholder:text-text-muted focus:border-accent focus:ring-2 focus:ring-accent-surface focus:outline-none transition-all duration-200 disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed";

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
      <input
        id={fieldId}
        name={name}
        className={cn(controlClass, "input-field", error && "border-danger", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...props}
      />
    </FieldShell>
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
  labelHidden?: boolean;
};

export function SelectField({ label, hint, error, fieldClassName, labelHidden, name, id, className, children, ...props }: SelectProps) {
  const fieldId = id ?? name ?? React.useId();
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error} className={fieldClassName} labelHidden={labelHidden}>
      <select
        id={fieldId}
        name={name}
        className={cn(controlClass, "select-field", error && "border-danger", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...props}
      >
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
        className={cn("textarea-field", error && "border-danger", className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...props}
      />
    </FieldShell>
  );
}

type CheckboxProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  id?: string;
  name?: string;
  className?: string;
};

export function CheckboxField({ label, hint, id, name, className, ...props }: CheckboxProps) {
  const fieldId = id ?? name ?? React.useId();
  const hintId = hint ? `${fieldId}-hint` : undefined;
  return (
    <div className="checkbox-field">
      <input
        id={fieldId}
        name={name}
        type="checkbox"
        className="w-4 h-4 rounded border border-border-input bg-surface text-accent focus:ring-2 focus:ring-accent focus:ring-offset-0 disabled:bg-surface-muted disabled:border-border-input disabled:text-text-muted cursor-pointer transition-all duration-200"
        aria-describedby={hintId}
        {...props}
      />
      <label htmlFor={fieldId} className="text-sm text-text cursor-pointer">{label}</label>
      {hint && <span id={hintId} className="text-xs text-text-muted ml-1 block">{hint}</span>}
    </div>
  );
}

/* Section group for forms - visual separation */
interface SectionGroupProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
}

export function SectionGroup({ title, description, children }: SectionGroupProps) {
  return (
    <div className="section-group">
      {title && (
        <div className="card-header">
          <h3 className="card-title">{title}</h3>
          {description && <p className="card-subtitle">{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

/* Form fieldset for grouping related fields */
interface FieldsetProps {
  legend?: string;
  children: React.ReactNode;
}

export function Fieldset({ legend, children }: FieldsetProps) {
  return (
    <fieldset className="border border-border rounded-lg p-5 my-6">
      {legend && <legend className="px-2 text-xs font-semibold text-text-subtle uppercase tracking-wider">{legend}</legend>}
      <div className="grid gap-4">{children}</div>
    </fieldset>
  );
}