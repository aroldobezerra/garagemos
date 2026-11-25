"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { OrderFormFields } from "@/components/order-form-fields";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/layout";
import { emptyOrderForm, orderFormSchema, orderFormValues, type OrderFormValues } from "@/lib/order-form";
import type { Client, Member, SettingOption, Vehicle } from "@/lib/types";

const FORM_ID = "ordem-editar-form";

export default function EditarOrdemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { store, revision, refresh } = useData();
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [situations, setSituations] = useState<SettingOption[]>([]);
  const [locations, setLocations] = useState<SettingOption[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [saveError, setSaveError] = useState("");

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: emptyOrderForm,
    mode: "onSubmit",
  });
  const { reset } = form;

  useEffect(() => {
    let active = true;
    Promise.all([
      store.getServiceOrder(id),
      store.listClients(),
      store.listVehicles(),
      store.listTeam(),
      store.listOptions("situation"),
      store.listOptions("location"),
    ]).then(([order, c, v, t, s, l]) => {
      if (!active) return;
      setClients(c);
      setVehicles(v);
      setTeam(t);
      setSituations(s);
      setLocations(l);
      if (!order) {
        setNotFound(true);
        return;
      }
      reset(orderFormValues(order));
    });
    return () => { active = false; };
  }, [id, reset, revision, store]);

  async function onSubmit(values: OrderFormValues) {
    setSaveError("");
    try {
      await store.updateServiceOrder(id, values);
      refresh();
      router.push(`/ordens-de-servico/${id}`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Não foi possível salvar a ordem.");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Atendimento"
        title="Editar ordem de serviço"
        description="Altere os dados básicos da ordem. Itens e pagamento continuam editáveis em suas telas."
      />

      {notFound ? (
        <p role="alert" className="rounded-sm border border-danger bg-danger-surface px-4 py-3 text-sm text-danger">
          Ordem não encontrada. Volte à lista e escolha outra ordem.
        </p>
      ) : null}

      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4">
        {saveError ? (
          <p role="alert" className="rounded-sm border border-danger bg-danger-surface px-4 py-3 text-sm text-danger">
            {saveError}
          </p>
        ) : null}
        <OrderFormFields
          form={form}
          clients={clients}
          vehicles={vehicles}
          team={team}
          situations={situations}
          locations={locations}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Voltar</Button>
          <Button type="submit" loading={form.formState.isSubmitting}>Salvar alterações</Button>
        </div>
      </form>
    </>
  );
}
