"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/layout";
import { formatCents, formatDate } from "@/lib/format";
import { Pencil, Printer } from "lucide-react";
import type { Budget, Client, Vehicle } from "@/lib/types";

interface BudgetPageClientProps {
  id: string;
  budget: Budget | null;
  clients: Client[];
  vehicles: Vehicle[];
}

export function BudgetPageClient({ id, budget, clients, vehicles }: BudgetPageClientProps) {
  const [budgetData, setBudgetData] = useState<Budget | null>(budget);
  const [clientsData, setClientsData] = useState<Client[]>(clients);
  const [vehiclesData, setVehiclesData] = useState<Vehicle[]>(vehicles);

  useEffect(() => {
    setBudgetData(budget);
    setClientsData(clients);
    setVehiclesData(vehicles);
  }, [budget, clients, vehicles]);

  if (!budgetData) {
    return (
      <Card className="max-w-md p-6 text-center">
        <h2 className="text-sm font-semibold text-text">Orçamento não encontrado</h2>
        <Button variant="outline" onClick={() => { window.location.assign("/orcamentos"); }}>
          Voltar para Orçamentos
        </Button>
      </Card>
    );
  }

  const client = clientsData.find((c) => c.id === budgetData.clientId);
  const vehicle = vehiclesData.find((v) => v.id === budgetData.vehicleId);

  return (
    <>
      <PageHeader
        eyebrow="Orçamentos"
        title={`Orçamento ${budgetData.number}`}
        description="Visualize, edite e imprima o orçamento para o cliente."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => { window.location.assign("/orcamentos"); }}>
              Voltar
            </Button>
            <Link
              href={`/orcamentos/${id}/editar`}
              className="inline-flex h-input-sm items-center gap-1 rounded-sm border border-border-input px-4 text-xs font-semibold text-text hover:bg-surface-muted"
            >
              <Pencil aria-hidden="true" className="h-4 w-4" /> Editar
            </Link>
            <Link
              href={`/orcamentos/${id}/impressao`}
              className="inline-flex h-input-sm items-center gap-1 rounded-sm bg-accent px-4 text-xs font-semibold text-on-accent"
            >
              <Printer aria-hidden="true" className="h-4 w-4" /> Imprimir
            </Link>
          </div>
        }
      />

      <div className="max-w-2xl mx-auto p-6">
        <Card className="mb-6">
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-xs font-semibold text-text-subtle uppercase">Orçamento</p>
              <p className="text-xl font-bold text-text">{budgetData.number}</p>
              <p className="text-sm text-text-muted">Status: {budgetData.status === "approved" ? "Aprovado" : budgetData.status === "expired" ? "Expirado" : "Aberto"}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-text-subtle uppercase">Validade</p>
              <p className="text-xl font-bold text-text">{formatDate(budgetData.validUntil)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-xs font-semibold text-text-subtle uppercase">Cliente</p>
              <p className="text-lg font-bold text-text">{client?.name ?? "—"}</p>
              <p className="text-sm text-text-muted">{client?.document ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-text-subtle uppercase">Veículo</p>
              <p className="text-lg font-bold text-text">{vehicle?.plate ?? "—"}</p>
              <p className="text-sm text-text-muted">{vehicle?.brand ?? ""} {vehicle?.model ?? ""}</p>
            </div>
          </div>
          <div className="border-t border-border pt-6">
            <p className="text-xs font-semibold text-text-subtle uppercase">Descrição</p>
            <p className="text-lg font-bold text-text">{budgetData.description}</p>
            <p className="text-xl font-bold text-accent mt-2">Total: {formatCents(budgetData.totalCents)}</p>
          </div>
        </Card>

      </div>
    </>
  );
}
