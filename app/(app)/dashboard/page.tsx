"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, ClipboardList, Package, Users } from "lucide-react";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconTile } from "@/components/ui/icon-tile";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { formatCents, formatDateTime } from "@/lib/format";
import type { Appointment, Client, ServiceOrder, Summary, Vehicle } from "@/lib/types";

const emptySummary: Summary = {
  openOrders: 0,
  awaitingParts: 0,
  deliveredThisWeek: 0,
  budgetPendingCents: 0,
  clients: 0,
  vehicles: 0,
};

const statusTone = {
  open: "accent",
  approved: "success",
  delivered: "muted",
  cancelled: "danger",
} as const;

export default function DashboardPage() {
  const { store, revision, session } = useData();
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      store.getSummary(),
      store.listServiceOrders(),
      store.listAppointments(),
      store.listClients(),
      store.listVehicles(),
    ]).then(([s, o, a, c, v]) => {
      if (!active) return;
      setSummary(s);
      setOrders(o.slice(0, 5));
      setAppointments(a.slice(0, 4));
      setClients(c);
      setVehicles(v);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [store, revision]);

  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "Cliente";
  const plate = (id: string) => vehicles.find((v) => v.id === id)?.plate ?? "—";

  const cards = [
    { label: "Ordens abertas", value: String(summary.openOrders), icon: ClipboardList, tone: "accent" },
    { label: "Aguardando peças", value: String(summary.awaitingParts), icon: Package, tone: "warning" },
    { label: "Entregues", value: String(summary.deliveredThisWeek), icon: ArrowUpRight, tone: "success" },
    { label: "Clientes", value: String(summary.clients), icon: Users, tone: "muted" },
  ] as const;

  return (
    <>
      <PageHeader
        eyebrow={session ? session.org.name : "Visão geral"}
        title="Visão geral"
        description="O que precisa de atenção agora na oficina."
        actions={
          <Button size="sm" onClick={() => window.location.assign("/ordens-de-servico/novo")}>
            Nova ordem
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="grid gap-3 transition-transform duration-base ease-brand hover:-translate-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted">{label}</span>
              <IconTile icon={Icon} tone={tone} className="h-input-sm w-input-sm rounded-sm" />
            </div>
            {loading ? <Skeleton className="w-8" /> : <p className="text-xl font-bold text-text">{value}</p>}
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Atendimentos recentes</h2>
            <Link href="/ordens-de-servico" className="text-xs font-semibold">Ver todos</Link>
          </div>
          {loading ? (
            <div className="grid gap-2" aria-busy="true">
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              title="Nenhum atendimento ainda"
              description="Abra uma ordem para acompanhar o serviço da oficina."
              action={{ label: "Abrir ordem", href: "/ordens-de-servico/novo" }}
            />
          ) : (
            <ul className="grid gap-2">
              {orders.map((order) => (
                <li key={order.id} className="flex items-center gap-3 rounded-sm border border-border p-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/ordens-de-servico/${order.id}`} className="text-sm font-semibold text-text hover:underline">
                      {order.number} · {plate(order.vehicleId)}
                    </Link>
                    <p className="truncate text-xs text-muted">{clientName(order.clientId)} · {order.situation}</p>
                  </div>
                  <Badge tone={statusTone[order.status]}>
                    {order.status === "open" ? "Aberta" : order.status === "approved" ? "Aprovada" : order.status === "delivered" ? "Entregue" : "Cancelada"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Próximos compromissos</h2>
            <IconTile icon={CalendarDays} tone="accent" className="h-input-sm w-input-sm rounded-sm" />
          </div>
          {loading ? (
            <div className="grid gap-2" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>
          ) : appointments.length === 0 ? (
            <EmptyState
              title="Agenda livre"
              description="Quando houver agendamentos, eles aparecem aqui."
              action={{ label: "Ver agenda", href: "/agenda" }}
            />
          ) : (
            <ul className="grid gap-2">
              {appointments.map((appointment) => (
                <li key={appointment.id} className="flex items-start gap-3 rounded-sm border border-border p-3">
                  <span className="text-xs font-semibold text-accent">{formatDateTime(appointment.startsAt)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-text">{appointment.title}</span>
                    <span className="block text-xs text-muted">{appointment.plate} · {appointment.responsible}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4 grid gap-1">
        <div className="flex items-center gap-2">
          <IconTile icon={ClipboardList} tone="warning" className="h-input-sm w-input-sm rounded-sm" />
          <h2 className="text-sm font-semibold text-text">Orçamentos pendentes</h2>
        </div>
        <p className="text-xs text-muted">Itens aguardando aprovação do cliente.</p>
        {loading ? <Skeleton className="mt-4 w-24" /> : (
          <p className="mt-2 text-xl font-bold text-text">{formatCents(summary.budgetPendingCents)}</p>
        )}
      </Card>
    </>
  );
}
