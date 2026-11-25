"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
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
        actions={<Link href="/clientes/novo" className="inline-flex h-input-sm items-center rounded-sm bg-accent px-4 text-xs font-semibold text-on-accent">Novo cliente</Link>}
      />

      <form
        className="mb-4 flex flex-wrap gap-2"
        onSubmit={(event) => { event.preventDefault(); setSubmitted(query); }}
      >
        <label htmlFor="busca-clientes" className="sr-only">Buscar clientes</label>
        <input
          id="busca-clientes"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Nome, documento, cidade ou placa"
          className="h-input-md min-w-0 flex-1 rounded-sm border border-border-input bg-surface px-3 text-sm"
        />
        <Button type="submit" variant="secondary">Buscar</Button>
      </form>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Clientes cadastrados</caption>
          <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Nome</th>
              <th scope="col" className="px-4 py-3">Documento</th>
              <th scope="col" className="px-4 py-3">Telefone</th>
              <th scope="col" className="px-4 py-3">Cidade</th>
              <th scope="col" className="px-4 py-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-4"><Skeleton /><Skeleton className="mt-2" /></td></tr>
            ) : clients.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-4">
                <EmptyState title="Nenhum cliente encontrado" description="Tente outro termo ou cadastre um novo cliente." action={{ label: "Cadastrar cliente", href: "/clientes/novo" }} />
              </td></tr>
            ) : clients.map((client) => (
              <tr key={client.id} className="border-t border-border hover:bg-surface-muted">
                <td className="px-4 py-3 font-semibold text-text">{client.name}</td>
                <td className="px-4 py-3 text-muted">{client.document}</td>
                <td className="px-4 py-3 text-muted">{client.phones.find(Boolean) ?? "—"}</td>
                <td className="px-4 py-3 text-muted">{client.address.city}/{client.address.state}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/clientes/novo?cliente=${client.id}`}
                    aria-label={`Editar ${client.name}`}
                    className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-3 text-xs font-semibold text-accent hover:bg-surface-muted"
                  >
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
