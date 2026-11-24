"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Card, PageHeader, Skeleton } from "@/components/ui/layout";
import { formatCents } from "@/lib/format";
import type { FinancialAccount, ServiceOrder, Summary } from "@/lib/types";

const emptySummary: Summary = { openOrders: 0, awaitingParts: 0, deliveredThisWeek: 0, budgetPendingCents: 0, clients: 0, vehicles: 0 };

export default function RelatoriosPage() {
  const { store, revision } = useData();
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([store.getSummary(), store.listAccounts(), store.listServiceOrders()]).then(([s, a, o]) => {
      if (!active) return;
      setSummary(s);
      setAccounts(a);
      setOrders(o);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const receivable = accounts.filter((item) => item.kind === "receivable").reduce((sum, item) => sum + item.amountCents, 0);
  const payable = accounts.filter((item) => item.kind === "payable").reduce((sum, item) => sum + item.amountCents, 0);
  const delivered = orders.filter((item) => item.status === "delivered").length;
  const totalOrders = orders.length || 1;
  const metrics = [
    { label: "Ordens abertas", value: String(summary.openOrders), percent: (summary.openOrders / totalOrders) * 100, tone: "bg-accent" },
    { label: "Entregues", value: String(delivered), percent: (delivered / totalOrders) * 100, tone: "bg-success" },
    { label: "Aguardando peças", value: String(summary.awaitingParts), percent: (summary.awaitingParts / totalOrders) * 100, tone: "bg-warning" },
  ] as const;

  if (loading) return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;

  return (
    <>
      <PageHeader eyebrow="Relatórios" title="Indicadores da oficina" description="Um retrato simples do que está em andamento e do que ainda falta receber." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-xs uppercase tracking-wide text-muted">A receber</p><p className="mt-1 text-xl font-bold text-success">{formatCents(receivable)}</p></Card>
        <Card><p className="text-xs uppercase tracking-wide text-muted">A pagar</p><p className="mt-1 text-xl font-bold text-danger">{formatCents(payable)}</p></Card>
        <Card><p className="text-xs uppercase tracking-wide text-muted">Orçamentos pendentes</p><p className="mt-1 text-xl font-bold text-warning">{formatCents(summary.budgetPendingCents)}</p></Card>
      </div>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-text">Composição das ordens</h2>
        <div className="mt-4 grid gap-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="grid gap-1">
              <div className="flex justify-between text-sm"><span className="text-muted">{metric.label}</span><span className="font-semibold text-text">{metric.value}</span></div>
              <div className="h-input-sm overflow-hidden rounded-pill bg-surface-muted">
                <div className={`h-full rounded-pill ${metric.tone}`} style={{ width: `${Math.min(100, Math.max(0, metric.percent))}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">Base: {orders.length} {orders.length === 1 ? "ordem" : "ordens"}, {summary.clients} {summary.clients === 1 ? "cliente" : "clientes"} e {summary.vehicles} {summary.vehicles === 1 ? "veículo" : "veículos"}.</p>
      </Card>

      <p className="mt-4 text-sm text-muted">
        Precisa do demonstrativo completo? <Link href="/relatorios/dre" className="font-semibold">Ver DRE</Link>
      </p>
    </>
  );
}
