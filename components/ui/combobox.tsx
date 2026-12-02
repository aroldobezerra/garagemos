"use client";

import * as React from "react";
import { cn } from "@/lib/format";
import { ChevronDown, X, Search, Loader2 } from "lucide-react";
import { Portal } from "./portal";

interface Option {
  value: string;
  label: string;
  disabled?: boolean;
}

interface ComboboxProps {
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  fieldClassName?: string;
  filterOption?: (option: Option, query: string) => boolean;
  emptyMessage?: string;
  loading?: boolean;
  /** Quando true, aceita qualquer texto digitado mesmo sem correspondência na lista de opções. */
  allowFreeText?: boolean;
}

function normalize(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const controlClass =
  "w-full rounded-sm border border-border-input bg-surface px-3 text-sm text-text placeholder:text-muted " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg " +
  "aria-[invalid=true]:border-danger disabled:bg-surface-muted disabled:text-muted";

export function Combobox({
  label,
  hint,
  error,
  placeholder = "Selecione",
  options,
  value,
  onChange,
  onBlur,
  disabled,
  required,
  className,
  fieldClassName,
  filterOption,
  emptyMessage = "Nenhuma opção encontrada",
  loading = false,
  allowFreeText = false,
}: ComboboxProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const [unresolvedMessage, setUnresolvedMessage] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const fieldId = React.useId();
  const listId = `${fieldId}-list`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const shownError = error || unresolvedMessage;
  const errorId = shownError ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const filteredOptions = React.useMemo(() => {
    if (!query) return options;
    const filter = filterOption ?? ((opt, q) => opt.label.toLowerCase().includes(q.toLowerCase()));
    return options.filter((opt) => filter(opt, query));
  }, [options, query, filterOption]);

  const selectedOption = React.useMemo(() => options.find((opt) => opt.value === value), [options, value]);

  React.useEffect(() => {
    if (!query || value) return;
    const option = resolveOption(query);
    if (option && !option.disabled) {
      onChange(option.value);
      setQuery("");
      setUnresolvedMessage("");
    }
  }, [options, query, value, filterOption, onChange]);

  React.useEffect(() => {
    setHighlightedIndex(-1);
  }, [isOpen, query]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  function resolveOption(text: string): Option | undefined {
    const normalized = normalize(text);
    const exact = options.find((option) => normalize(option.label) === normalized);
    if (exact) return exact;
    const filter = filterOption ?? ((option: Option, q: string) => option.label.toLowerCase().includes(q.toLowerCase()));
    const matches = options.filter((option) => filter(option, text));
    return matches.length === 1 ? matches[0] : undefined;
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const maxIndex = filteredOptions.length - 1;
    if (maxIndex < 0) return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setHighlightedIndex((prev) => (prev < maxIndex ? prev + 1 : 0));
        break;
      case "ArrowUp":
        event.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : maxIndex));
        break;
      case "Enter": {
        event.preventDefault();
        const option = highlightedIndex >= 0 ? filteredOptions[highlightedIndex] : resolveOption(query);
        if (option && !option.disabled) {
          onChange(option.value);
          setIsOpen(false);
          setQuery("");
          setHighlightedIndex(-1);
          setUnresolvedMessage("");
        } else if (query.trim()) {
          if (allowFreeText) {
            onChange(query.trim());
            setIsOpen(false);
            setQuery("");
            setHighlightedIndex(-1);
            setUnresolvedMessage("");
          } else {
            setUnresolvedMessage("Selecione uma opção da lista.");
          }
        }
        break;
      }
      case "Tab": {
        const option = highlightedIndex >= 0 ? filteredOptions[highlightedIndex] : resolveOption(query);
        if (option && !option.disabled) {
          onChange(option.value);
          setIsOpen(false);
          setQuery("");
          setHighlightedIndex(-1);
          setUnresolvedMessage("");
        } else if (query.trim()) {
          if (allowFreeText) {
            onChange(query.trim());
            setIsOpen(false);
            setQuery("");
            setHighlightedIndex(-1);
            setUnresolvedMessage("");
          } else {
            setUnresolvedMessage("Selecione uma opção da lista.");
            setIsOpen(false);
            setHighlightedIndex(-1);
          }
        }
        break;
      }
      case "Escape":
        setIsOpen(false);
        setQuery("");
        setHighlightedIndex(-1);
        break;
      case "Backspace":
      case "Delete": {
        // Se o query estiver vazio e houver um valor selecionado, limpa a seleção
        if (!query.trim() && value) {
          event.preventDefault();
          onChange("");
          setQuery("");
          setUnresolvedMessage("");
        }
        break;
      }
    }
  }

  function handleOptionClick(option: Option) {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
    setQuery("");
    setHighlightedIndex(-1);
    setUnresolvedMessage("");
    inputRef.current?.focus();
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const newQuery = event.target.value;
    setQuery(newQuery);
    setHighlightedIndex(-1);
    setUnresolvedMessage("");
    // Quando o usuário apaga todo o texto e havia um valor selecionado, limpa a seleção
    if (!newQuery && value) {
      onChange("");
    }
  }

  function handleBlur() {
    // Delay to allow option click to fire
    setTimeout(() => {
      const option = query.trim() ? resolveOption(query) : undefined;
      if (option && !option.disabled) {
        onChange(option.value);
        setQuery("");
        setUnresolvedMessage("");
      } else if (query.trim()) {
        if (allowFreeText) {
          onChange(query.trim());
          setQuery("");
          setUnresolvedMessage("");
        } else {
          setUnresolvedMessage("Selecione uma opção da lista.");
        }
      }
      setIsOpen(false);
      setHighlightedIndex(-1);
      onBlur?.();
    }, 200);
  }

  const displayValue = selectedOption?.label ?? (value ? "—" : "");

  return (
    <div className={cn("grid gap-1", className)}>
      <label htmlFor={fieldId} className="text-xs font-semibold text-text">
        {label}
      </label>
      <div className="relative">
        <div className="relative">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted h-4 w-4" />
          <input
            ref={inputRef}
            id={fieldId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={isOpen}
            aria-activedescendant={highlightedIndex >= 0 ? `${listId}-option-${highlightedIndex}` : undefined}
            aria-invalid={shownError ? true : undefined}
            aria-describedby={describedBy}
            aria-required={required}
            disabled={disabled}
            value={query || displayValue}
            placeholder={query ? "" : placeholder}
            onClick={() => !disabled && setIsOpen(true)}
            onKeyDown={handleKeyDown}
            onChange={handleInputChange}
            onBlur={handleBlur}
            onFocus={() => !disabled && setIsOpen(true)}
            className={cn(
              controlClass,
              "h-input-md pr-10 pl-10",
              isOpen && "border-accent",
              query && "text-text",
              !query && !value && "text-muted",
            )}
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-muted" />}
            {!query && value && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange("");
                  setQuery("");
                  setHighlightedIndex(-1);
                  setUnresolvedMessage("");
                  inputRef.current?.focus();
                }}
                className="text-muted hover:text-text"
                aria-label="Limpar seleção"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {query && !value && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setQuery("");
                  setHighlightedIndex(-1);
                  inputRef.current?.focus();
                }}
                className="text-muted hover:text-text"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <ChevronDown
              aria-hidden="true"
              className={cn("h-4 w-4 text-muted transition-transform", isOpen && "rotate-180")}
            />
          </div>
        </div>

        {isOpen && (
          <Portal>
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={label}
              className="absolute z-50 mt-1 w-full max-h-60 overflow-auto rounded-sm border border-border bg-surface shadow-pop"
            >
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-2 text-sm text-muted">{emptyMessage}</li>
              ) : (
                filteredOptions.map((option, index) => (
                  <li
                    key={option.value}
                    id={`${listId}-option-${index}`}
                    role="option"
                    aria-selected={option.value === value}
                    aria-disabled={option.disabled}
                    onClick={() => handleOptionClick(option)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={cn(
                      "px-3 py-2 text-sm cursor-pointer",
                      index === highlightedIndex && "bg-accent-surface text-accent",
                      option.disabled && "text-muted cursor-not-allowed",
                      option.value === value && "font-semibold",
                    )}
                  >
                    {option.label}
                  </li>
                ))
              )}
            </ul>
          </Portal>
        )}
      </div>
      {hint && <span id={hintId} className="text-xs text-muted">{hint}</span>}
      {shownError && <span id={errorId} role="alert" className="text-xs text-danger">{shownError}</span>}
    </div>
  );
}