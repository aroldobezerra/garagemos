"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowUpRight, ClipboardList, Package, Users } from "lucide-react";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardSubtitle, EmptyState, Skeleton, SectionGroup } from "@/components/ui/layout";
import { cn, formatCents, formatDateTime, formatDate } from "@/lib/format";
import { isRevenueMovement } from "@/lib/cash-movements";
import { canAccessModule } from "@/lib/modules";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import type { Appointment, CashMovement, Client, ServiceOrder, Summary, Vehicle } from "@/lib/types";

const emptySummary: Summary = {
  openOrders: 0,
  awaitingParts: 0,
  deliveredThisWeek: 0,
  budgetPendingCents: 0,
  clients: 0,
  vehicles: 0,
};

const statusTone: Record<string, "success" | "warning" | "danger" | "muted"> = {
  open: "warning",
  approved: "success",
  delivered: "muted",
  cancelled: "danger",
};

const statusLabel: Record<string, string> = {
  open: "Aberta",
  approved: "Aprovada",
  delivered: "Entregue",
  cancelled: "Cancelada",
} as const;

const metricCards = [
  { label: "Ordens abertas", value: "openOrders", icon: ClipboardList, tone: "accent" },
  { label: "Aguardando peças", value: "awaitingParts", icon: Package, tone: "warning" },
  { label: "Entregues esta semana", value: "deliveredThisWeek", icon: ArrowUpRight, tone: "success" },
  { label: "Clientes", value: "clients", icon: Users, tone: "neutral" },
] as const;

export default function DashboardPage() {
  const { store, revision, session } = useData();
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [revenueData, setRevenueData] = useState<Array<{ date: string; value: number }>>([]);
  const [statusData, setStatusData] = useState<Array<{ name: string; value: number; color: string }>>([]);
  const [stockAlerts, setStockAlerts] = useState({ atMinimum: 0, outOfStock: 0 });
  const [stockLoading, setStockLoading] = useState(true);

  const canSeeStock = canAccessModule(session?.member.role, session?.member.moduleAccess, "catalogo");

  useEffect(() => {
    let active = true;
    Promise.all([
      store.getSummary(),
      store.listServiceOrders(),
      store.listAppointments(),
      store.listClients(),
      store.listVehicles(),
      store.listCashMovements(),
    ]).then(([s, o, a, c, v, movements]: [Summary, ServiceOrder[], Appointment[], Client[], Vehicle[], CashMovement[]]) => {
      if (!active) return;
      setSummary(s);
      setOrders(o.slice(0, 5));
      setAppointments(a.slice(0, 4));
      setClients(c);
      setVehicles(v);
      setLoading(false);

      const allOrders = o;
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return d.toISOString().split("T")[0];
      });

      const revenueByDay = last7Days.map((day) => ({
        date: day,
        value: movements
          .filter((m) => isRevenueMovement(m.type) && m.createdAt.startsWith(day))
          .reduce((sum, m) => sum + m.amountCents, 0),
      }));
      setRevenueData(revenueByDay);

      const situationMap = new Map<string, number>();
      allOrders.forEach((ord) => {
        situationMap.set(ord.situation, (situationMap.get(ord.situation) || 0) + 1);
      });
      const statusColors: Record<string, string> = {
        Recepção: "#C85A32",
        "Aguardando peças": "#B45309",
        "Em execução": "#2D3B2D",
        Finalizado: "#7C5A3A",
        Entregue: "#5A6B52",
      };
      const statusArray = Array.from(situationMap.entries()).map(([name, value]) => ({
        name,
        value,
        color: statusColors[name] || "#64748b",
      }));
      setStatusData(statusArray);
    });
    return () => {
      active = false;
    };
  }, [store, revision]);

  useEffect(() => {
    if (!canSeeStock) {
      setStockAlerts({ atMinimum: 0, outOfStock: 0 });
      setStockLoading(false);
      return;
    }

    let active = true;
    setStockLoading(true);
    store
      .listCatalog("product")
      .then((items) => {
        if (!active) return;
        const outOfStock = items.filter((item) => (item.stockQty ?? 0) <= 0).length;
        const atMinimum = items.filter((item) => {
          const stockQty = item.stockQty ?? 0;
          const minStockQty = item.minStockQty ?? 0;
          return stockQty > 0 && minStockQty > 0 && stockQty <= minStockQty;
        }).length;
        setStockAlerts({ atMinimum, outOfStock });
        setStockLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setStockAlerts({ atMinimum: 0, outOfStock: 0 });
        setStockLoading(false);
      });

    return () => {
      active = false;
    };
  }, [store, revision, canSeeStock]);

  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "Cliente";
  const plate = (id: string) => vehicles.find((v) => v.id === id)?.plate ?? "—";

  return (
    <>

      {/* Métricas principais */}
      <div className="dashboard-grid">
        {loading ? (
          metricCards.map((_, i) => (
            <div key={i} className="rounded-xl p-6 bg-card border border-card-border shadow-card animate-pulse">
              <div className="flex items-center justify-between">
                <div className="h-8 w-24 skeleton-title" />
                <div className="h-4 w-8 skeleton-text" />
              </div>
              <div className="mt-4 h-12 w-12 skeleton-title" />
            </div>
          ))
        ) : (
          metricCards.map(({ label, value, icon: Icon, tone }) => {
            const toneClass = {
              accent: "bg-accent-surface text-accent",
              warning: "bg-warning-surface text-warning",
              success: "bg-success-surface text-success",
              neutral: "bg-surface-muted text-text-muted",
            }[tone];
            return (
              <Card key={label} className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 p-4 sm:p-6 hover:shadow-lg transition-shadow duration-200 min-w-0">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", toneClass)}>
                  <Icon className="w-5 h-5 shrink-0" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-subtle uppercase tracking-wider">{label}</p>
                  <p className="text-xl font-bold text-text truncate">{summary[value as keyof Summary]}</p>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Seção de gráficos */}
      <SectionGroup title="Análise" description="Receita por dia e distribuição de ordens por situação.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col h-full">
            <CardHeader>
              <CardTitle>Receita (últimos 7 dias)</CardTitle>
              <CardSubtitle>Entradas de receita registradas no caixa.</CardSubtitle>
            </CardHeader>
            <div className="h-80 min-h-[320px] flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) => formatDate(value)}
                    tick={{ fill: "var(--color-text-muted)", fontSize: 12 }}
                    stroke="var(--color-border)"
                  />
                  <YAxis
                    width={88}
                    tickFormatter={(value) => formatCents(Number(value))}
                    tick={{ fill: "var(--color-text-muted)", fontSize: 12 }}
                    stroke="var(--color-border)"
                  />
                  <Tooltip
                    formatter={(value: number) => [formatCents(Number(value)), "Receita"]}
                    labelFormatter={(label) => `Data: ${formatDate(String(label))}`}
                    contentStyle={{
                      backgroundColor: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "0.75rem",
                      color: "var(--color-text)",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name="Receita"
                    stroke="var(--color-accent)"
                    strokeWidth={3}
                    dot={{ fill: "var(--color-accent)", strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="flex flex-col h-full">
            <CardHeader>
              <CardTitle>Ordens por situação</CardTitle>
              <CardSubtitle>Distribuição das ordens atuais.</CardSubtitle>
            </CardHeader>
            <div className="h-80 min-h-[320px] flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="45%"
                    innerRadius={68}
                    outerRadius={96}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [`${value} OS`, name]}
                    contentStyle={{
                      backgroundColor: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "0.75rem",
                      color: "var(--color-text)",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </SectionGroup>

      {canSeeStock ? (
        <SectionGroup title="Estoque" description="Produtos que exigem reposição.">
          <Card className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-surface text-warning">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-warning">Itens no mínimo</p>
                <p className="text-2xl font-bold text-text">{stockLoading ? "—" : stockAlerts.atMinimum}</p>
                <p className="mt-1 text-xs text-text-muted">Acima de zero e no limite definido.</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger-surface text-danger">
                <Package className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-danger">Zerados</p>
                <p className="text-2xl font-bold text-text">{stockLoading ? "—" : stockAlerts.outOfStock}</p>
                <p className="mt-1 text-xs text-text-muted">Sem unidades disponíveis.</p>
              </div>
            </div>

            <Link href="/catalogo/produtos" className="text-sm font-medium text-accent hover:underline">
              Ver produtos
              <svg className="ml-1 inline h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </Card>
        </SectionGroup>
      ) : null}

      {/* Seção de atendimentos recentes */}
      <SectionGroup
        title="Atendimentos recentes"
        description="Últimas ordens de serviço criadas."
        action={
          <Link href="/ordens-de-servico" className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-medium text-accent hover:underline">
            Ver todas
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        }
      >

        <div className="space-y-2">
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-3/4" />
              <Skeleton className="h-12 w-2/4" />
              <Skeleton className="h-12 w-1/4" />
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              title="Nenhum atendimento ainda"
              description="Abra uma ordem para acompanhar o serviço da oficina."
              action={{ label: "Abrir ordem", href: "/ordens-de-servico/novo" }}
            />
          ) : (
            <div className="space-y-2">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/ordens-de-servico/${order.id}`}
                  className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4 hover:bg-surface-muted hover:border-accent transition-all duration-200"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-text">{order.number}</span>
                      <span className="text-xs text-text-muted">{plate(order.vehicleId)}</span>
                    </div>
                    <p className="truncate text-sm text-text-muted">
                      {clientName(order.clientId)} · {statusLabel[order.status]}
                    </p>
                  </div>
                  <Badge tone={statusTone[order.status] as "accent" | "success" | "muted" | "danger"} label={statusLabel[order.status]}>
                    {statusLabel[order.status]}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </SectionGroup>

      {/* Seção de compromissos e orçamentos pendentes */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionGroup title="Próximos compromissos" description="Agendamentos para os próximos dias.">
          <div className="space-y-3">
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-3/4" />
                <Skeleton className="h-12 w-2/4" />
              </div>
            ) : appointments.length === 0 ? (
              <div className="rounded-lg border border-border bg-surface-muted p-6 text-center">
                <svg className="w-8 h-8 mx-auto text-text-muted mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm text-text-muted">Sem compromissos agendados.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {appointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3 hover:bg-surface-muted transition-colors duration-200"
                  >
                    <span className="text-xs font-bold text-accent">{formatDateTime(appointment.startsAt)}</span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-sm text-text">{appointment.title}</span>
                      <span className="block text-xs text-text-muted">{appointment.plate} · {appointment.responsible}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SectionGroup>

        <SectionGroup title="Orçamentos pendentes" description="Itens aguardando aprovação do cliente.">
          <Card className="flex items-center gap-4 p-6 rounded-xl border border-warning/20 bg-warning-surface">
            <div className="w-10 h-10 rounded-xl bg-warning-surface flex items-center justify-center text-warning">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-warning uppercase tracking-wider">Orçamentos pendentes</p>
              <p className="text-2xl font-bold text-text">{loading ? "—" : formatCents(summary.budgetPendingCents)}</p>
              <p className="text-xs text-warning mt-1">Itens aguardando aprovação do cliente.</p>
            </div>
          </Card>
        </SectionGroup>
      </div>
    </>
  );
}