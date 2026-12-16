"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { useOrderBasics } from "@/components/use-order-basics";
import { Button } from "@/components/ui/button";
import { formatCents, formatDateTime } from "@/lib/format";
import { emptyAddress } from "@/lib/seed";
import type { BudgetItem } from "@/lib/types";

export default function ImpressaoOrdemPage() {
  const { id } = useParams<{ id: string }>();
  const { session, store, revision } = useData();
  const { order, client, vehicle, loading } = useOrderBasics();
  const [items, setItems] = useState<BudgetItem[]>([]);
  const org = session?.org;

  useEffect(() => {
    if (!id) return;
    let active = true;
    store.listBudgetItems(id).then((value) => {
      if (active) setItems(value);
    });
    return () => { active = false; };
  }, [id, store, revision]);

  if (loading || !order) {
    return (
      <main className="min-h-screen bg-bg p-4">
        <p role="status" className="text-sm text-muted">Preparando a ordem para impressão…</p>
      </main>
    );
  }

  const total = items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
  const address = client?.address;
  const workshop = org?.address ?? emptyAddress;
  const workshopAddress = [workshop.street, workshop.number, workshop.district, workshop.city, workshop.state]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="min-h-screen bg-bg">
      <div className="no-print mx-auto flex max-w-content flex-wrap items-center justify-between gap-2 p-4">
        <Link href={`/ordens-de-servico/${id}`} className="text-sm font-semibold text-accent">
          Voltar à ordem
        </Link>
        <Button onClick={() => window.print()}>
          <Printer aria-hidden="true" /> Imprimir ordem
        </Button>
      </div>

      <article
        data-print-sheet
        className="mx-auto grid max-w-content gap-4 bg-card p-4 text-text shadow-card sm:p-6"
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-start gap-4">
            {org?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={org.logo} alt={`Logotipo de ${org.name}`} className="h-16 w-16 rounded-sm object-contain" />
            ) : null}
            <div className="grid gap-1">
              <p className="text-lg font-bold">{org?.name ?? "Oficina"}</p>
              <p className="text-xs text-muted">{org?.document}</p>
              <p className="text-xs text-muted">{workshopAddress}</p>
              <p className="text-xs text-muted">{org?.phone} · {org?.email}</p>
            </div>
          </div>
          <div className="grid gap-1 text-right">
            <h1 className="text-xl font-bold">Ordem de serviço</h1>
            <p className="text-sm font-semibold text-accent">{order.number}</p>
            <p className="text-xs text-muted">Emitida em {formatDateTime(order.createdAt)}</p>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1 rounded-sm border border-border bg-surface p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted">Cliente</h2>
            <p className="text-sm font-semibold">{client?.name ?? "—"}</p>
            <p className="text-xs text-muted">{client?.document}</p>
            <p className="text-xs text-muted">{client?.phones.find(Boolean) ?? "—"}</p>
            <p className="text-xs text-muted">{client?.email || "—"}</p>
            <p className="text-xs text-muted">
              {address
                ? [address.street, address.number, address.district, address.city, address.state]
                    .filter(Boolean)
                    .join(" · ")
                : "—"}
            </p>
          </div>
          <div className="grid gap-1 rounded-sm border border-border bg-surface p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted">Veículo e atendimento</h2>
            <p className="text-sm font-semibold">
              {vehicle?.plate ?? "—"} · {vehicle?.brand ?? ""} {vehicle?.model ?? ""}
            </p>
            <p className="text-xs text-muted">
              {[vehicle?.version, vehicle?.yearFactory, vehicle?.yearModel, vehicle?.color].filter(Boolean).join(" · ") || "—"}
            </p>
            <p className="text-xs text-muted">Quilometragem: {order.km || "—"}</p>
            <p className="text-xs text-muted">Entrada: {formatDateTime(order.entryAt)}</p>
            <p className="text-xs text-muted">Previsão: {formatDateTime(order.forecastAt)}</p>
            <p className="text-xs text-muted">
              Situação: {order.situation || "—"} · Local: {order.location || "—"} · Responsável: {order.responsibleId || "—"}
            </p>
          </div>
        </section>

        <section className="grid gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-muted">Descrição para o cliente</h2>
          <p className="rounded-sm border border-border bg-surface p-4 text-sm">
            {order.customerDescription || "—"}
          </p>
        </section>

        <section className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-muted">Produtos e serviços</h2>
            <p className="text-sm font-semibold">Total: {formatCents(total)}</p>
          </div>
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Itens da ordem {order.number}</caption>
            <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="border border-border p-2">Descrição</th>
                <th scope="col" className="border border-border p-2">Qtd.</th>
                <th scope="col" className="border border-border p-2">Unitário</th>
                <th scope="col" className="border border-border p-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="border border-border p-2 text-muted">Nenhum item registrado.</td>
                </tr>
              ) : items.map((item) => (
                <tr key={item.id}>
                  <td className="border border-border p-2">{item.description}</td>
                  <td className="border border-border p-2">{item.quantity}</td>
                  <td className="border border-border p-2">{formatCents(item.unitPriceCents)}</td>
                  <td className="border border-border p-2">{formatCents(item.quantity * item.unitPriceCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="grid gap-2 sm:grid-cols-2">
          <p className="border-t border-border pt-2 text-xs text-muted">Assinatura da oficina</p>
          <p className="border-t border-border pt-2 text-xs text-muted">Assinatura do cliente</p>
        </section>

        <footer className="border-t border-border pt-2 text-xs text-muted">
          {order.internalNotes ? `Observação interna: ${order.internalNotes}` : "GaragemOS · Documento gerado pelo sistema da oficina."}
        </footer>
      </article>
    </main>
  );
}
