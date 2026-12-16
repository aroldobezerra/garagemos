"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Skeleton } from "@/components/ui/layout";
import type { Client, ServiceOrder, SettingOption, Vehicle } from "@/lib/types";

export default function KanbanPage() {
  const { store, revision } = useData();
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [options, setOptions] = useState<SettingOption[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      store.listServiceOrders(),
      store.listOptions("situation"),
      store.listClients(),
      store.listVehicles(),
    ]).then(([o, s, c, v]) => {
      if (!active) return;
      setOrders(o);
      setOptions(s);
      setClients(c);
      setVehicles(v);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const columns = options.length ? options : [{ id: "outros", name: "Sem situação" } as SettingOption];
  const plate = (id: string) => vehicles.find((vehicle) => vehicle.id === id)?.plate ?? "—";
  const client = (id: string) => clients.find((item) => item.id === id)?.name ?? "—";

  return (
    <>
      <PageHeader eyebrow="Operação" title="Quadro de atendimentos" description="As ordens agrupadas pela situação atual da oficina." />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {columns.map((column) => {
            const group = orders.filter((order) => order.situation === column.name);
            return (
              <section key={column.id} className="grid content-start gap-2 rounded-lg border border-border bg-surface-muted p-4">
                <header className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-text">{column.name}</h2>
                  <Badge label={`${group.length} ordens`}>{group.length}</Badge>
                </header>
                {group.length === 0 ? (
                  <p className="rounded-sm border border-border bg-surface px-3 py-4 text-xs text-muted">Nenhuma ordem aqui.</p>
                ) : group.map((order) => (
                  <Link
                    key={order.id}
                    href={`/ordens-de-servico/${order.id}`}
                    className="grid gap-1 rounded-sm border border-border bg-surface p-3 shadow-card hover:border-accent"
                  >
                    <span className="text-xs font-semibold text-accent">{order.number} · {plate(order.vehicleId)}</span>
                    <span className="truncate text-sm text-text">{client(order.clientId)}</span>
                    <span className="text-xs text-muted">{order.location}</span>
                  </Link>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
