"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { formatCents, formatDate, formatDateTime } from "@/lib/format";
import type { Budget, Client, Vehicle } from "@/lib/types";

export default function ImpressaoOrcamentoPage() {
  const { id } = useParams<{ id: string }>();
  const { store, session, revision } = useData();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    Promise.all([store.getBudget(id), store.listClients(), store.listVehicles()]).then(([found, c, v]) => {
      if (!active) return;
      setBudget(found);
      setClients(c);
      setVehicles(v);
      setLoading(false);
    });
    return () => { active = false; };
  }, [id, store, revision]);

  if (loading) {
    return (
      <main className="min-h-screen bg-bg p-4">
        <p role="status" className="text-sm text-text-muted">Preparando o orçamento para impressão…</p>
      </main>
    );
  }

  const client: Client | undefined = clients.find((item) => item.id === budget?.clientId);
  const vehicle: Vehicle | undefined = vehicles.find((item) => item.id === budget?.vehicleId);
  const org = session?.org;
  const address = client?.address;
  const workshopAddress = [org?.address?.street, org?.address?.number, org?.address?.district, org?.address?.city, org?.address?.state]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="min-h-screen bg-bg">
      <div className="no-print mx-auto flex max-w-content flex-wrap items-center justify-between gap-2 p-4">
        <Link href={`/orcamentos/${id}`} className="text-sm font-semibold text-accent">
          Voltar ao orçamento
        </Link>
        <Button onClick={() => window.print()}>
          <Printer aria-hidden="true" /> Imprimir orçamento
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
              <p className="text-xs text-text-muted">{org?.document}</p>
              <p className="text-xs text-text-muted">{workshopAddress}</p>
              <p className="text-xs text-text-muted">{org?.phone} · {org?.email}</p>
            </div>
          </div>
          <div className="grid gap-1 text-right">
            <h1 className="text-xl font-bold">Orçamento</h1>
            <p className="text-sm font-semibold text-accent">{budget?.number ?? "—"}</p>
            <p className="text-xs text-text-muted">Emitido em {formatDateTime(budget?.createdAt ?? "")}</p>
            <p className="text-xs text-text-muted">Validade: {formatDate(budget?.validUntil ?? "")}</p>
          </div>
        </header>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1 rounded-sm border border-border bg-surface p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-text-muted">Cliente</h2>
            <p className="text-sm font-semibold">{client?.name ?? "—"}</p>
            <p className="text-xs text-text-muted">{client?.document || "—"}</p>
            <p className="text-xs text-text-muted">{client?.phones.find(Boolean) ?? "—"}</p>
            <p className="text-xs text-text-muted">{client?.email || "—"}</p>
            {address ? (
              <p className="text-xs text-text-muted">
                {[address.street, address.number, address.district, address.city, address.state].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>
          <div className="grid gap-1 rounded-sm border border-border bg-surface p-4">
            <h2 className="text-xs font-bold uppercase tracking-wide text-text-muted">Veículo</h2>
            <p className="text-sm font-semibold">{vehicle?.plate ?? "—"}</p>
            <p className="text-xs text-text-muted">{[vehicle?.brand, vehicle?.model].filter(Boolean).join(" ") || "—"}</p>
            <p className="text-xs text-text-muted">{vehicle?.yearModel || "—"}</p>
          </div>
        </section>

        <section className="rounded-sm border border-border bg-surface p-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-text-muted">Descrição</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm">{budget?.description || "—"}</p>
        </section>

        <section className="flex items-center justify-between border-t border-border pt-4">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-text-muted">Valor total</h2>
            <p className="text-xs text-text-muted">Validade até {formatDate(budget?.validUntil ?? "")}</p>
          </div>
          <p className="text-2xl font-bold text-accent">{formatCents(budget?.totalCents ?? 0)}</p>
        </section>
      </article>
    </main>
  );
}
