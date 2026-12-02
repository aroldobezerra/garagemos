"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BudgetForm } from "@/components/budget-form";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Skeleton, SectionGroup } from "@/components/ui/layout";
import { formatCents, formatDate } from "@/lib/format";
import { Pencil, Plus } from "lucide-react";
import type { BudgetInput, Client, Vehicle } from "@/lib/types";

export default function OrcamentosPage() {
  const router = useRouter();
  const { store, revision } = useData();
  const [budgets, setBudgets] = useState<{ id: string; number: string; client: string; vehicle: string; total: number; validUntil: string; status: string }[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [showNewBudgetForm, setShowNewBudgetForm] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listClients(), store.listVehicles(), store.listBudgets()]).then(([c, v, b]) => {
      if (!active) return;
      setClients(c);
      setVehicles(v);
      setBudgets(b.map((b) => ({
        id: b.id,
        number: b.number,
        client: c.find((cl) => cl.id === b.clientId)?.name ?? "Cliente",
        vehicle: v.find((veh) => veh.id === b.vehicleId)?.plate ?? "—",
        total: b.totalCents,
        validUntil: b.validUntil,
        status: b.status,
      })));
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  async function addBudget(input: BudgetInput) {
    setMessage("");
    try {
      const created = await store.createBudget(input);
      const b = await store.listBudgets();
      setBudgets(b.map((budget) => ({
        id: budget.id,
        number: budget.number,
        client: clients.find((cl) => cl.id === budget.clientId)?.name ?? "Cliente",
        vehicle: vehicles.find((veh) => veh.id === budget.vehicleId)?.plate ?? "—",
        total: budget.totalCents,
        validUntil: budget.validUntil,
        status: budget.status,
      })));
      setMessage("Orçamento criado com sucesso!");
      router.push(`/orcamentos/${created.id}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar o orçamento.");
    }
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  return (
    <>
      <PageHeader
        eyebrow="Orçamentos"
        title="Orçamentos"
        description="Crie orçamentos com cliente, veículo, validade e valor, e acompanhe a aprovação."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="primary" onClick={() => setShowNewBudgetForm(true)}>
              <Plus className="w-4 h-4 mr-1" /> Novo Orçamento
            </Button>
          </div>
        }
      />

      {message && (
        <p role="status" className="mb-4 rounded-md border border-success bg-success-surface px-3 py-2 text-sm text-success">
          {message}
        </p>
      )}

      {showNewBudgetForm && (
        <SectionGroup title="Novo Orçamento" description="Preencha os dados e finalize no botão no fim do formulário.">
          <div className="p-4">
            <BudgetForm
              clients={clients}
              vehicles={vehicles}
              submitLabel="Criar Orçamento"
              onCancel={() => setShowNewBudgetForm(false)}
              onSubmit={addBudget}
            />
          </div>
        </SectionGroup>
      )}

      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-card-border bg-card shadow-card">
        {budgets.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <EmptyState title="Nenhum orçamento cadastrado" description="Crie o primeiro orçamento para enviar ao cliente." />
          </div>
        ) : (
          <>
            <div className="grid gap-3 p-3 md:hidden">
              {budgets.map((b) => (
                <article key={b.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Orçamento</p>
                      <p className="font-semibold text-text">{b.number}</p>
                      <p className="truncate text-xs text-text-muted">{b.client} · {b.vehicle}</p>
                    </div>
                    <span className={`shrink-0 text-xs font-semibold rounded-full px-2 py-0.5 ${b.status === "approved" ? "bg-success-surface text-success" : b.status === "expired" ? "bg-danger-surface text-danger" : "bg-warning-surface text-warning"}`}>
                      {b.status === "approved" ? "Aprovado" : b.status === "expired" ? "Expirado" : "Aberto"}
                    </span>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Valor</dt><dd className="font-semibold text-text">{formatCents(b.total)}</dd></div>
                    <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Validade</dt><dd className="text-text-muted">{formatDate(b.validUntil)}</dd></div>
                  </dl>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/orcamentos/${b.id}`} className="inline-flex h-input-sm flex-1 items-center justify-center rounded-sm border border-border-input px-3 text-xs font-semibold text-text hover:bg-surface-muted">Ver</Link>
                    <Link href={`/orcamentos/${b.id}/editar`} className="inline-flex h-input-sm flex-1 items-center justify-center gap-1 rounded-sm border border-border-input px-3 text-xs font-semibold text-text hover:bg-surface-muted"><Pencil aria-hidden="true" className="h-3 w-3" /> Editar</Link>
                  </div>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <caption className="sr-only">Orçamentos cadastrados</caption>
                <thead>
                  <tr>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Orçamento</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Cliente</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Veículo</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Valor</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0">Validade</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Status</th>
                    <th scope="col" className="px-6 py-4 text-[10px] font-bold uppercase tracking-wider text-text-subtle border-b border-border border-t-0 border-l-0 border-r-0 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-border/50">
                  {budgets.map((b) => (
                    <tr key={b.id} className="hover:bg-surface-muted transition-colors duration-200">
                      <td className="px-6 py-4 font-semibold text-text">{b.number}</td>
                      <td className="px-6 py-4 text-sm text-text">{b.client}</td>
                      <td className="px-6 py-4 text-sm text-text">{b.vehicle}</td>
                      <td className="px-6 py-4 text-right font-semibold text-text">{formatCents(b.total)}</td>
                      <td className="px-6 py-4 text-sm text-text-muted">{formatDate(b.validUntil)}</td>
                      <td className="px-6 py-4 text-right">
                        <span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${b.status === "approved" ? "bg-success-surface text-success" : b.status === "expired" ? "bg-danger-surface text-danger" : "bg-warning-surface text-warning"}`}>
                          {b.status === "approved" ? "Aprovado" : b.status === "expired" ? "Expirado" : "Aberto"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/orcamentos/${b.id}`} className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-3 text-xs font-semibold text-text hover:bg-surface-muted">Ver</Link>
                          <Link href={`/orcamentos/${b.id}/editar`} className="inline-flex h-input-sm items-center gap-1 rounded-sm border border-border-input px-3 text-xs font-semibold text-text hover:bg-surface-muted"><Pencil aria-hidden="true" className="h-3 w-3" /> Editar</Link>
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
    </>
  );
}
