"use client";

import * as React from "react";
import { X, Trash2, Banknote, Smartphone, CreditCard } from "lucide-react";
import { formatCents, parseCurrencyToCents } from "@/lib/format";
import { Button } from "./button";
import { CurrencyInput } from "./currency-input";
import type { ReceiptItem, ReceiptPayment } from "./receipt";

export type PaymentMethodItem = {
  id: string;
  method: string;
  amount: string;
};

export const PAYMENT_METHODS_MODAL = [
  { value: "Dinheiro", label: "Dinheiro", icon: Banknote, color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-400/30 dark:border-green-400" },
  { value: "PIX", label: "PIX", icon: Smartphone, color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-400/30 dark:border-blue-400" },
  { value: "Cartão de Crédito", label: "Cartão Crédito", icon: CreditCard, color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-purple-400/30 dark:border-purple-400" },
  { value: "Cartão de Débito", label: "Cartão Débito", icon: CreditCard, color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-400/30 dark:border-indigo-400" },
] as const;

interface PaymentModalProps {
  open: boolean;
  totalCents: number;
  onClose: () => void;
  onConfirm: (payments: ReceiptPayment[], receiptItems: ReceiptItem[]) => void;
  description?: string;
  items?: ReceiptItem[];
  className?: string;
}

export function PaymentModal({
  open,
  totalCents,
  onClose,
  onConfirm,
  description,
  items,
  className,
}: PaymentModalProps) {
  const [payments, setPayments] = React.useState<PaymentMethodItem[]>([]);
  const [currentMethod, setCurrentMethod] = React.useState<string | null>(null);
  const [currentAmount, setCurrentAmount] = React.useState("");

  const totalPaid = payments.reduce((sum, p) => sum + parseCurrencyToCents(p.amount), 0);
  const remaining = totalCents - totalPaid;

  const availableMethods = PAYMENT_METHODS_MODAL.filter(
    (m) => !payments.some((p) => p.method === m.value)
  );

  const receiptItems: ReceiptItem[] = items && items.length > 0
    ? items
    : [
        {
          description: description || "Venda",
          quantity: 1,
          unitPriceCents: totalCents,
          totalCents,
          kind: "manual",
        },
      ];

  const receiptPayments: ReceiptPayment[] = payments
    .filter((p) => parseCurrencyToCents(p.amount) > 0)
    .map((p) => ({
      method: p.method,
      amount: parseCurrencyToCents(p.amount),
    }));

  function selectMethod(method: string) {
    setCurrentMethod(method);
  }

  function addPayment() {
    if (!currentMethod) return;
    const amt = parseCurrencyToCents(currentAmount) || remaining;
    const amountToAdd = Math.min(amt, Math.max(0, remaining));
    if (amountToAdd <= 0) return;

    setPayments([...payments, {
      id: `${currentMethod}-${Date.now()}`,
      method: currentMethod,
      amount: (amountToAdd / 100).toFixed(2).replace(".", ","),
    }]);
    setCurrentAmount("");
    setCurrentMethod(null);
  }

  function removePayment(id: string) {
    setPayments(payments.filter((p) => p.id !== id));
  }

  function handleConfirm() {
    if (remaining !== 0) return;
    onConfirm(receiptPayments, receiptItems);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl dark:bg-surface">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-text-subtle">Recebimento</h3>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase text-text-subtle">Total da venda</div>
              <div className="text-2xl font-black text-text">{formatCents(totalCents)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase text-text-subtle">Falta pagar</div>
              <div className={`text-xl font-black ${remaining > 0 ? "text-danger" : "text-success"}`}>
                {formatCents(Math.max(0, remaining))}
              </div>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {availableMethods.map((m) => (
              <button
                key={m.value}
                onClick={() => selectMethod(m.value)}
                className={`flex flex-col items-center gap-1 rounded-xl border-2 py-3 text-[9px] font-bold uppercase transition-all ${
                  currentMethod === m.value
                    ? m.color.replace("/30", "/20") + " scale-105 shadow-md"
                    : "border-border-input bg-surface text-text-muted hover:border-accent hover:text-accent"
                }`}
              >
                {m.icon && <m.icon className="mb-1 h-4 w-4" />}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {currentMethod && (
            <div className="mb-4 flex items-end gap-2">
              <CurrencyInput
                id="pagamento-valor-parcela"
                label={`Valor de ${currentMethod}`}
                value={currentAmount}
                onChange={setCurrentAmount}
                placeholder="0,00"
                className="flex-1"
              />
              <Button
                onClick={addPayment}
                className="rounded-lg bg-accent px-6 text-[10px] font-bold uppercase text-accent-surface transition-all hover:bg-accent/80"
              >
                Lançar
              </Button>
            </div>
          )}

          <div className="space-y-2 pr-2">
            {payments.length > 0 ? (
              payments.map((p) => {
                const methodConfig = PAYMENT_METHODS_MODAL.find((m) => m.value === p.method);
                const Icon = methodConfig?.icon;
                const amount = parseCurrencyToCents(p.amount);
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface p-2 text-[10px] font-bold uppercase"
                  >
                    <div className="flex items-center gap-2">
                      {Icon && <Icon className="h-3 w-3 text-text-muted" />}
                      <span>{p.method}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>{formatCents(amount)}</span>
                      <button
                        onClick={() => removePayment(p.id)}
                        className="ml-2 text-text-muted transition-colors hover:text-danger"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-4 text-center text-sm text-text-subtle">
                Nenhuma forma de pagamento selecionada
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 border-t border-border px-6 py-4">
          <Button
            disabled={remaining !== 0}
            onClick={handleConfirm}
            className={`w-full py-4 rounded-xl font-bold uppercase text-[10px] transition-all ${
              remaining !== 0
                ? "bg-surface-muted text-text-muted disabled:opacity-50 disabled:cursor-not-allowed"
                : "bg-accent text-accent-surface hover:bg-accent/80 shadow-lg"
            }`}
          >
            {remaining !== 0 ? `Pagamento incompleto (falta ${formatCents(remaining)})` : "Concluir Venda"}
          </Button>
          <Button
            variant="outline"
            onClick={onClose}
            className="w-full py-3 rounded-xl mt-2 font-bold uppercase text-[10px] text-text-muted border-border hover:bg-surface-muted transition-colors"
          >
            Cancelar (ESC)
          </Button>
        </div>
      </div>
    </div>
  );
}
