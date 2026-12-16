"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Pencil, Printer } from "lucide-react";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { cn, formatCents, formatDateTime } from "@/lib/format";
import type { BudgetItem, Client, Member, ServiceOrder, Vehicle } from "@/lib/types";

export default function PainelOrdemPage() {
  const { id } = useParams<{ id: string }>();
  const { store, revision, refresh } = useData();
  const [order, setOrder] = useState<ServiceOrder | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      store.getServiceOrder(id),
      store.listBudgetItems(id),
      store.listTeam(),
      store.listClients(),
      store.listVehicles(),
    ]).then(async ([foundOrder, foundItems, foundTeam, clients, vehicles]) => {
      if (!active) return;
      setOrder(foundOrder);
      setItems(foundItems);
      setTeam(foundTeam);
      setClient(clients.find((item) => item.id === foundOrder?.clientId) ?? null);
      setVehicle(vehicles.find((item) => item.id === foundOrder?.vehicleId) ?? null);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision, id]);

  async function deliver() {
    await store.setOrderStatus(id, "delivered");
    refresh();
  }

  if (loading) {
    return (
      <div className="grid gap-4" aria-busy="true">
        <Skeleton className="w-48" />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (!order) {
    return (
      <EmptyState
        title="Ordem não encontrada"
        description="Ela pode ter sido removida ou o link está desatualizado."
        action={{ label: "Ver ordens", href: "/ordens-de-servico" }}
      />
    );
  }

  const total = items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
  const responsible = team.find((member) => member.id === order.responsibleId)?.name ?? "—";
  const statusTone = order.status === "open" ? "accent" : order.status === "approved" ? "success" : order.status === "delivered" ? "muted" : "danger";

  const actions = [
    { label: "Editar", href: `/ordens-de-servico/${id}/editar` },
    { label: "Itens e orçamento", href: `/ordens-de-servico/${id}/itens` },
    { label: "Pagamento", href: `/ordens-de-servico/${id}/pagamento` },
    { label: "Solicitações de peças", href: `/ordens-de-servico/${id}/pecas` },
    { label: "Fotos", href: `/ordens-de-servico/${id}/fotos` },
    { label: "Checklist", href: `/ordens-de-servico/${id}/checklists` },
    { label: "Enviar", href: `/ordens-de-servico/${id}/envio` },
  ];

  return (
    <>
      <PageHeader
        eyebrow={`${order.number} · ${vehicle?.plate ?? "—"}`}
        title={client?.name ?? "Atendimento"}
        description={`${vehicle?.brand ?? ""} ${vehicle?.model ?? ""}`.trim() || "Ordem de serviço"}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/ordens-de-servico/${id}/editar`}
              className="inline-flex h-input-sm items-center gap-2 rounded-sm border border-border-input px-3 text-xs font-semibold text-text hover:bg-surface-muted"
            >
              <Pencil aria-hidden="true" className="h-4 w-4" /> Editar
            </Link>
            <Link
              href={`/ordens-de-servico/${id}/impressao`}
              className="inline-flex h-input-sm items-center gap-2 rounded-sm border border-border-input px-3 text-xs font-semibold text-text hover:bg-surface-muted"
            >
              <Printer aria-hidden="true" className="h-4 w-4" /> Imprimir
            </Link>
            <Link href={`/ordens-de-servico/${id}/itens`} className="inline-flex h-input-sm items-center rounded-sm bg-accent px-4 text-xs font-semibold text-on-accent">
              Compor orçamento
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-sm font-semibold text-text">Dados do atendimento</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              ["Cliente", client?.name ?? "—"],
              ["Veículo", [vehicle?.brand, vehicle?.model].filter(Boolean).join(" ") || "—"],
              ["Placa", vehicle?.plate ?? "—"],
              ["Responsável", responsible],
              ["Situação", order.situation],
              ["Localização", order.location],
              ["Entrada", formatDateTime(order.entryAt)],
              ["Previsão", formatDateTime(order.forecastAt)],
              ["Quilometragem", order.km || "—"],
            ].map(([label, value]) => (
              <div key={label} className="grid gap-1">
                <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
                <dd className="text-sm text-text">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone={statusTone} label={order.status === "open" ? "Aberta" : order.status === "approved" ? "Aprovada" : order.status === "delivered" ? "Entregue" : "Cancelada"}>
              {order.status === "open" ? "Aberta" : order.status === "approved" ? "Aprovada" : order.status === "delivered" ? "Entregue" : "Cancelada"}
            </Badge>
            {order.tow && <Badge tone="warning" label="Reboque">Reboque</Badge>}
            {order.reservice && <Badge tone="accent" label="Reserviço">Reserviço</Badge>}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-text">Total do orçamento</h2>
          <p className="mt-3 text-xl font-bold text-text">{formatCents(total)}</p>
          <p className="mt-1 text-xs text-muted">{items.length} {items.length === 1 ? "item" : "itens"} · {items.filter((item) => item.approval === "pending").length} aguardando aprovação</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={deliver} disabled={order.status === "delivered"}>
            {order.status === "delivered" ? "Já entregue" : "Marcar como entregue"}
          </Button>
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-text">Descrição para o cliente</h2>
        <p className="mt-2 text-sm text-muted">{order.customerDescription || "Sem descrição informada."}</p>
        <div className="mt-4 rounded-sm bg-surface-muted p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Observação interna</h3>
          <p className={cn("mt-1 text-sm", order.internalNotes ? "text-text" : "text-muted")}>
            {order.internalNotes || "Nenhuma observação da equipe."}
          </p>
        </div>
      </Card>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-text">Ações da ordem</h2>
        <nav aria-label="Ações da ordem" className="mt-3 flex flex-wrap gap-2">
          {actions.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className="inline-flex h-input-sm items-center rounded-sm border border-border-input bg-surface px-3 text-xs font-semibold text-text hover:bg-surface-muted"
            >
              {action.label}
            </Link>
          ))}
        </nav>
      </Card>
    </>
  );
}
