"use client";

import * as React from "react";
import { cn, formatCents, parseCurrencyToCents } from "@/lib/format";

interface CurrencyInputProps {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
  className?: string;
  placeholder?: string;
  /** Exibe "R$ 1.234,56" ao sair do campo; mantém o valor editável sem prefixo ao entrar. */
  showCurrency?: boolean;
  /** Impede edição mantendo o valor formatado e o nome no formulário. */
  readOnly?: boolean;
}

/**
 * Input de moeda brasileiro: aceita vírgula como separador decimal,
 * formata automaticamente e converte inteiros (50 → R$ 50,00).
 */
export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(function CurrencyInput(
  {
    id,
    label,
    value,
    onChange,
    onBlur,
    error,
    required,
    className,
    placeholder = "0,00",
    showCurrency = false,
    readOnly = false,
  },
  ref,
) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const [raw, setRaw] = React.useState(value);
  const [focused, setFocused] = React.useState(false);

  React.useEffect(() => {
    setRaw(value);
  }, [value]);

  function handleFocus() {
    if (readOnly) return;
    setFocused(true);
    if (!showCurrency || raw.trim() === "") return;
    const cents = parseCurrencyToCents(raw);
    const editable = (cents / 100).toFixed(2).replace(".", ",");
    if (editable !== raw) {
      setRaw(editable);
      onChange(editable);
    }
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (readOnly) return;
    const inputValue = event.target.value;
    setRaw(inputValue);
    onChange(inputValue);
  }

  function handleBlur() {
    if (readOnly) return;
    if (raw.trim() !== "") {
      const cents = parseCurrencyToCents(raw);
      const formatted = showCurrency
        ? formatCents(cents)
        : (cents / 100).toFixed(2).replace(".", ",");
      if (formatted !== raw) {
        setRaw(formatted);
        onChange(formatted);
      }
    }
    setFocused(false);
    onBlur?.();
  }

  const displayValue = showCurrency && !focused && raw.trim() !== ""
    ? formatCents(parseCurrencyToCents(raw))
    : raw;

  return (
    <div className={cn("form-group", className)}>
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label} {required && <span className="text-danger">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        type="text"
        inputMode="decimal"
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        readOnly={readOnly}
        aria-readonly={readOnly || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className={cn(
          "block w-full rounded-lg border border-border-input bg-surface px-4 py-3 text-base text-text placeholder:text-text-muted focus:border-accent focus:ring-2 focus:ring-accent-surface focus:outline-none transition-all duration-200 disabled:bg-surface-muted disabled:text-text-muted disabled:cursor-not-allowed",
          readOnly && "bg-surface-muted text-text-muted cursor-default",
          error && "border-danger",
        )}
      />
      {error && (
        <span id={`${inputId}-error`} role="alert" className="text-xs text-danger mt-1 block">
          {error}
        </span>
      )}
    </div>
  );
});
