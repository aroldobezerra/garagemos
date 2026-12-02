"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useData } from "@/components/data-provider";
import { Skeleton } from "@/components/ui/layout";
import type { Budget, Client, Vehicle } from "@/lib/types";
import { BudgetPageClient } from "./_client";

export default function BudgetPage() {
  const { id } = useParams<{ id: string }>();
  const { store, revision } = useData();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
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

  if (loading) {
    return (
      <div className="grid gap-4" aria-busy="true">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return <BudgetPageClient id={id} budget={budget} clients={clients} vehicles={vehicles} />;
}
