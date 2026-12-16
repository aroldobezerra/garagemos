"use client";

import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { PageHeader, Skeleton, Card, EmptyState } from "@/components/ui/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCents, formatDate } from "@/lib/format";
import { cashMovementLabel, isCashInflow, isCashOutflow } from "@/lib/cash-movements";
import { CalendarDays } from "lucide-react";
import type { CashMovement, CashRegister } from "@/lib/types";

export default function FluxoCaixaPage() {
  const { store, revision } = useData();
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [register, setRegister] = useState<CashRegister | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("diario");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.getCashRegister(), store.listCashMovements()]).then(([reg, movs]) => {
      if (!active) return;
      setRegister(reg);
      setMovements(movs);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const totalIn = movements
    .filter((m) => isCashInflow(m.type))
    .reduce((sum, m) => sum + m.amountCents, 0);
  const totalOut = movements
    .filter((m) => isCashOutflow(m.type))
    .reduce((sum, m) => sum + m.amountCents, 0);
  const netFlow = totalIn - totalOut;

  const groupedByDay = movements.reduce((acc, m) => {
    const day = m.createdAt.split("T")[0];
    if (!acc[day]) acc[day] = [];
    acc[day].push(m);
    return acc;
  }, {} as Record<string, CashMovement[]>);

  const days = Object.keys(groupedByDay).sort().reverse();

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  return (
    <>
      <PageHeader
        eyebrow="Financeiro"
        title="Fluxo de Caixa"
        description="Controle de entradas e saídas do caixa por período."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setViewMode("diario")}>
              <CalendarDays className="w-4 h-4 mr-2" /> Diário
            </Button>
            <Button variant="secondary" onClick={() => setViewMode("semanal")}>Semanal</Button>
            <Button variant="secondary" onClick={() => setViewMode("mensal")}>Mensal</Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Card className="grid gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Entradas</p>
          <p className="text-xl font-bold text-success">{formatCents(totalIn)}</p>
          <p className="text-xs text-muted">Entradas totais</p>
        </Card>
        <Card className="grid gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Saídas</p>
          <p className="text-xl font-bold text-danger">{formatCents(totalOut)}</p>
          <p className="text-xs text-muted">Saídas totais</p>
        </Card>
        <Card className="grid gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Saldo Líquido</p>
          <p className="text-xl font-bold text-text">{formatCents(netFlow)}</p>
          <p className="text-xs text-muted">{netFlow >= 0 ? "Saldo positivo" : "Saldo negativo"}</p>
        </Card>
        <Card className="grid gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Total Movimentações</p>
          <p className="text-xl font-bold text-text">{movements.length}</p>
          <p className="text-xs text-muted">{movements.length} registro(s)</p>
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-text mb-4">Fluxo de Caixa por Dia</h2>
        <div className="grid gap-1">
          {days.length === 0 ? (
            <div className="p-4 text-center text-text-muted">Nenhuma movimentação encontrada.</div>
          ) : (
            days.map((day) => {
              const dayMovements = groupedByDay[day] || [];
              const dayIn = dayMovements
                .filter((m) => isCashInflow(m.type))
                .reduce((s, m) => s + m.amountCents, 0);
              const dayOut = dayMovements
                .filter((m) => isCashOutflow(m.type))
                .reduce((s, m) => s + m.amountCents, 0);
              const dayNet = dayIn - dayOut;
              const isPositive = dayNet >= 0;
              return (
                <div key={day} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-text-muted">{formatDate(day)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <span className={`text-sm font-semibold text-${isPositive ? "success" : "danger"}`}>
                      {formatCents(dayNet)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="text-sm font-semibold text-text mb-4">Histórico de Movimentações</h2>
        <div className="w-full min-w-0 overflow-hidden rounded-lg border border-card-border bg-card shadow-card">
          {movements.length === 0 ? (
            <div className="px-6 py-12 text-center"><EmptyState title="Nenhuma movimentação" description="Registre a primeira movimentação no caixa." /></div>
          ) : (
            <>
              <div className="grid gap-3 p-3 md:hidden">
                {movements.map((mov) => {
                  const runningTotal = (register?.openingAmountCents ?? 0) + movements.slice(0, movements.indexOf(mov) + 1).reduce((sum, m) => { if (isCashInflow(m.type)) return sum + m.amountCents; if (isCashOutflow(m.type)) return sum - m.amountCents; return sum; }, 0);
                  const isPositive = isCashInflow(mov.type);
                  const typeLabel = cashMovementLabel(mov.type);
                  return (
                    <article key={mov.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Data</p><p className="text-sm text-text-muted">{mov.createdAt}</p><p className="font-medium text-text">{mov.description}</p></div><Badge tone={isCashInflow(mov.type) ? "success" : isCashOutflow(mov.type) ? "danger" : "neutral"} label={typeLabel}>{typeLabel}</Badge></div>
                      <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Valor</dt><dd className="font-semibold text-text">{isPositive ? "+" : isCashOutflow(mov.type) ? "-" : ""} {formatCents(mov.amountCents)}</dd></div><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Saldo</dt><dd className="text-text-muted">{formatCents(runningTotal)}</dd></div></dl>
                    </article>
                  );
                })}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <caption className="sr-only">Movimentações do caixa</caption>
                  <thead><tr><th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Data</th><th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Tipo</th><th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Descrição</th><th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Forma</th><th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Valor</th><th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Saldo</th></tr></thead>
                  <tbody className="divide-y border-border/50">
                    {movements.map((mov) => {
                      const runningTotal = (register?.openingAmountCents ?? 0) + movements.slice(0, movements.indexOf(mov) + 1).reduce((sum, m) => { if (isCashInflow(m.type)) return sum + m.amountCents; if (isCashOutflow(m.type)) return sum - m.amountCents; return sum; }, 0);
                      const isPositive = isCashInflow(mov.type);
                      const typeLabel = cashMovementLabel(mov.type);
                      return (
                        <tr key={mov.id} className="hover:bg-surface-muted transition-colors duration-200">
                          <td className="px-6 py-3 text-sm text-text-muted">{mov.createdAt}</td>
                          <td className="px-6 py-3"><Badge tone={isCashInflow(mov.type) ? "success" : isCashOutflow(mov.type) ? "danger" : "neutral"} label={typeLabel}>{typeLabel}</Badge></td>
                          <td className="px-6 py-3 text-sm text-text">{mov.description}</td>
                          <td className="px-6 py-3 text-sm text-text-muted">{mov.paymentMethod ?? "—"}</td>
                          <td className="px-6 py-3 text-right font-semibold">{isPositive ? "+" : isCashOutflow(mov.type) ? "-" : ""} {formatCents(mov.amountCents)}</td>
                          <td className="px-6 py-3 text-right font-semibold text-text">{formatCents(runningTotal)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Card>
    </>
  );
}