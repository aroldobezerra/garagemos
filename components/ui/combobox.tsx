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
  /** Ação fixa na primeira posição da lista, fora do filtro (ex.: "Cadastro de cliente"). */
  leadingAction?: { label: string; onSelect: () => void };
  /** Modo busca: vazio mostra só a leadingAction; resultados aparecem após N caracteres. */
  searchMode?: boolean;
  /** Mínimo de caracteres para buscar (padrão 2). */
  minSearchChars?: number;
  /** Limite de resultados exibidos (padrão 6). */
  maxResults?: number;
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
  leadingAction,
  searchMode = false,
  minSearchChars = 2,
  maxResults = 6,
}: ComboboxProps) {
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const [unresolvedMessage, setUnresolvedMessage] = React.useState("");
  const [listStyle, setListStyle] = React.useState<React.CSSProperties>({});
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const anchorRef = React.useRef<HTMLDivElement>(null);
  const fieldId = React.useId();
  const listId = `${fieldId}-list`;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const shownError = error || unresolvedMessage;
  const errorId = shownError ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  // Debounce leve para não filtrar a cada tecla.
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  const searchReady = !searchMode || debouncedQuery.trim().length >= minSearchChars;
  const filteredOptions = React.useMemo(() => {
    if (searchMode) {
      if (!searchReady) return [];
      const filter = filterOption ?? ((opt, q) => normalize(opt.label).includes(normalize(q)));
      return options.filter((opt) => filter(opt, debouncedQuery)).slice(0, maxResults);
    }
    if (!query) return options;
    const filter = filterOption ?? ((opt, q) => opt.label.toLowerCase().includes(q.toLowerCase()));
    return options.filter((opt) => filter(opt, query));
  }, [options, query, debouncedQuery, filterOption, searchMode, searchReady, maxResults]);

  const selectedOption = React.useMemo(() => options.find((opt) => opt.value === value), [options, value]);

  React.useEffect(() => {
    if (!query || value || !searchReady) return;
    const option = resolveOption(debouncedQuery);
    if (option && !option.disabled) {
      onChange(option.value);
      setQuery("");
      setUnresolvedMessage("");
    }
  }, [options, query, debouncedQuery, value, filterOption, onChange, searchReady]);

  React.useEffect(() => {
    setHighlightedIndex(-1);
  }, [isOpen, query]);

  // Ancora a lista (renderizada via Portal no body) exatamente abaixo do campo.
  React.useEffect(() => {
    if (!isOpen) return;
    function position() {
      const input = inputRef.current;
      if (!input) return;
      const rect = input.getBoundingClientRect();
      setListStyle({
        position: "fixed",
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        maxHeight: Math.min(240, window.innerHeight - rect.bottom - 12),
        margin: 0,
      });
    }
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [isOpen]);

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
    const filter = filterOption ?? ((option: Option, q: string) => normalize(option.label).includes(normalize(q)));
    const matches = options.filter((option) => filter(option, text));
    if (searchMode) return matches.length === 1 ? matches[0] : undefined;
    return matches.length === 1 ? matches[0] : undefined;
  }

  const hasLeadingAction = Boolean(leadingAction);

  function handleLeadingSelect() {
    leadingAction?.onSelect();
    setIsOpen(false);
    setQuery("");
    setHighlightedIndex(-1);
    setUnresolvedMessage("");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    const maxIndex = filteredOptions.length - 1 + (hasLeadingAction ? 1 : 0);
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
        if (hasLeadingAction && highlightedIndex === 0) {
          handleLeadingSelect();
          break;
        }
        const optionIndex = highlightedIndex - (hasLeadingAction ? 1 : 0);
        const option = highlightedIndex >= 0 ? filteredOptions[optionIndex] : resolveOption(searchMode ? debouncedQuery : query);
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
        if (hasLeadingAction && highlightedIndex === 0) {
          handleLeadingSelect();
          break;
        }
        const optionIndex = highlightedIndex - (hasLeadingAction ? 1 : 0);
        const option = highlightedIndex >= 0 ? filteredOptions[optionIndex] : resolveOption(searchMode ? debouncedQuery : query);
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
      const option = query.trim() ? resolveOption(searchMode ? debouncedQuery : query) : undefined;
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
      <div className="relative" ref={anchorRef}>
        <div className="relative">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted h-4 w-4" />
          <input
            ref={inputRef}
            id={fieldId}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={isOpen}
            aria-activedescendant={highlightedIndex >= 0
              ? (hasLeadingAction && highlightedIndex === 0
                ? `${listId}-leading`
                : `${listId}-option-${highlightedIndex - (hasLeadingAction ? 1 : 0)}`)
              : undefined}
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
              style={listStyle}
              className="z-50 max-h-60 overflow-y-auto overscroll-contain rounded-sm border border-border bg-surface shadow-pop"
            >
              {leadingAction && (
                <li
                  id={`${listId}-leading`}
                  role="option"
                  aria-selected={false}
                  onClick={handleLeadingSelect}
                  onMouseEnter={() => setHighlightedIndex(0)}
                  className={cn(
                    "px-3 py-2 text-sm cursor-pointer border-b border-border font-semibold text-accent",
                    highlightedIndex === 0 && "bg-accent-surface",
                  )}
                >
                  <span aria-hidden="true" className="mr-1">＋</span> {leadingAction.label}
                </li>
              )}
              {filteredOptions.length === 0 ? (
                searchMode && !searchReady ? null : (
                  <li className="px-3 py-2 text-sm text-muted">{emptyMessage}</li>
                )
              ) : (
                filteredOptions.map((option, index) => {
                  const visualIndex = index + (hasLeadingAction ? 1 : 0);
                  return (
                    <li
                      key={option.value}
                      id={`${listId}-option-${index}`}
                      role="option"
                      aria-selected={option.value === value}
                      aria-disabled={option.disabled}
                      onClick={() => handleOptionClick(option)}
                      onMouseEnter={() => setHighlightedIndex(visualIndex)}
                      className={cn(
                        "px-3 py-2 text-sm cursor-pointer",
                        visualIndex === highlightedIndex && "bg-accent-surface text-accent",
                        option.disabled && "text-muted cursor-not-allowed",
                        option.value === value && "font-semibold",
                      )}
                    >
                      {option.label}
                    </li>
                  );
                })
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