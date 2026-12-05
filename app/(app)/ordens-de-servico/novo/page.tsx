"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/layout";
import { OrderFormFields } from "@/components/order-form-fields";
import { ClientQuickCreate } from "@/components/client-quick-create";
import { toDateTimeLocal } from "@/lib/format";
import { roleAllowsModule } from "@/lib/modules";
import { emptyOrderForm, orderFormSchema, type OrderFormValues } from "@/lib/order-form";
import type { Client, Member, SettingOption, Vehicle } from "@/lib/types";

const FORM_ID = "ordem-form";

export default function NovaOrdemPage() {
  const router = useRouter();
  const { store, refresh, session } = useData();
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [situations, setSituations] = useState<SettingOption[]>([]);
  const [locations, setLocations] = useState<SettingOption[]>([]);
  const [clientModalOpen, setClientModalOpen] = useState(false);

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: emptyOrderForm,
    mode: "onSubmit",
  });
  const { setValue } = form;

  useEffect(() => {
    let active = true;
    Promise.all([
      store.listClients(),
      store.listVehicles(),
      store.listTeam(),
      store.listOptions("situation"),
      store.listOptions("location"),
    ]).then(([c, v, t, s, l]) => {
      if (!active) return;
      setClients(c);
      setVehicles(v);
      setTeam(t);
      setSituations(s);
      setLocations(l);

      const params = new URLSearchParams(window.location.search);
      const wantedClient = params.get("cliente");
      const wantedVehicle = params.get("veiculo");
      setValue("entryAt", toDateTimeLocal(new Date().toISOString()), { shouldDirty: true });
      if (wantedClient && c.some((item) => item.id === wantedClient)) {
        setValue("clientId", wantedClient, { shouldDirty: true });
      }
      if (wantedVehicle && v.some((item) => item.id === wantedVehicle)) {
        setValue("vehicleId", wantedVehicle, { shouldDirty: true });
      }
      if (s[0]) setValue("situation", s[0].name, { shouldDirty: true });
      if (l[0]) setValue("location", l[0].name, { shouldDirty: true });
    });
    return () => { active = false; };
  }, [store, setValue]);

  function handleClientCreated(client: Client) {
    setClients((previous) => [...previous, client]);
    setValue("clientId", client.id, { shouldValidate: true, shouldDirty: true });
    setClientModalOpen(false);
    refresh();
  }

  async function onSubmit(values: OrderFormValues) {
    const order = await store.createServiceOrder(values);
    refresh();
    router.push(`/ordens-de-servico/${order.id}/itens`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Atendimento"
        title="Nova ordem de serviço"
        description="Comece pelo cliente e pelo veículo: os demais campos são liberados depois disso."
      />

      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4">
        <OrderFormFields
          form={form}
          clients={clients}
          vehicles={vehicles}
          team={team}
          situations={situations}
          locations={locations}
          canCreateClient={roleAllowsModule(session?.member.role ?? "owner", "cadastros")}
          onCreateClient={() => setClientModalOpen(true)}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Voltar</Button>
          <Button type="submit" loading={form.formState.isSubmitting}>Abrir ordem</Button>
        </div>
      </form>

      <ClientQuickCreate
        open={clientModalOpen}
        onClose={() => setClientModalOpen(false)}
        onCreated={handleClientCreated}
        createClient={(input) => store.createClient(input)}
      />
    </>
  );
}
