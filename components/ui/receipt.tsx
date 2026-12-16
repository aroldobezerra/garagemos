"use client";

import * as React from "react";
import { cn, formatDateTime } from "@/lib/format";
import { CreditCard, Smartphone, Banknote, Truck, Plus } from "lucide-react";

export type ReceiptPayment = {
  method: string;
  amount: number; // em centavos
};

export type ReceiptItem = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  kind?: "product" | "service" | "manual";
};

export interface ReceiptProps {
  receiptNumber: string;
  saleNumber?: string;
  serviceOrderNumber?: string;
  clientName?: string;
  clientDocument?: string;
  vehiclePlate?: string;
  operatorName?: string;
  items: ReceiptItem[];
  payments: ReceiptPayment[];
  totalCents: number;
  organizationName: string;
  organizationDocument?: string;
  className?: string;
}

const PAYMENT_ICONS: Record<string, typeof Plus> = {
  Dinheiro: Banknote,
  PIX: Smartphone,
  "Cartão de Crédito": CreditCard,
  "Cartão de Débito": CreditCard,
};

const ITEM_KIND_LABELS: Record<NonNullable<ReceiptItem["kind"]>, string> = {
  product: "Produto",
  service: "Serviço",
  manual: "Outro",
};

const receiptCurrency = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function receiptMoney(cents: number): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  const sign = safeCents < 0 ? "-" : "";
  return `${sign}R$\u00a0${receiptCurrency.format(Math.abs(safeCents) / 100)}`;
}

function Money({ cents, className }: { cents: number; className?: string }) {
  return <span className={cn("receipt-money whitespace-nowrap", className)}>{receiptMoney(cents)}</span>;
}

function getPaymentIcon(method: string) {
  const Icon = PAYMENT_ICONS[method] || Plus;
  return <Icon className="w-4 h-4 text-text-muted" />;
}

/** Imprime somente o comprovante e restaura a tela ao terminar. */
export function printReceipt(onAfterPrint?: () => void): void {
  if (typeof window === "undefined") return;
  const source = document.querySelector<HTMLElement>(".receipt-print");
  if (!source) {
    onAfterPrint?.();
    return;
  }

  // Isolar o comprovante evita que estilos utilitários da página reapareçam
  // na impressão: apenas o clone é deixado visível.
  const host = document.createElement("div");
  host.id = "receipt-print-host";
  host.style.cssText = "position:absolute;left:0;top:0;width:80mm;";
  host.appendChild(source.cloneNode(true));
  document.body.appendChild(host);

  const hidden: Array<{ element: HTMLElement; display: string; priority: string }> = [];
  for (const child of Array.from(document.body.children)) {
    if (child === host) continue;
    const element = child as HTMLElement;
    hidden.push({
      element,
      display: element.style.getPropertyValue("display"),
      priority: element.style.getPropertyPriority("display"),
    });
    element.style.setProperty("display", "none", "important");
  }

  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    host.remove();
    for (const item of hidden) {
      if (item.display) item.element.style.setProperty("display", item.display, item.priority);
      else item.element.style.removeProperty("display");
    }
    window.removeEventListener("afterprint", cleanup);
    window.clearTimeout(timer);
    onAfterPrint?.();
  };
  const timer = window.setTimeout(cleanup, 2000);
  window.addEventListener("afterprint", cleanup);
  window.requestAnimationFrame(() => window.print());
}

export function Receipt({
  receiptNumber,
  saleNumber,
  serviceOrderNumber,
  clientName,
  clientDocument,
  vehiclePlate,
  operatorName,
  items,
  payments,
  totalCents,
  organizationName = "Oficina",
  organizationDocument,
  className,
}: ReceiptProps) {
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const now = new Date();

  return (
    <div className={cn("receipt-paper mx-auto w-full", className)}>
      <div className="receipt-print w-full max-w-full overflow-hidden rounded-lg border border-dashed border-border bg-surface p-4">
        <div className="text-center">
          <p className="mb-2 flex items-center justify-center gap-1 text-xs font-semibold uppercase tracking-wider text-accent">
            <Truck className="h-3 w-3" /> Recibo de Venda
          </p>
          <h1 className="text-lg font-bold leading-tight text-text">{organizationName}</h1>
          {organizationDocument && (
            <p className="text-xs text-text-muted">{organizationDocument}</p>
          )}
          <p className="break-all text-xs text-text-muted">
            {saleNumber ? `Venda ${saleNumber}` : `#${receiptNumber}`}
          </p>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <div>
            <dt className="font-semibold text-text-subtle">Data/Hora</dt>
            <dd className="break-words text-text">{formatDateTime(now.toISOString())}</dd>
          </div>
          <div className="text-right">
            <dt className="font-semibold text-text-subtle">Caixa</dt>
            <dd className="break-words text-text">PDV-01</dd>
          </div>
        </dl>

        {operatorName && (
          <p className="mt-2 break-words text-center text-xs text-text-muted">
            Operador: {operatorName}
          </p>
        )}

        {clientName && (
          <div className="mt-3 rounded-lg border border-border bg-surface-muted p-2">
            <p className="text-xs font-semibold text-text-subtle">Cliente</p>
            <p className="break-words text-sm font-medium text-text">{clientName}</p>
            {clientDocument && (
              <p className="break-words text-xs text-text-muted">{clientDocument}</p>
            )}
            {serviceOrderNumber && (
              <p className="break-words text-xs text-text-muted">OS: {serviceOrderNumber}</p>
            )}
            {vehiclePlate && (
              <p className="break-words text-xs text-text-muted">Placa: {vehiclePlate}</p>
            )}
          </div>
        )}

        <div className="mt-4">
          <table className="receipt-table text-left text-xs">
            <tbody>
              {items.length > 0 ? (
                items.map((item, index) => (
                  <tr key={`${item.description}-${index}`} className="border-b border-border/50 align-top">
                    <td colSpan={4} className="receipt-cell">
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                          {item.kind && (
                            <span className="text-[10px] font-semibold uppercase text-text-subtle">
                              {ITEM_KIND_LABELS[item.kind]}
                            </span>
                          )}
                          <span className="min-w-0 break-words text-text">{item.description}</span>
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-text-muted">
                          <span>
                            Qtd <span className="font-medium text-text">{item.quantity}</span>
                          </span>
                          <span>
                            Unit. <Money cents={item.unitPriceCents} />
                          </span>
                          <span className="font-semibold text-text">
                            Total <Money cents={item.totalCents} />
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="receipt-cell py-4 text-center text-text-muted">
                    Nenhum item detalhado
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-border font-bold text-text">
                <td colSpan={2} className="receipt-cell text-right">Total</td>
                <td colSpan={2} className="receipt-cell text-right text-accent">
                  <Money cents={totalCents} />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
            Formas de Pagamento
          </p>
          <div className="space-y-1">
            {payments.map((payment, index) => (
              <div
                key={`${payment.method}-${index}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-border px-2 py-1"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {getPaymentIcon(payment.method)}
                  <span className="break-words text-xs text-text">{payment.method}</span>
                </div>
                <Money cents={payment.amount} className="shrink-0 text-xs font-semibold text-text" />
              </div>
            ))}
            <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
              <span className="text-[10px] font-semibold uppercase text-text-subtle">Total Pago</span>
              <Money cents={totalPaid} className="shrink-0 text-xs font-bold text-success" />
            </div>
          </div>
        </div>

        <div className="mt-4 border-t border-border pt-3 text-center">
          <p className="text-[10px] text-text-muted">
            Obrigado pela preferência!<br />
            Volte sempre.
          </p>
          <p className="mt-1 text-[10px] text-text-muted">
            Este comprovante não é documento fiscal.
          </p>
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: 80mm auto; margin: 0; }
        }
      `}</style>
    </div>
  );
}
