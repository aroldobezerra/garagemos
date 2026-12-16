"use client";

import * as React from "react";
import { cn, formatCents, parseCurrencyToCents } from "@/lib/format";
import { Trash2, Plus, CreditCard, Smartphone, Banknote, X } from "lucide-react";
import { Button } from "./button";
import { InputField } from "./field";

export type PaymentMethodItem = {
  id: string;
  method: string;
  amount: string;
};

export const PAYMENT_METHODS = [
  { value: "Dinheiro", label: "Dinheiro", icon: Banknote },
  { value: "PIX", label: "PIX", icon: Smartphone },
  { value: "Cartão de Crédito", label: "Cartão de Crédito", icon: CreditCard },
  { value: "Cartão de Débito", label: "Cartão de Débito", icon: CreditCard },
] as const;

interface PaymentMethodSelectorProps {
  total: number; // valor total em centavos
  value: PaymentMethodItem[];
  onChange: (items: PaymentMethodItem[]) => void;
  error?: string;
  className?: string;
}

export function PaymentMethodSelector({
  total,
  value,
  onChange,
  error,
  className,
}: PaymentMethodSelectorProps) {
  const [items, setItems] = React.useState<PaymentMethodItem[]>(value);

  const totalPaid = items.reduce((sum, item) => sum + parseCurrencyToCents(item.amount), 0);
  const remaining = total - totalPaid;
  const isFullyPaid = remaining <= 0;
  const overpaid = remaining < 0;

  const availableMethods = PAYMENT_METHODS.filter(
    (m) => !items.some((i) => i.method === m.value)
  );

  React.useEffect(() => {
    onChange(items);
  }, [items, onChange]);

  function addPaymentMethod() {
    if (availableMethods.length === 0) return;
    const method = availableMethods[0];
    const newItem: PaymentMethodItem = {
      id: `${method.value}-${Date.now()}`,
      method: method.value,
      amount: "",
    };
    setItems([...items, newItem]);
  }

  function removePaymentMethod(id: string) {
    setItems(items.filter((i) => i.id !== id));
  }

  function updateAmount(id: string, amount: string) {
    setItems(items.map((i) => (i.id === id ? { ...i, amount } : i)));
  }

  function clearAll() {
    setItems([]);
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-text-subtle uppercase">Formas de pagamento</span>
        {items.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearAll}>
            <X className="w-3 h-3 mr-1" /> Limpar tudo
          </Button>
        )}
      </div>

      {items.length === 0 && availableMethods.length > 0 && (
        <div className="flex items-center justify-center py-4 text-center text-sm text-text-muted">
          Nenhuma forma de pagamento selecionada. Adicione abaixo.
        </div>
      )}

      <div className="space-y-2">
        {items.map((item) => {
          const methodConfig = PAYMENT_METHODS.find((m) => m.value === item.method);
          const Icon = methodConfig?.icon;
          const itemAmount = parseCurrencyToCents(item.amount);
          const itemPercentage = total > 0 ? (itemAmount / total) * 100 : 0;

          return (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-border-input bg-surface p-3 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent transition-all duration-200"
            >
              <div className="flex items-center gap-2 w-20">
                {Icon && <Icon className="w-4 h-4 text-text-muted" />}
                <span className="text-xs font-medium text-text">{item.method}</span>
              </div>
              <div className="flex-1">
                <InputField
                  label="Valor (R$)"
                  value={item.amount}
                  onChange={(e) => updateAmount(item.id, e.target.value)}
                  placeholder="0,00"
                  className="text-sm"
                />
              </div>
              <div className="w-24 text-right">
                <span className={`text-xs font-semibold ${itemAmount > 0 ? "text-text" : "text-text-muted"}`}>
                  {formatCents(itemAmount)}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removePaymentMethod(item.id)}
                className="h-8 w-8 p-0"
                aria-label="Remover forma de pagamento"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          );
        })}
      </div>

      {availableMethods.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={addPaymentMethod}
          className="w-full"
          disabled={items.length >= PAYMENT_METHODS.length}
        >
          <Plus className="w-3 h-3 mr-1" />
          Adicionar forma de pagamento
        </Button>
      )}

      <div className="pt-3 border-t border-border flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-text-subtle">Total da venda</span>
          <p className="text-sm font-bold text-text">{formatCents(total)}</p>
        </div>
        <div className="text-right">
          <span className="text-xs font-semibold text-text-subtle">Pago</span>
          <p className={`text-sm font-bold ${isFullyPaid ? "text-success" : overpaid ? "text-danger" : "text-warning"}`}>
            {formatCents(totalPaid)}
          </p>
        </div>
      </div>

      {remaining > 0 && (
        <div className="pt-2">
          <span className="text-xs font-semibold text-warning">
            Restante a pagar: {formatCents(remaining)}
          </span>
        </div>
      )}

      {overpaid && (
        <div className="pt-2">
          <span className="text-xs font-semibold text-danger">
            Valor excedente: {formatCents(Math.abs(remaining))}
          </span>
        </div>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
