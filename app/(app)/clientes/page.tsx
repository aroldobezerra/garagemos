"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { Card, EmptyState, PageHeader, Skeleton, SectionGroup } from "@/components/ui/layout";
import type { Client } from "@/lib/types";

export default function ClientesPage() {
  const { store, revision } = useData();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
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
    store.listClients(submitted).then((value) => {
      if (active) {
        setClients(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, submitted]);

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Clientes"
        description="Encontre a ficha de quem a oficina atende."
        actions={
          <Link
            href="/clientes/novo"
            className="inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-medium text-on-accent transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent focus:ring-offset-surface bg-accent hover:[background-color:var(--color-accent-hover)] active:[background-color:var(--color-accent-hover)]"
          >
            Novo cliente
          </Link>
        }
      />

      <SectionGroup title="Busca" description="Filtre clientes por nome, documento, cidade ou placa.">
        <form
          className="flex flex-wrap gap-3 items-end"
          onSubmit={(event) => { event.preventDefault(); setSubmitted(query); }}
        >
          <div className="flex-1 min-w-0">
            <label className="form-label">Buscar clientes</label>
            <input
              id="busca-clientes"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Nome, documento, cidade ou placa"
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
          ) : clients.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <EmptyState
                title="Nenhum cliente encontrado"
                description="Tente outro termo ou cadastre um novo cliente."
                action={{ label: "Cadastrar cliente", href: "/clientes/novo" }}
              />
            </div>
          ) : (
            <>
              <div className="grid gap-3 p-3 md:hidden">
                {clients.map((client) => (
                  <article key={client.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Nome</p>
                      <p className="font-semibold text-text">{client.name}</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Documento</dt>
                        <dd className="break-words text-text-muted">{client.document}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Telefone</dt>
                        <dd className="text-text-muted">{client.phones.find(Boolean) ?? "—"}</dd>
                      </div>
                      <div className="col-span-2 min-w-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Cidade</dt>
                        <dd className="text-text-muted">{client.address.city}/{client.address.state}</dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/veiculos/novo?cliente=${client.id}`}
                        aria-label={`Cadastrar veículo para ${client.name}`}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-border-input bg-surface px-3 py-2 text-xs font-medium text-accent hover:bg-surface-muted hover:text-accent-hover transition-colors duration-200"
                      >
                        Novo veículo
                      </Link>
                      <Link
                        href={`/clientes/novo?cliente=${client.id}`}
                        aria-label={`Editar ${client.name}`}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-border-input bg-surface px-3 py-2 text-xs font-medium text-accent hover:bg-surface-muted hover:text-accent-hover transition-colors duration-200"
                      >
                        Editar
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <caption className="sr-only">Clientes cadastrados</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Nome</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Documento</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Telefone</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Cidade</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-border/50">
                    {clients.map((client) => (
                      <tr key={client.id} className="hover:bg-surface-muted transition-colors duration-200">
                        <td className="px-6 py-4 font-semibold text-text">{client.name}</td>
                        <td className="px-6 py-4 text-sm text-text-muted">{client.document}</td>
                        <td className="px-6 py-4 text-sm text-text-muted">{client.phones.find(Boolean) ?? "—"}</td>
                        <td className="px-6 py-4 text-sm text-text-muted">{client.address.city}/{client.address.state}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/veiculos/novo?cliente=${client.id}`}
                              aria-label={`Cadastrar veículo para ${client.name}`}
                              className="flex items-center gap-2 rounded-lg border border-border-input bg-surface px-3 py-2 text-xs font-medium text-accent hover:bg-surface-muted hover:text-accent-hover transition-colors duration-200"
                            >
                              Novo veículo
                            </Link>
                            <Link
                              href={`/clientes/novo?cliente=${client.id}`}
                              aria-label={`Editar ${client.name}`}
                              className="flex items-center gap-2 rounded-lg border border-border-input bg-surface px-3 py-2 text-xs font-medium text-accent hover:bg-surface-muted hover:text-accent-hover transition-colors duration-200"
                            >
                              Editar
                            </Link>
                          </div>
                        </td>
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