export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatCents(cents: number): string {
  return currency.format(cents / 100);
}

export function parseCurrencyToCents(value: string): number {
  if (!value || value.trim() === "") return 0;
  const cleaned = value.trim().replace(/[^\d,.-]/g, "");
  // Se tem vírgula, trata como decimal brasileiro (ex: "50,25" → 50.25 → 5025 centavos)
  if (cleaned.includes(",")) {
    const normalized = cleaned.replace(/\./g, "").replace(",", ".");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0;
  }
  // Se é número inteiro sem vírgula, multiplica por 100 (ex: "50" → 5000 centavos = R$ 50,00)
  const digitsOnly = cleaned.replace(/[^\d]/g, "");
  if (!digitsOnly) return 0;
  const parsed = Number(digitsOnly);
  return Number.isFinite(parsed) ? parsed * 100 : 0;
}

/** Quantidade decimal em pt-BR sem devolver NaN para campo vazio ou inválido. */
export function parseQuantity(value: string): number {
  const normalized = value.replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

const quantity = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

export function formatQuantity(value: number): string {
  return quantity.format(value);
}

export function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}

export function formatDateTime(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function toDateTimeLocal(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/** CEP em pt-BR com máscara 00000-000, sem engaspar durante a digitação. */
export function formatCep(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

/** CPF (000.000.000-00) ou CNPJ (00.000.000/0001-00), conforme os dígitos informados. */
export function formatDocument(value: string): string {
  const digits = onlyDigits(value).slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return digits
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

/** Telefone com DDD: (00) 0000-0000 ou (00) 00000-0000. */
export function formatPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length < 3) return digits.length === 2 ? `(${digits})` : digits;
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  const size = digits.length <= 10 ? 4 : 5;
  const prefix = rest.slice(0, size);
  const suffix = rest.slice(size);
  return `(${ddd}) ${prefix}${suffix ? `-${suffix}` : ""}`;
}

/** Linha curta de margem usada em catálogo, aceitando valores negativos. */
export function formatMargin(costCents: number, priceCents: number): string | null {
  if (!Number.isFinite(costCents) || !Number.isFinite(priceCents)) return null;
  const marginCents = priceCents - costCents;
  const percentage = priceCents > 0 ? (marginCents / priceCents) * 100 : 0;
  const formattedPercentage = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(percentage);
  return `Margem estimada: ${formatCents(marginCents)} (${formattedPercentage}%)`;
}
