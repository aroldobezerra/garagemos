"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { CheckboxField, InputField, SelectField, TextareaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/layout";
import { toDateTimeLocal } from "@/lib/format";
import type { Client, Member, SettingOption, Vehicle } from "@/lib/types";

const FORM_ID = "ordem-form";

const schema = z.object({
  clientId: z.string().min(1, "Escolha o cliente."),
  vehicleId: z.string().min(1, "Escolha o veículo."),
  responsibleId: z.string().min(1, "Escolha o responsável."),
  situation: z.string().min(1, "Escolha a situação."),
  location: z.string().min(1, "Escolha a localização."),
  km: z.string(),
  entryAt: z.string().min(1, "Informe a entrada."),
  forecastAt: z.string().min(1, "Informe a previsão de entrega."),
  tow: z.boolean(),
  reservice: z.boolean(),
  internalNotes: z.string(),
  customerDescription: z.string(),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  clientId: "",
  vehicleId: "",
  responsibleId: "",
  situation: "",
  location: "",
  km: "",
  entryAt: "",
  forecastAt: "",
  tow: false,
  reservice: false,
  internalNotes: "",
  customerDescription: "",
};

export default function NovaOrdemPage() {
  const router = useRouter();
  const { store, refresh } = useData();
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [team, setTeam] = useState<Member[]>([]);
  const [situations, setSituations] = useState<SettingOption[]>([]);
  const [locations, setLocations] = useState<SettingOption[]>([]);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;
  const { setValue } = form;
  const clientId = useWatch({ control: form.control, name: "clientId" });
  const vehicleId = useWatch({ control: form.control, name: "vehicleId" });

  const vehiclesForClient = vehicles.filter((vehicle) => vehicle.clientId === clientId);
  const chosenVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId);
  const chosenClient = clients.find((client) => client.id === clientId);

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

  async function onSubmit(values: Values) {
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
        <section className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card sm:grid-cols-2">
          <SelectField
            label="Cliente"
            error={errors.clientId?.message}
            {...form.register("clientId")}
          >
            <option value="">Selecione o cliente</option>
            {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
          </SelectField>

          <SelectField
            label="Veículo"
            disabled={!clientId}
            hint={!clientId ? "Escolha um cliente para ver os veículos." : undefined}
            error={errors.vehicleId?.message}
            {...form.register("vehicleId")}
          >
            <option value="">Selecione o veículo</option>
            {vehiclesForClient.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>{vehicle.plate} · {vehicle.brand} {vehicle.model}</option>
            ))}
          </SelectField>

          <p className="text-sm text-muted sm:col-span-2" aria-live="polite">
            {chosenClient ? `${chosenClient.name} · ${chosenClient.document}` : "Nenhum cliente escolhido."}
            {chosenVehicle ? ` · ${chosenVehicle.plate}` : ""}
          </p>

          <SelectField label="Responsável" error={errors.responsibleId?.message} {...form.register("responsibleId")}>
            <option value="">Selecione</option>
            {team.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
          </SelectField>
          <SelectField label="Situação" error={errors.situation?.message} {...form.register("situation")}>
            <option value="">Selecione</option>
            {situations.map((option) => <option key={option.id} value={option.name}>{option.name}</option>)}
          </SelectField>
          <SelectField label="Localização" error={errors.location?.message} {...form.register("location")}>
            <option value="">Selecione</option>
            {locations.map((option) => <option key={option.id} value={option.name}>{option.name}</option>)}
          </SelectField>
          <InputField label="Quilometragem" inputMode="numeric" error={errors.km?.message} {...form.register("km")} />
          <InputField label="Entrada" type="datetime-local" error={errors.entryAt?.message} {...form.register("entryAt")} />
          <InputField label="Previsão de entrega" type="datetime-local" error={errors.forecastAt?.message} {...form.register("forecastAt")} />
        </section>

        <section className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card">
          <div className="flex flex-wrap gap-4">
            <CheckboxField label="Reboque" {...form.register("tow")} />
            <CheckboxField label="Reserviço" {...form.register("reservice")} />
          </div>
          <TextareaField
            label="Observação interna"
            hint="Visível apenas para a equipe."
            error={errors.internalNotes?.message}
            {...form.register("internalNotes")}
          />
          <TextareaField
            label="Descrição para o cliente"
            hint="Usada no envio e na impressão."
            error={errors.customerDescription?.message}
            {...form.register("customerDescription")}
          />
        </section>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Voltar</Button>
          <Button type="submit" loading={isSubmitting}>Abrir ordem</Button>
        </div>
      </form>
    </>
  );
}
