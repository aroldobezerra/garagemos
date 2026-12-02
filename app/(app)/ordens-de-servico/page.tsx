"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { formatDateTime } from "@/lib/format";
import type { Client, ServiceOrder, Vehicle } from "@/lib/types";

export default function OrdensPage() {
  const { store, revision } = useData();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("q") ?? "";
    setQuery(fromUrl);
    setSubmitted(fromUrl);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listServiceOrders(submitted), store.listClients(), store.listVehicles()]).then(([o, c, v]) => {
      if (active) {
        setOrders(o);
        setClients(c);
        setVehicles(v);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, submitted]);

  return (
    <>
      <PageHeader
        eyebrow="Atendimento"
        title="Ordens de serviço"
        description="Acompanhe o que está aberto, em execução ou entregue."
        actions={<Link href="/ordens-de-servico/novo" className="inline-flex h-input-sm items-center rounded-sm bg-accent px-4 text-xs font-semibold text-on-accent">Nova ordem</Link>}
      />

      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(event) => { event.preventDefault(); setSubmitted(query); }}
      >
        <label htmlFor="busca-ordens" className="sr-only">Buscar ordens</label>
        <input
          id="busca-ordens"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Número, placa, cliente ou situação"
          className="h-input-md min-w-0 flex-1 rounded-sm border border-border-input bg-surface px-3 text-sm"
        />
        <Button type="submit" variant="secondary">Buscar</Button>
      </form>

      <div className="w-full min-w-0 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        {loading ? (
          <div className="p-4" aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
        ) : orders.length === 0 ? (
          <div className="px-4 py-4">
            <EmptyState title="Nenhuma ordem encontrada" description="Abra uma nova ordem para começar o atendimento." action={{ label: "Abrir ordem", href: "/ordens-de-servico/novo" }} />
          </div>
        ) : (
          <>
            <div className="grid gap-3 p-3 md:hidden">
              {orders.map((order) => {
                const tone: "accent" | "success" | "muted" | "danger" = order.status === "open" ? "accent" : order.status === "approved" ? "success" : order.status === "delivered" ? "muted" : "danger";
                const label = order.status === "open" ? "Aberta" : order.status === "approved" ? "Aprovada" : order.status === "delivered" ? "Entregue" : "Cancelada";
                const client = clients.find((c) => c.id === order.clientId);
                const vehicle = vehicles.find((v) => v.id === order.vehicleId);
                return (
                  <article key={order.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Ordem</p>
                        <p className="font-semibold text-text">{order.number}</p>
                      </div>
                      <Badge tone={tone} label={label}>{label}</Badge>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div className="col-span-2 min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Cliente / placa</dt>
                        <dd className="truncate text-text">{client?.name ?? "—"}</dd>
                        <dd className="text-xs text-muted">{vehicle?.plate ?? "—"}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Situação</dt>
                        <dd className="text-text-muted">{order.situation}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Previsão</dt>
                        <dd className="text-text-muted">{formatDateTime(order.forecastAt)}</dd>
                      </div>
                    </dl>
                    <Link href={`/ordens-de-servico/${order.id}`} className="inline-flex h-input-sm items-center justify-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text hover:bg-surface-muted">Abrir ordem</Link>
                  </article>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-left text-sm">
                <caption className="sr-only">Ordens de serviço</caption>
                <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Ordem</th>
                    <th scope="col" className="px-4 py-3">Cliente / placa</th>
                    <th scope="col" className="px-4 py-3">Situação</th>
                    <th scope="col" className="px-4 py-3">Previsão</th>
                    <th scope="col" className="px-4 py-3"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const tone: "accent" | "success" | "muted" | "danger" = order.status === "open" ? "accent" : order.status === "approved" ? "success" : order.status === "delivered" ? "muted" : "danger";
                    const label = order.status === "open" ? "Aberta" : order.status === "approved" ? "Aprovada" : order.status === "delivered" ? "Entregue" : "Cancelada";
                    return (
                      <tr key={order.id} className="border-t border-border hover:bg-surface-muted">
                        <td className="px-4 py-3 font-semibold text-text">{order.number}</td>
                        <td className="px-4 py-3">
                          <span className="block text-text">{clients.find((c) => c.id === order.clientId)?.name ?? "—"}</span>
                          <span className="block text-xs text-muted">{vehicles.find((v) => v.id === order.vehicleId)?.plate ?? "—"}</span>
                        </td>
                        <td className="px-4 py-3 text-muted">{order.situation}</td>
                        <td className="px-4 py-3 text-muted">{formatDateTime(order.forecastAt)}</td>
                        <td className="px-4 py-3 text-right">
                          <Badge tone={tone} label={label}>{label}</Badge>
                          <Link href={`/ordens-de-servico/${order.id}`} className="ml-2 text-xs font-semibold">Abrir</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  );
}
