"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { BudgetForm } from "@/components/budget-form";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Skeleton, SectionGroup } from "@/components/ui/layout";
import type { Budget, BudgetInput, Client, Vehicle } from "@/lib/types";

export default function EditarOrcamentoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { store, revision, refresh } = useData();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    Promise.all([store.getBudget(id), store.listClients(), store.listVehicles()]).then(([found, c, v]) => {
      if (!active) return;
      setBudget(found);
      setClients(c);
      setVehicles(v);
      setLoading(false);
    });
    return () => { active = false; };
  }, [id, store, revision]);

  async function onSubmit(input: BudgetInput) {
    setError("");
    try {
      await store.updateBudget(id, input);
      refresh();
      router.push(`/orcamentos/${id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível atualizar o orçamento.");
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4" aria-busy="true">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!budget) {
    return (
      <Card className="max-w-md p-6 text-center">
        <h2 className="text-sm font-semibold text-text">Orçamento não encontrado</h2>
        <Button variant="outline" onClick={() => router.push("/orcamentos")}>
          Voltar para Orçamentos
        </Button>
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Orçamentos"
        title={`Editar ${budget.number}`}
        description="Altere os dados e finalize no botão no fim do formulário."
        actions={
          <Link
            href={`/orcamentos/${id}`}
            className="inline-flex h-input-sm items-center rounded-sm border border-border-input px-4 text-xs font-semibold text-text hover:bg-surface-muted"
          >
            Voltar
          </Link>
        }
      />

      {error ? (
        <p role="alert" className="mb-4 rounded-md border border-danger bg-danger-surface px-3 py-2 text-sm text-danger">
          {error}
        </p>
      ) : null}

      <SectionGroup title="Dados do orçamento" description="Cliente, veículo, validade e valor da proposta.">
        <div className="p-4">
          <BudgetForm
            clients={clients}
            vehicles={vehicles}
            defaultValues={{
              clientId: budget.clientId,
              vehicleId: budget.vehicleId,
              description: budget.description,
              validUntil: budget.validUntil.slice(0, 10),
              total: (budget.totalCents / 100).toFixed(2).replace(".", ","),
            }}
            submitLabel="Salvar alterações"
            onCancel={() => router.push(`/orcamentos/${id}`)}
            onSubmit={onSubmit}
          />
        </div>
      </SectionGroup>
    </>
  );
}
