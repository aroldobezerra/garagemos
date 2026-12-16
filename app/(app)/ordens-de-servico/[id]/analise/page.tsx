"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { useOrderBasics } from "@/components/use-order-basics";
import { formatCents, formatDateTime } from "@/lib/format";
import type { OrderAnalysis } from "@/lib/types";

function hours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}min` : `${m}min`;
}

export default function AnaliseOrdemPage() {
  const { id, order, vehicle, loading: orderLoading } = useOrderBasics();
  const { store, revision } = useData();
  const [analysis, setAnalysis] = useState<OrderAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.getOrderAnalysis(id).then((value) => {
      if (active) {
        setAnalysis(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, id]);

  if (orderLoading || loading) return <div className="grid gap-4" aria-busy="true"><Skeleton className="w-48" /><Skeleton /><Skeleton /></div>;
  if (!order || !analysis) return <EmptyState title="Ordem não encontrada" description="Volte à lista para escolher outra ordem." action={{ label: "Ver ordens", href: "/ordens-de-servico" }} />;

  const rows = [
    ["Entrada", formatDateTime(analysis.entryAt)],
    ["Previsão de entrega", formatDateTime(analysis.forecastAt)],
    ["Situação atual", analysis.situation],
    ["Responsável", analysis.responsible],
    ["Tempo decorrido", hours(analysis.elapsedMinutes)],
    ["Itens no orçamento", String(analysis.itemCount)],
    ["Itens aguardando aprovação", String(analysis.pendingCount)],
    ["Total do orçamento", formatCents(analysis.totalCents)],
    ["Total aprovado", formatCents(analysis.approvedCents)],
  ] as const;

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · ${vehicle?.plate ?? "—"}`}
        title="Análise da ordem"
        description="Tempo, responsável e valores consolidados deste atendimento."
        actions={<Link href={`/ordens-de-servico/${id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text">Voltar ao painel</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-xs uppercase tracking-wide text-muted">Tempo decorrido</p><p className="mt-1 text-xl font-bold text-text">{hours(analysis.elapsedMinutes)}</p></Card>
        <Card><p className="text-xs uppercase tracking-wide text-muted">Aprovado</p><p className="mt-1 text-xl font-bold text-success">{formatCents(analysis.approvedCents)}</p></Card>
        <Card><p className="text-xs uppercase tracking-wide text-muted">Aguardando</p><p className="mt-1 text-xl font-bold text-warning">{formatCents(analysis.totalCents - analysis.approvedCents)}</p></Card>
      </div>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-text">Linha do tempo</h2>
        <ol className="mt-4 grid gap-4">
          {rows.map(([label, value]) => (
            <li key={label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
              <span className="text-sm text-muted">{label}</span>
              <span className="text-sm font-semibold text-text">{value}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-muted">
          {analysis.closedAt ? `Atendimento encerrado em ${formatDateTime(analysis.closedAt)}.` : "Atendimento em andamento; o tempo é calculado até agora."}
        </p>
      </Card>
    </>
  );
}
