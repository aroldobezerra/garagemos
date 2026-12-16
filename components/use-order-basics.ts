"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useData } from "./data-provider";
import type { Client, ServiceOrder, Vehicle } from "@/lib/types";

interface OrderBasics {
  id: string;
  order: ServiceOrder | null;
  client: Client | null;
  vehicle: Vehicle | null;
  loading: boolean;
}

/** Carrega o envelope comum das telas de uma ordem, sem repetir busca em cada uma. */
export function useOrderBasics(): OrderBasics {
  const { id } = useParams<{ id: string }>();
  const { store, revision } = useData();
  const [state, setState] = useState<Omit<OrderBasics, "id">>({
    order: null,
    client: null,
    vehicle: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true }));
    Promise.all([store.getServiceOrder(id), store.listClients(), store.listVehicles()]).then(
      ([order, clients, vehicles]) => {
        if (!active) return;
        setState({
          order,
          client: clients.find((client) => client.id === order?.clientId) ?? null,
          vehicle: vehicles.find((vehicle) => vehicle.id === order?.vehicleId) ?? null,
          loading: false,
        });
      },
    );
    return () => {
      active = false;
    };
  }, [store, revision, id]);

  return { id, ...state };
}
