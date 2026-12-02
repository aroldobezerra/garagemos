import type { CashMovementType } from "@/lib/types";

/**
 * O domínio aceita os tipos atuais (pt-BR) e os aliases legados vindos da API.
 * Centralizar a classificação evita que filtros divergentes escondam
 * movimentações em caixa, fluxo de caixa ou relatórios.
 */
/**
 * Abertura e fechamento representam o saldo inicial/final, não entradas ou
 * saídas: o valor de abertura já vem de `openingAmountCents`.
 */
const INFLOW_TYPES = new Set<CashMovementType>([
  "deposit",
  "sale",
  "receita",
  "suprimento",
]);

const OUTFLOW_TYPES = new Set<CashMovementType>([
  "withdrawal",
  "expense",
  "despesa",
  "sangria",
]);

/** Entradas que representam faturamento real (não inclui abertura ou suprimento). */
const REVENUE_TYPES = new Set<CashMovementType>(["sale", "receita"]);

export function isCashInflow(type: CashMovementType): boolean {
  return INFLOW_TYPES.has(type);
}

export function isCashOutflow(type: CashMovementType): boolean {
  return OUTFLOW_TYPES.has(type);
}

export function isRevenueMovement(type: CashMovementType): boolean {
  return REVENUE_TYPES.has(type);
}

export function cashMovementLabel(type: CashMovementType): string {
  const labels: Record<CashMovementType, string> = {
    opening: "Abertura",
    deposit: "Depósito",
    sale: "Venda",
    expense: "Despesa",
    withdrawal: "Saque",
    closing: "Fechamento",
    receita: "Receita",
    despesa: "Despesa",
    sangria: "Sangria",
    suprimento: "Suprimento",
  };
  return labels[type] ?? type;
}
