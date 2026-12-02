"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { InputField, TextareaField } from "@/components/ui/field";
import { Combobox } from "@/components/ui/combobox";
import { parseCurrencyToCents } from "@/lib/format";
import type { BudgetInput, Client, Vehicle } from "@/lib/types";

export const budgetFormSchema = z.object({
  clientId: z.string().min(1, "Selecione o cliente."),
  vehicleId: z.string().min(1, "Selecione o veículo."),
  description: z.string().min(2, "Descreva o orçamento."),
  validUntil: z.string().min(1, "Informe a validade."),
  total: z.string().min(1, "Informe o valor total."),
});

export type BudgetFormValues = z.infer<typeof budgetFormSchema>;

export function toBudgetInput(values: BudgetFormValues): BudgetInput {
  const { total, ...rest } = values;
  return { ...rest, totalCents: parseCurrencyToCents(total) };
}

interface BudgetFormProps {
  clients: Client[];
  vehicles: Vehicle[];
  defaultValues?: Partial<BudgetFormValues>;
  submitLabel: string;
  onSubmit: (input: BudgetInput) => Promise<void> | void;
  onCancel?: () => void;
}

export function BudgetForm({ clients, vehicles, defaultValues, submitLabel, onSubmit, onCancel }: BudgetFormProps) {
  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      clientId: "",
      vehicleId: "",
      description: "",
      validUntil: "",
      total: "0,00",
      ...defaultValues,
    },
    mode: "onSubmit",
  });
  const { control, formState } = form;
  const { isSubmitting } = formState;

  // Lê errors de forma segura — o proxy do react-hook-form pode lançar no primeiro render
  let safeErrors: Record<string, { message?: string }> = {};
  try {
    const rawErrors = form.formState.errors;
    if (rawErrors && typeof rawErrors === "object") {
      safeErrors = rawErrors as Record<string, { message?: string }>;
    }
  } catch {
    safeErrors = {};
  }

  // Garante que os arrays existam e não contenham elementos undefined/null
  const safeClients: Client[] = Array.isArray(clients) ? clients.filter(Boolean) : [];
  const safeVehicles: Vehicle[] = Array.isArray(vehicles) ? vehicles.filter(Boolean) : [];

  const clientOptions = safeClients
    .map((client) => ({
      value: client?.id ?? "",
      label: client?.name ?? "",
    }))
    .filter((opt) => opt.value);

  const handleClientChange = (value: string) => {
    form.setValue("clientId", value, { shouldValidate: true });
    form.setValue("vehicleId", "", { shouldValidate: true });
  };

  const handleVehicleChange = (value: string) => {
    form.setValue("vehicleId", value, { shouldValidate: true });
  };

  return (
    <form onSubmit={form.handleSubmit((values) => onSubmit(toBudgetInput(values)))} noValidate className="grid gap-4 sm:grid-cols-2">
      <Controller
        control={control}
        name="clientId"
        render={({ field }) => (
          <Combobox
            label="Cliente"
            error={safeErrors.clientId?.message}
            options={clientOptions}
            value={field.value}
            onChange={handleClientChange}
            onBlur={() => form.trigger("clientId")}
            placeholder="Busque ou selecione o cliente"
            required
            className="sm:col-span-2"
          />
        )}
      />

      <Controller
        control={control}
        name="vehicleId"
        key={`vehicle-${form.getValues("clientId") ?? ""}`}
        render={({ field }) => {
          const clientId = form.getValues("clientId") ?? "";
          const vehicleOptions = safeVehicles
            .filter((vehicle) => vehicle?.clientId === clientId)
            .map((vehicle) => ({
              value: vehicle?.id ?? "",
              label: `${vehicle?.plate ?? ""} - ${vehicle?.brand ?? ""} ${vehicle?.model ?? ""}`.replace(/\s*-\s*-\s*/g, " - ").replace(/-\s*$/, "").trim(),
            }))
            .filter((opt) => opt.value);

          return (
            <Combobox
              label="Veículo"
              error={safeErrors.vehicleId?.message}
              options={vehicleOptions}
              value={field.value}
              onChange={handleVehicleChange}
              onBlur={() => form.trigger("vehicleId")}
              placeholder={!clientId ? "Escolha um cliente primeiro" : "Busque ou selecione o veículo"}
              disabled={!clientId}
              required={!!clientId}
              allowFreeText
              className="sm:col-span-2"
            />
          );
        }}
      />

      <TextareaField
        label="Descrição do Orçamento"
        error={safeErrors.description?.message}
        {...form.register("description")}
        className="sm:col-span-2"
      />

      <InputField
        label="Validade"
        type="date"
        error={safeErrors.validUntil?.message}
        {...form.register("validUntil")}
      />

      <InputField
        label="Valor total (R$)"
        inputMode="decimal"
        placeholder="0,00"
        hint="Ex.: 350,00"
        error={safeErrors.total?.message}
        {...form.register("total")}
      />

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
