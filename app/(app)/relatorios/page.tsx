"use client";

import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Card, PageHeader, Skeleton, Tabs } from "@/components/ui/layout";
import { formatCents } from "@/lib/format";
import { cashMovementLabel, isCashInflow, isCashOutflow } from "@/lib/cash-movements";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart2,
  CheckCircle2,
  Clock3,
  DollarSign,
  FileClock,
  Package,
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  Budget,
  CashMovement,
  CashRegister,
  CatalogItem,
  Client,
  FinancialAccount,
  Sale,
  ServiceOrder,
  Summary,
} from "@/lib/types";

function localDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function eachLocalDate(start: Date, end: Date): string[] {
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const dates: string[] = [];
  while (cursor <= last) {
    dates.push(localDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = value.length === 10 ? new Date(`${value}T12:00:00`) : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}

function axisCents(value: number): string {
  const reais = value / 100;
  if (Math.abs(reais) >= 1000) return `R$ ${Math.round(reais / 1000)} mil`;
  return `R$ ${Math.round(reais)}`;
}

function normalizePaymentMethod(value: string | null | undefined): string {
  const method = (value ?? "").toLocaleLowerCase("pt-BR");
  if (method.includes("pix")) return "PIX";
  if (method.includes("cart")) return "Cartão";
  if (method.includes("dinheiro")) return "Dinheiro";
  return "Outros";
}

const emptySummary: Summary = {
  openOrders: 0,
  awaitingParts: 0,
  deliveredThisWeek: 0,
  budgetPendingCents: 0,
  clients: 0,
  vehicles: 0,
};

type ReportTab = "overview" | "cashflow" | "sales";
type CashPeriod = "7" | "30" | "month";
type Tone = "neutral" | "success" | "danger" | "warning" | "accent";

const reportTabs: { id: ReportTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Visão geral", icon: BarChart2 },
  { id: "cashflow", label: "Fluxo de Caixa", icon: TrendingUp },
  { id: "sales", label: "Vendas & Serviços", icon: DollarSign },
];

const cashPeriods: { id: CashPeriod; label: string }[] = [
  { id: "7", label: "7 dias" },
  { id: "30", label: "30 dias" },
  { id: "month", label: "Mês atual" },
];

const tones: Record<Tone, string> = {
  neutral: "text-text",
  success: "text-success",
  danger: "text-danger",
  warning: "text-warning",
  accent: "text-accent",
};

const tableHeadClass = "border-b border-border px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-text-subtle";
const tableCellClass = "px-3 py-2 align-middle";

type CashFlowPoint = {
  date: string;
  in: number;
  out: number;
  net: number;
  balance: number;
};

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint: string;
  tone?: Tone;
}) {
  return (
    <Card className="grid gap-2">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">{label}</p>
        <Icon className={`h-4 w-4 shrink-0 opacity-70 ${tones[tone]}`} aria-hidden="true" />
      </div>
      <p className={`text-xl font-bold ${tones[tone]}`}>{value}</p>
      <p className="text-[11px] leading-tight text-text-muted">{hint}</p>
    </Card>
  );
}

function ChartLegend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 items-center gap-2 text-xs text-text-muted">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
          <span className="truncate">{item.label}</span>
          {item.value ? <span className="shrink-0 font-semibold text-text">{item.value}</span> : null}
        </div>
      ))}
    </div>
  );
}

function CashflowTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { payload: CashFlowPoint }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="grid min-w-[190px] gap-1 rounded-lg border border-border bg-surface p-3 text-xs shadow-card">
      <p className="mb-1 font-semibold text-text">{formatDate(String(label ?? point.date))}</p>
      <div className="flex justify-between gap-4"><span className="text-text-muted">Entradas</span><span className="font-semibold text-success">{formatCents(point.in)}</span></div>
      <div className="flex justify-between gap-4"><span className="text-text-muted">Saídas</span><span className="font-semibold text-danger">{formatCents(point.out)}</span></div>
      <div className="flex justify-between gap-4"><span className="text-text-muted">Saldo do dia</span><span className="font-semibold text-text">{formatCents(point.net)}</span></div>
      <div className="mt-1 flex justify-between gap-4 border-t border-border pt-1"><span className="text-text-muted">Saldo acumulado</span><span className="font-semibold text-accent">{formatCents(point.balance)}</span></div>
    </div>
  );
}

export default function RelatoriosPage() {
  const { store, revision } = useData();
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [register, setRegister] = useState<CashRegister | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [fromDate, setFromDate] = useState(() => localDate(shiftDays(new Date(), -29)));
  const [toDate, setToDate] = useState(() => localDate(new Date()));
  const [cashPeriod, setCashPeriod] = useState<CashPeriod>("30");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      store.getSummary(),
      store.listAccounts(),
      store.listServiceOrders(),
      store.listBudgets(),
      store.listCashMovements(),
      store.getCashRegister(),
      store.listSales(),
      store.listClients(),
      store.listCatalog("product"),
    ]).then(([s, a, o, b, m, r, salesData, clientsData, products]) => {
      if (!active) return;
      setSummary(s);
      setAccounts(a);
      setOrders(o);
      setBudgets(b);
      setMovements(m);
      setRegister(r);
      setSales(salesData);
      setClients(clientsData);
      setCatalog(products);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const receivable = accounts.filter((item) => item.kind === "receivable").reduce((sum, item) => sum + item.amountCents, 0);
  const payable = accounts.filter((item) => item.kind === "payable").reduce((sum, item) => sum + item.amountCents, 0);
  const overdueReceivable = accounts.filter((item) => item.kind === "receivable" && item.status === "overdue").reduce((sum, item) => sum + item.amountCents, 0);
  const overduePayable = accounts.filter((item) => item.kind === "payable" && item.status === "overdue").reduce((sum, item) => sum + item.amountCents, 0);
  const delivered = orders.filter((item) => item.status === "delivered").length;

  const orderStatusData = [
    { name: "Abertas", value: orders.filter((item) => item.status === "open").length, color: "var(--color-accent)" },
    { name: "Aprovadas", value: orders.filter((item) => item.status === "approved").length, color: "var(--color-info)" },
    { name: "Entregues", value: delivered, color: "var(--color-success)" },
    { name: "Canceladas", value: orders.filter((item) => item.status === "cancelled").length, color: "var(--color-danger)" },
  ];

  const budgetStatusData = [
    { label: "Aprovados", value: budgets.filter((item) => item.status === "approved").length, color: "var(--color-success)" },
    { label: "Pendentes", value: budgets.filter((item) => item.status === "open").length, color: "var(--color-warning)" },
    { label: "Recusados", value: budgets.filter((item) => item.status === "cancelled" || item.status === "expired").length, color: "var(--color-danger)" },
  ];

  const projectedBalanceData = [
    { label: "A Receber", value: receivable, color: "var(--color-success)" },
    { label: "A Pagar", value: payable, color: "var(--color-danger)" },
  ];

  const today = new Date();
  const cashRangeStart = cashPeriod === "month"
    ? new Date(today.getFullYear(), today.getMonth(), 1)
    : shiftDays(today, cashPeriod === "7" ? -6 : -29);
  const cashDays = eachLocalDate(cashRangeStart, today);
  const cashPeriodMovements = movements.filter((movement) => {
    const day = localDate(new Date(movement.createdAt));
    return day >= cashDays[0] && day <= cashDays[cashDays.length - 1];
  });

  const cashByDay = new Map<string, { in: number; out: number; net: number }>();
  cashPeriodMovements.forEach((movement) => {
    const day = localDate(new Date(movement.createdAt));
    const entry = cashByDay.get(day) ?? { in: 0, out: 0, net: 0 };
    if (isCashInflow(movement.type)) {
      entry.in += movement.amountCents;
      entry.net += movement.amountCents;
    } else if (isCashOutflow(movement.type)) {
      entry.out += movement.amountCents;
      entry.net -= movement.amountCents;
    }
    cashByDay.set(day, entry);
  });

  let runningBalance = 0;
  const cashFlowByDay: CashFlowPoint[] = cashDays.map((day) => {
    const entry = cashByDay.get(day) ?? { in: 0, out: 0, net: 0 };
    runningBalance += entry.net;
    return { date: day, in: entry.in, out: entry.out, net: entry.net, balance: runningBalance };
  });

  const periodInCents = cashPeriodMovements.filter((movement) => isCashInflow(movement.type)).reduce((sum, movement) => sum + movement.amountCents, 0);
  const periodOutCents = cashPeriodMovements.filter((movement) => isCashOutflow(movement.type)).reduce((sum, movement) => sum + movement.amountCents, 0);
  const periodNetCents = periodInCents - periodOutCents;

  const paymentTotals = new Map<string, number>();
  cashPeriodMovements.filter((movement) => isCashInflow(movement.type)).forEach((movement) => {
    const method = normalizePaymentMethod(movement.paymentMethod);
    paymentTotals.set(method, (paymentTotals.get(method) ?? 0) + movement.amountCents);
  });
  const paymentColors: Record<string, string> = {
    PIX: "var(--color-accent)",
    Cartão: "var(--color-success)",
    Dinheiro: "var(--color-warning)",
    Outros: "var(--color-text-muted)",
  };
  const paymentMethodData = Array.from(paymentTotals, ([name, value]) => ({ name, value, color: paymentColors[name] }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
  const paymentTotalCents = paymentMethodData.reduce((sum, item) => sum + item.value, 0);
  const largestMovements = [...cashPeriodMovements].sort((a, b) => b.amountCents - a.amountCents).slice(0, 5);

  const filteredSales = sales.filter((sale) => {
    const day = localDate(new Date(sale.soldAt));
    return sale.status === "completed" && day >= fromDate && day <= toDate;
  });

  const salesByDayMap = new Map<string, { date: string; totalCents: number; count: number }>();
  filteredSales.forEach((sale) => {
    const date = localDate(new Date(sale.soldAt));
    const entry = salesByDayMap.get(date) ?? { date, totalCents: 0, count: 0 };
    entry.totalCents += sale.totalCents;
    entry.count += 1;
    salesByDayMap.set(date, entry);
  });
  const salesByDay = Array.from(salesByDayMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  const itemAggregates = new Map<string, { key: string; label: string; kind: string; quantity: number; totalCents: number }>();
  filteredSales.forEach((sale) => {
    sale.items.forEach((item) => {
      const key = `${item.kind}:${item.catalogId ?? item.description}`;
      const label = item.catalogId
        ? catalog.find((entry) => entry.id === item.catalogId)?.name ?? item.description
        : item.description;
      const entry = itemAggregates.get(key) ?? { key, label, kind: item.kind, quantity: 0, totalCents: 0 };
      entry.quantity += item.quantity;
      entry.totalCents += item.totalCents;
      itemAggregates.set(key, entry);
    });
  });
  const productSales = Array.from(itemAggregates.values()).filter((item) => item.kind === "product");
  const serviceSales = Array.from(itemAggregates.values()).filter((item) => item.kind === "service");
  const salesByCatalog = [...productSales, ...serviceSales].sort((a, b) => b.totalCents - a.totalCents);
  const salesTotalCents = filteredSales.reduce((sum, sale) => sum + sale.totalCents, 0);
  const productTotalCents = productSales.reduce((sum, item) => sum + item.totalCents, 0);
  const serviceTotalCents = serviceSales.reduce((sum, item) => sum + item.totalCents, 0);
  const averageTicketCents = filteredSales.length ? Math.round(salesTotalCents / filteredSales.length) : 0;

  const comparisonData = [
    { label: "Peças", totalCents: productTotalCents, quantity: productSales.reduce((sum, item) => sum + item.quantity, 0), color: "var(--color-accent)" },
    { label: "Mão de obra", totalCents: serviceTotalCents, quantity: serviceSales.reduce((sum, item) => sum + item.quantity, 0), color: "var(--color-success)" },
  ];

  const salesByClientMap = new Map<string, { name: string; count: number; totalCents: number }>();
  filteredSales.forEach((sale) => {
    const name = clients.find((client) => client.id === sale.clientId)?.name ?? "Cliente não identificado";
    const entry = salesByClientMap.get(sale.clientId) ?? { name, count: 0, totalCents: 0 };
    entry.count += 1;
    entry.totalCents += sale.totalCents;
    salesByClientMap.set(sale.clientId, entry);
  });
  const salesByClient = Array.from(salesByClientMap.values()).sort((a, b) => b.totalCents - a.totalCents);

  const salesByOrderMap = new Map<string, { number: string; client: string; count: number; totalCents: number }>();
  filteredSales.filter((sale) => sale.serviceOrderId).forEach((sale) => {
    const order = orders.find((entry) => entry.id === sale.serviceOrderId);
    if (!order) return;
    const entry = salesByOrderMap.get(order.id) ?? {
      number: order.number,
      client: clients.find((client) => client.id === order.clientId)?.name ?? "—",
      count: 0,
      totalCents: 0,
    };
    entry.count += 1;
    entry.totalCents += sale.totalCents;
    salesByOrderMap.set(order.id, entry);
  });
  const salesByOrder = Array.from(salesByOrderMap.values()).sort((a, b) => b.totalCents - a.totalCents);

  const stockRows = catalog.map((product) => {
    const stockQty = product.stockQty ?? 0;
    const minStockQty = product.minStockQty ?? 0;
    const low = stockQty <= 0 || (minStockQty > 0 && stockQty <= minStockQty);
    return {
      id: product.id,
      name: product.name,
      code: product.code,
      stockQty,
      minStockQty,
      soldQty: productSales
        .filter((item) => item.label === product.name)
        .reduce((sum, item) => sum + item.quantity, 0),
      status: stockQty <= 0 ? "Zerado" : low ? "Baixo" : "OK",
      low,
    };
  });

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  const renderOverview = () => (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={ArrowDownLeft} label="A receber" value={formatCents(receivable)} hint="Saldo em contas a receber" tone="success" />
        <KpiCard icon={ArrowUpRight} label="A pagar" value={formatCents(payable)} hint="Saldo em contas a pagar" tone="danger" />
        <KpiCard icon={FileClock} label="Orçamentos pendentes" value={formatCents(summary.budgetPendingCents)} hint="Valor aguardando decisão" tone="warning" />
        <KpiCard icon={AlertTriangle} label="Vencidas a receber" value={formatCents(overdueReceivable)} hint="Títulos em atraso" tone="danger" />
        <KpiCard icon={AlertTriangle} label="Vencidas a pagar" value={formatCents(overduePayable)} hint="Compromissos em atraso" tone="danger" />
        <KpiCard icon={CheckCircle2} label="Ordens entregues" value={String(delivered)} hint="Concluídas no histórico" tone="success" />
        <KpiCard icon={Clock3} label="Caixa" value={register?.status === "open" ? "Aberto" : "Fechado"} hint="Situação do caixa atual" tone="accent" />
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-text">Composição das ordens e saldo previsto</h2>
          <p className="text-xs text-text-muted">
            {orders.length} {orders.length === 1 ? "ordem" : "ordens"} · {summary.clients} {summary.clients === 1 ? "cliente" : "clientes"} · {summary.vehicles} {summary.vehicles === 1 ? "veículo" : "veículos"}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-subtle">Ordens de Serviço por status</h3>
            <div className="relative h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={orderStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={62} outerRadius={94} paddingAngle={2}>
                    {orderStatusData.map((item) => <Cell key={item.name} fill={item.color} />)}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [value, name]} contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-text">{orders.length}</span>
                <span className="text-[11px] uppercase tracking-wide text-text-muted">ordens</span>
              </div>
            </div>
            <div className="mt-3">
              <ChartLegend items={orderStatusData.map((item) => ({ label: item.name, color: item.color, value: String(item.value) }))} />
            </div>
          </div>

          <div className="grid gap-5">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-subtle">Orçamentos</h3>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={budgetStatusData} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }}>
                    <CartesianGrid horizontal={false} stroke="var(--color-border)" />
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="label" width={84} tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value: number) => [value, "Orçamentos"]} contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                    <Bar dataKey="value" barSize={12} radius={[0, 6, 6, 0]}>
                      {budgetStatusData.map((item) => <Cell key={item.label} fill={item.color} />)}
                      <LabelList dataKey="value" position="right" className="fill-text text-xs" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-subtle">Saldo previsto</h3>
                <span className={`text-sm font-bold ${receivable - payable >= 0 ? "text-success" : "text-danger"}`}>
                  {formatCents(receivable - payable)}
                </span>
              </div>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={projectedBalanceData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                    <CartesianGrid horizontal={false} stroke="var(--color-border)" />
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="label" width={84} tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value: number) => [formatCents(value), ""]} contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                    <Bar dataKey="value" barSize={14} radius={[0, 6, 6, 0]}>
                      {projectedBalanceData.map((item) => <Cell key={item.label} fill={item.color} />)}
                      <LabelList dataKey="value" position="right" formatter={(value: number) => formatCents(value)} className="fill-text text-xs" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </>
  );

  const renderCashflow = () => (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-text">Fluxo de Caixa</h2>
          <p className="text-xs text-text-muted">Entradas, saídas e saldo acumulado no período selecionado.</p>
        </div>
        <div className="inline-flex rounded-lg border border-border bg-surface-muted p-1" role="group" aria-label="Período do fluxo de caixa">
          {cashPeriods.map((period) => {
            const selected = cashPeriod === period.id;
            return (
              <button
                key={period.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setCashPeriod(period.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${selected ? "bg-surface text-accent shadow-card" : "text-text-muted hover:text-text"}`}
              >
                {period.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={ArrowDownLeft} label="Entradas" value={formatCents(periodInCents)} hint={`${cashDays.length} dias no período`} tone="success" />
        <KpiCard icon={ArrowUpRight} label="Saídas" value={formatCents(periodOutCents)} hint="Movimentações de saída" tone="danger" />
        <KpiCard icon={TrendingUp} label="Saldo líquido" value={formatCents(periodNetCents)} hint="Diferença do período" tone={periodNetCents >= 0 ? "success" : "danger"} />
        <KpiCard icon={Wallet} label="Caixa atual" value={register?.status === "open" ? "Aberto" : "Fechado"} hint="Situação do caixa" tone="accent" />
      </div>

      <Card className="mb-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-text">Entradas x Saídas x Saldo Acumulado</h2>
          <p className="text-xs text-text-muted">{formatDate(cashDays[0])} a {formatDate(cashDays[cashDays.length - 1])}</p>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={cashFlowByDay} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} stroke="var(--color-border)" minTickGap={24} />
              <YAxis width={88} tickFormatter={axisCents} tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} stroke="var(--color-border)" />
              <Tooltip content={<CashflowTooltip />} cursor={{ fill: "var(--color-surface-muted)" }} />
              <Legend verticalAlign="top" height={32} iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="in" name="Entradas" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="out" name="Saídas" fill="var(--color-danger)" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="balance" name="Saldo Acumulado" stroke="var(--color-accent)" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 text-sm font-semibold text-text">Entradas por Forma de Pagamento</h2>
          <p className="text-xs text-text-muted">Cartões de crédito e débito são agrupados em Cartão.</p>
          {paymentMethodData.length ? (
            <>
              <div className="relative h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={paymentMethodData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={56} outerRadius={84} paddingAngle={2}>
                      {paymentMethodData.map((item) => <Cell key={item.name} fill={item.color} />)}
                    </Pie>
                    <Tooltip formatter={(value: number) => [formatCents(value), "Entradas"]} contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-bold text-text">{formatCents(paymentTotalCents)}</span>
                  <span className="text-[11px] uppercase tracking-wide text-text-muted">entradas</span>
                </div>
              </div>
              <ChartLegend items={paymentMethodData.map((item) => ({ label: item.name, color: item.color, value: formatCents(item.value) }))} />
            </>
          ) : (
            <p className="mt-4 text-sm text-text-muted">Nenhuma entrada com forma de pagamento no período.</p>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-text">Maiores movimentações do período</h2>
          {largestMovements.length ? (
            <div className="grid gap-2">
              {largestMovements.map((movement) => {
                const inflow = isCashInflow(movement.type);
                return (
                  <div key={movement.id} className="flex items-center justify-between gap-3 rounded-lg border border-card-border px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text">{movement.description || cashMovementLabel(movement.type)}</p>
                      <p className="text-xs text-text-muted">{cashMovementLabel(movement.type)} · {formatDate(localDate(new Date(movement.createdAt)))}</p>
                    </div>
                    <span className={`shrink-0 text-sm font-bold ${inflow ? "text-success" : "text-danger"}`}>
                      {inflow ? "+" : "−"} {formatCents(movement.amountCents)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-text-muted">Nenhuma movimentação no período selecionado.</p>
          )}
        </Card>
      </div>
    </>
  );

  const renderSales = () => (
    <>
      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <p className="text-sm font-semibold text-text">Período</p>
            <p className="text-xs text-text-muted">Filtro aplicado a todos os gráficos e tabelas abaixo.</p>
          </div>
          <label className="grid gap-1 text-xs text-text-muted">
            De
            <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="rounded-lg border border-border-input bg-surface px-3 py-2 text-sm text-text" />
          </label>
          <label className="grid gap-1 text-xs text-text-muted">
            Até
            <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="rounded-lg border border-border-input bg-surface px-3 py-2 text-sm text-text" />
          </label>
        </div>
      </Card>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard icon={DollarSign} label="Faturamento no período" value={formatCents(salesTotalCents)} hint={`${filteredSales.length} ${filteredSales.length === 1 ? "venda" : "vendas"} no período`} tone="success" />
        <KpiCard icon={TrendingUp} label="Ticket médio" value={formatCents(averageTicketCents)} hint="Valor médio por venda" tone="accent" />
        <KpiCard icon={Package} label="Total em produtos" value={formatCents(productTotalCents)} hint="Peças vendidas no caixa" tone="neutral" />
        <KpiCard icon={Wrench} label="Total em serviços" value={formatCents(serviceTotalCents)} hint="Mão de obra vendida no caixa" tone="neutral" />
      </div>

      <Card className="mb-4">
        <h2 className="mb-1 text-sm font-semibold text-text">Vendas por dia</h2>
        <p className="text-xs text-text-muted">Total registrado no caixa por data, dentro do período escolhido.</p>
        <div className="mt-4 h-64">
          {salesByDay.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByDay} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={formatDate} tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} stroke="var(--color-border)" />
                <YAxis width={88} tickFormatter={axisCents} tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} stroke="var(--color-border)" />
                <Tooltip formatter={(value: number) => [formatCents(value), "Vendas"]} contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                <Bar dataKey="totalCents" name="Vendas" fill="var(--color-accent)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-text-muted">Nenhuma venda no período selecionado.</p>
          )}
        </div>
      </Card>

      <Card className="mb-4">
        <h2 className="mb-4 text-sm font-semibold text-text">Vendas por Produto/Serviço</h2>
        {salesByCatalog.length ? (
          <div className="grid gap-6 xl:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-subtle">Participação no faturamento</h3>
              <div className="grid items-center gap-4 sm:grid-cols-[minmax(220px,1fr)_minmax(180px,1fr)]">
                <div className="relative h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={salesByCatalog} dataKey="totalCents" nameKey="label" cx="50%" cy="50%" innerRadius={58} outerRadius={88} paddingAngle={2}>
                        {salesByCatalog.map((item, index) => (
                          <Cell key={item.key} fill={["var(--color-accent)", "var(--color-success)", "var(--color-warning)", "var(--color-danger)", "var(--color-info)"][index % 5]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [formatCents(value), "Faturamento"]} contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid max-h-60 gap-2 overflow-y-auto pr-1">
                  {salesByCatalog.map((item, index) => {
                    const color = ["var(--color-accent)", "var(--color-success)", "var(--color-warning)", "var(--color-danger)", "var(--color-info)"][index % 5];
                    const percent = salesTotalCents ? Math.round((item.totalCents / salesTotalCents) * 100) : 0;
                    return (
                      <div key={item.key} className="flex items-start gap-2 text-xs">
                        <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-text" title={item.label}>{item.label}</p>
                          <p className="text-text-muted">{percent}% · {formatCents(item.totalCents)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-subtle">Produtos (Peças) x Serviços (Mão de Obra)</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} stroke="var(--color-border)" />
                    <YAxis width={88} tickFormatter={axisCents} tick={{ fill: "var(--color-text-muted)", fontSize: 11 }} stroke="var(--color-border)" />
                    <Tooltip formatter={(value: number) => [formatCents(value), "Faturamento"]} contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "0.75rem" }} />
                    <Bar dataKey="totalCents" name="Faturamento" radius={[6, 6, 0, 0]}>
                      {comparisonData.map((item) => <Cell key={item.label} fill={item.color} />)}
                      <LabelList dataKey="totalCents" position="top" formatter={(value: number) => formatCents(value)} className="fill-text text-xs" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-text-muted">Nenhum produto ou serviço vinculado às vendas do período.</p>
        )}

        {salesByCatalog.length ? (
          <>
            <div className="mt-5 grid gap-3 md:hidden">
              {salesByCatalog.map((item) => (
                <article key={item.key} className="rounded-lg border border-border bg-surface p-4 text-sm shadow-sm">
                  <div className="flex justify-between gap-3"><div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">{item.kind === "product" ? "Produto" : item.kind === "service" ? "Serviço" : "Manual"}</p><p className="font-medium text-text">{item.label}</p></div><p className="font-semibold text-text">{formatCents(item.totalCents)}</p></div>
                  <p className="mt-1 text-xs text-text-muted">Qtd: {item.quantity}</p>
                </article>
              ))}
            </div>
            <div className="mt-5 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="bg-surface-muted"><tr><th className={tableHeadClass}>Tipo</th><th className={tableHeadClass}>Descrição</th><th className={`${tableHeadClass} text-right`}>Qtd</th><th className={`${tableHeadClass} text-right`}>Faturamento</th></tr></thead>
                <tbody>
                  {salesByCatalog.map((item) => (
                    <tr key={item.key} className="border-b border-border last:border-0">
                      <td className={`${tableCellClass} text-text-muted`}>{item.kind === "product" ? "Produto" : item.kind === "service" ? "Serviço" : "Manual"}</td>
                      <td className={`${tableCellClass} font-medium text-text`}>{item.label}</td>
                      <td className={`${tableCellClass} text-right text-text`}>{item.quantity}</td>
                      <td className={`${tableCellClass} text-right font-semibold text-text`}>{formatCents(item.totalCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </Card>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-text">Vendas por cliente</h2>
          {salesByClient.length ? (
            <>
              <div className="grid gap-3 md:hidden">
                {salesByClient.map((item) => (
                  <article key={item.name} className="rounded-lg border border-border bg-surface p-4 text-sm shadow-sm">
                    <div className="flex justify-between gap-3"><p className="font-medium text-text">{item.name}</p><p className="font-semibold text-text">{formatCents(item.totalCents)}</p></div>
                    <p className="mt-1 text-xs text-text-muted">{item.count} compra(s)</p>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[360px] text-left text-sm">
                  <thead className="bg-surface-muted"><tr><th className={tableHeadClass}>Cliente</th><th className={`${tableHeadClass} text-right`}>Compras</th><th className={`${tableHeadClass} text-right`}>Total</th></tr></thead>
                  <tbody>
                    {salesByClient.map((item) => (
                      <tr key={item.name} className="border-b border-border last:border-0"><td className={`${tableCellClass} truncate font-medium text-text`} title={item.name}>{item.name}</td><td className={`${tableCellClass} text-right text-text-muted`}>{item.count}</td><td className={`${tableCellClass} text-right font-semibold text-text`}>{formatCents(item.totalCents)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-sm text-text-muted">Nenhuma venda com cliente no período.</p>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold text-text">Ordens de serviço</h2>
          {salesByOrder.length ? (
            <>
              <div className="grid gap-3 md:hidden">
                {salesByOrder.map((item) => (
                  <article key={item.number} className="rounded-lg border border-border bg-surface p-4 text-sm shadow-sm">
                    <div className="flex justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-text">{item.number}</p><p className="text-xs text-text-muted truncate">{item.client}</p></div><p className="font-semibold text-text">{formatCents(item.totalCents)}</p></div>
                    <p className="mt-1 text-xs text-text-muted">{item.count} venda(s)</p>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[400px] text-left text-sm">
                  <thead className="bg-surface-muted"><tr><th className={tableHeadClass}>OS</th><th className={tableHeadClass}>Cliente</th><th className={`${tableHeadClass} text-right`}>Vendas</th><th className={`${tableHeadClass} text-right`}>Total</th></tr></thead>
                  <tbody>
                    {salesByOrder.map((item) => (
                      <tr key={item.number} className="border-b border-border last:border-0"><td className={`${tableCellClass} font-semibold text-text`}>{item.number}</td><td className={`${tableCellClass} truncate text-text-muted`} title={item.client}>{item.client}</td><td className={`${tableCellClass} text-right text-text`}>{item.count}</td><td className={`${tableCellClass} text-right font-semibold text-text`}>{formatCents(item.totalCents)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-sm text-text-muted">Nenhuma venda vinculada a OS no período.</p>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-text">Produtos vendidos x estoque</h2>
        <div className="grid gap-3 md:hidden">
          {stockRows.map((item) => (
            <article key={item.id} className={`rounded-lg border border-border p-4 text-sm shadow-sm ${item.low ? "bg-danger-surface border-danger/30" : "bg-surface"}`}>
              <div className="flex justify-between gap-3"><div className="min-w-0"><p className={`font-medium ${item.low ? "text-danger" : "text-text"}`}>{item.name}{item.code ? ` · ${item.code}` : ""}</p><p className="text-xs text-text-muted">Vendido: {item.soldQty} · Min: {item.minStockQty}</p></div><div className="text-right"><p className={`font-semibold ${item.low ? "text-danger" : "text-text"}`}>{item.stockQty}</p><p className={`text-xs font-semibold ${item.low ? "text-danger" : "text-success"}`}>{item.status}</p></div></div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-surface-muted"><tr><th className={tableHeadClass}>Produto</th><th className={`${tableHeadClass} text-right`}>Vendido no período</th><th className={`${tableHeadClass} text-right`}>Estoque atual</th><th className={`${tableHeadClass} text-right`}>Estoque mínimo</th><th className={`${tableHeadClass} text-right`}>Situação</th></tr></thead>
            <tbody>
              {stockRows.map((item) => (
                <tr key={item.id} className={`border-b border-border last:border-0 ${item.low ? "bg-danger-surface" : ""}`}>
                  <td className={`${tableCellClass} font-medium ${item.low ? "text-danger" : "text-text"}`}>{item.name}{item.code ? ` · ${item.code}` : ""}</td>
                  <td className={`${tableCellClass} text-right ${item.low ? "text-danger" : "text-text"}`}>{item.soldQty}</td>
                  <td className={`${tableCellClass} text-right font-semibold ${item.low ? "text-danger" : "text-text"}`}>{item.stockQty}</td>
                  <td className={`${tableCellClass} text-right ${item.low ? "text-danger" : "text-text-muted"}`}>{item.minStockQty}</td>
                  <td className={`${tableCellClass} text-right font-semibold ${item.low ? "text-danger" : "text-success"}`}>{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );

  return (
    <>
      <PageHeader
        eyebrow="Relatórios"
        title="Central de Relatórios"
        description="Análise financeira, operacional e de desempenho da oficina."
      />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ReportTab)} items={reportTabs} className="mb-6" />

      {activeTab === "overview" ? renderOverview() : null}
      {activeTab === "cashflow" ? renderCashflow() : null}
      {activeTab === "sales" ? renderSales() : null}
    </>
  );
}
