"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";
import { CheckboxField, InputField, SelectField, TextareaField } from "@/components/ui/field";
import { Combobox } from "@/components/ui/combobox";
import type { OrderFormValues } from "@/lib/order-form";
import type { Client, Member, SettingOption, Vehicle } from "@/lib/types";

interface Props {
  form: UseFormReturn<OrderFormValues>;
  clients: Client[];
  vehicles: Vehicle[];
  team: Member[];
  situations: SettingOption[];
  locations: SettingOption[];
  canCreateClient?: boolean;
  onCreateClient?: () => void;
}

/** Campos compartilhados entre abertura e edição de ordem de serviço. */
export function OrderFormFields({ form, clients, vehicles, team, situations, locations, canCreateClient = false, onCreateClient }: Props) {
  const { formState, setValue, watch } = form;
  const { errors } = formState;
  const clientId = watch("clientId");
  const vehicleId = watch("vehicleId");
  const vehiclesForClient = vehicles.filter((vehicle) => vehicle.clientId === clientId);
  const chosenVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId);
  const chosenClient = clients.find((client) => client.id === clientId);

  const clientOptions = clients.map((client) => ({
    value: client.id,
    label: client.name,
  }));

  const vehicleOptions = vehiclesForClient.map((vehicle) => ({
    value: vehicle.id,
    label: `${vehicle.plate} · ${vehicle.brand} ${vehicle.model}`,
  }));

  const handleClientChange = (value: string) => {
    setValue("clientId", value, { shouldValidate: true });
    if (value) {
      const firstVehicle = vehicles.find((v) => v.clientId === value);
      if (firstVehicle) setValue("vehicleId", firstVehicle.id, { shouldValidate: true });
    } else {
      setValue("vehicleId", "", { shouldValidate: true });
    }
  };

  return (
    <>
      <section className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card sm:grid-cols-2">
        <Combobox
          label="Cliente"
          error={errors.clientId?.message}
          options={clientOptions}
          value={clientId}
          onChange={handleClientChange}
          onBlur={() => form.trigger("clientId")}
          placeholder="Busque ou selecione o cliente"
          required
          leadingAction={canCreateClient && onCreateClient ? { label: "Cadastro de cliente", onSelect: onCreateClient } : undefined}
          searchMode
          minSearchChars={2}
          maxResults={6}
        />

        <Combobox
          label="Veículo"
          disabled={!clientId}
          hint={!clientId ? "Escolha um cliente para ver os veículos." : undefined}
          error={errors.vehicleId?.message}
          options={vehicleOptions}
          value={vehicleId}
          onChange={(value) => setValue("vehicleId", value, { shouldValidate: true })}
          onBlur={() => form.trigger("vehicleId")}
          placeholder="Busque ou selecione o veículo"
          required={!!clientId}
        />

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
    </>
  );
}
