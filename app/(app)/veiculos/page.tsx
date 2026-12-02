"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Skeleton, SectionGroup } from "@/components/ui/layout";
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
        actions={
          <Link
            href="/veiculos/novo"
            className="inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-medium text-on-accent transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-accent hover:[background-color:var(--color-accent-hover)] active:[background-color:var(--color-accent-hover)]"
          >
            Novo veículo
          </Link>
        }
      />

      <SectionGroup title="Busca" description="Filtre veículos por placa, marca, modelo ou cliente.">
        <form
          className="flex flex-wrap gap-3 items-end"
          onSubmit={(event) => { event.preventDefault(); setSubmitted(query); }}
        >
          <div className="flex-1 min-w-0">
            <label className="form-label">Buscar veículos</label>
            <input
              id="busca-veiculos"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Placa, marca, modelo ou cliente"
              className="input-field filled"
            />
          </div>
          <Button type="submit" variant="primary">
            Buscar
          </Button>
        </form>
      </SectionGroup>

      <SectionGroup>
        <div className="w-full min-w-0 overflow-hidden rounded-xl border border-card-border bg-card shadow-card">
          {loading ? (
            <div className="p-6 space-y-3" aria-busy="true">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : vehicles.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <EmptyState
                title="Nenhum veículo encontrado"
                description="Cadastre o veículo para vincular os atendimentos."
                action={{ label: "Cadastrar veículo", href: "/veiculos/novo" }}
              />
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-3 md:hidden">
                {vehicles.map((vehicle) => (
                  <article key={vehicle.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Placa</p>
                      <p className="font-semibold text-text">{vehicle.plate}</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div className="col-span-2 min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Marca / modelo</dt>
                        <dd className="text-text">{vehicle.brand} {vehicle.model}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Cliente</dt>
                        <dd className="truncate text-text-muted">{clients.find((c) => c.id === vehicle.clientId)?.name ?? "—"}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Ano</dt>
                        <dd className="text-text-muted">{vehicle.yearModel}</dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <caption className="sr-only">Veículos cadastrados</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Placa</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Marca / modelo</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Cliente</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Ano</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-border/50">
                    {vehicles.map((vehicle) => (
                      <tr key={vehicle.id} className="hover:bg-surface-muted transition-colors duration-200">
                        <td className="px-6 py-4 font-semibold text-text">{vehicle.plate}</td>
                        <td className="px-6 py-4 text-sm text-text">{vehicle.brand} {vehicle.model}</td>
                        <td className="px-6 py-4 text-sm text-text-muted">{clients.find((c) => c.id === vehicle.clientId)?.name ?? "—"}</td>
                        <td className="px-6 py-4 text-sm text-text-muted">{vehicle.yearModel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </SectionGroup>
    </>
  );
}