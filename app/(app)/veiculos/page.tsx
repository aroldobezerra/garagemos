"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import type { Client, Vehicle } from "@/lib/types";

export default function VeiculosPage() {
  const { store, revision } = useData();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("q") ?? "";
    setQuery(fromUrl);
    setSubmitted(fromUrl);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listVehicles(submitted), store.listClients()]).then(([v, c]) => {
      if (active) {
        setVehicles(v);
        setClients(c);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, submitted]);

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Veículos"
        description="Encontre o carro pelo identificador que você tem em mãos."
        actions={<Link href="/veiculos/novo" className="inline-flex h-input-sm items-center rounded-sm bg-accent px-4 text-xs font-semibold text-on-accent">Novo veículo</Link>}
      />

      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(event) => { event.preventDefault(); setSubmitted(query); }}
      >
        <label htmlFor="busca-veiculos" className="sr-only">Buscar veículos</label>
        <input
          id="busca-veiculos"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Placa, marca, modelo ou cliente"
          className="h-input-md min-w-0 flex-1 rounded-sm border border-border-input bg-surface px-3 text-sm"
        />
        <Button type="submit" variant="secondary">Buscar</Button>
      </form>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Veículos cadastrados</caption>
          <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Placa</th>
              <th scope="col" className="px-4 py-3">Marca / modelo</th>
              <th scope="col" className="px-4 py-3">Cliente</th>
              <th scope="col" className="px-4 py-3">Ano</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-4"><Skeleton /><Skeleton className="mt-2" /></td></tr>
            ) : vehicles.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-4">
                <EmptyState title="Nenhum veículo encontrado" description="Cadastre o veículo para vincular os atendimentos." action={{ label: "Cadastrar veículo", href: "/veiculos/novo" }} />
              </td></tr>
            ) : vehicles.map((vehicle) => (
              <tr key={vehicle.id} className="border-t border-border hover:bg-surface-muted">
                <td className="px-4 py-3 font-semibold text-text">{vehicle.plate}</td>
                <td className="px-4 py-3 text-text">{vehicle.brand} {vehicle.model}</td>
                <td className="px-4 py-3 text-muted">{clients.find((c) => c.id === vehicle.clientId)?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted">{vehicle.yearModel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
