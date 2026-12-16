"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { usePlateLookup } from "@/components/use-plate-lookup";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { PageHeader, SectionGroup } from "@/components/ui/layout";
import { modelsForBrand, vehicleBrands } from "@/lib/vehicle-catalog";
import type { Client } from "@/lib/types";

const FORM_ID = "veiculo-form";

const schema = z.object({
  clientId: z.string().min(1, "Escolha um cliente antes de continuar."),
  plate: z.string().min(7, "Informe a placa no formato Mercosul ou antigo."),
  brand: z.string().min(2, "Informe a marca."),
  model: z.string().min(2, "Informe o modelo."),
  yearFactory: z.string().min(4, "Informe o ano de fabricação."),
  yearModel: z.string().min(4, "Informe o ano do modelo."),
  version: z.string(),
  fleet: z.string(),
  fuel: z.string(),
  color: z.string(),
  chassis: z.string(),
  notes: z.string(),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  clientId: "",
  plate: "",
  brand: "",
  model: "",
  yearFactory: "",
  yearModel: "",
  version: "",
  fleet: "",
  fuel: "",
  color: "",
  chassis: "",
  notes: "",
};

export default function NovoVeiculoPage() {
  const router = useRouter();
  const { store, refresh } = useData();
  const [clients, setClients] = useState<Client[]>([]);
  const [plateMessage, setPlateMessage] = useState("");
  const [plateError, setPlateError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { formState, setValue, watch, trigger } = form;
  const { errors, isSubmitting } = formState;
  const clientId = watch("clientId");
  const brand = watch("brand");
  const plate = watch("plate");
  const models = modelsForBrand(brand);

  // Validar placa duplicada quando o campo perde o foco
  useEffect(() => {
    if (!plate || plate.length < 7) return;
    let cancelled = false;
    store.listVehicles(plate).then((vehicles) => {
      if (cancelled) return;
      const duplicate = vehicles.find((v) => v.plate.toUpperCase() === plate.toUpperCase());
      if (duplicate) {
        form.setError("plate", { type: "manual", message: "Já existe um veículo cadastrado com esta placa." });
      }
    });
    return () => { cancelled = true; };
  }, [plate, store, form]);

  usePlateLookup({
    control: form.control,
    setValue,
    getValues: form.getValues,
    platePath: "plate",
    onFound: () => setPlateMessage("Dados preenchidos automaticamente pela consulta de placa. Confira antes de salvar."),
    onError: (message) => setPlateError(message),
  });

  const [clientsLoading, setClientsLoading] = useState(true);

  useEffect(() => {
    store.listClients().then((value) => {
      setClients(value);
      setClientsLoading(false);
      const wanted = new URLSearchParams(window.location.search).get("cliente");
      if (!wanted) return;
      const found = value.find((client) => client.id === wanted);
      if (!found) return;
      setValue("clientId", found.id, { shouldDirty: true });
    });
  }, [store, setValue]);

  const clientOptions = clients.map((client) => ({
    value: client.id,
    label: client.name,
  }));

  async function onSubmit(values: Values) {
    // Verificar placa duplicada antes de criar
    const existingVehicles = await store.listVehicles(values.plate);
    const duplicate = existingVehicles.find((v) => v.plate.toUpperCase() === values.plate.toUpperCase());
    if (duplicate) {
      form.setError("plate", { type: "manual", message: "Já existe um veículo cadastrado com esta placa." });
      return;
    }
    const vehicle = await store.createVehicle(values);
    refresh();
    router.push(`/ordens-de-servico/novo?cliente=${values.clientId}&veiculo=${vehicle.id}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Novo veículo"
        description="Comece pelos dados do veículo e, no final, vincule o cliente proprietário já cadastrado."
        actions={
          <Button variant="secondary" onClick={() => router.back()}>
            Voltar
          </Button>
        }
      />

      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <SectionGroup
          title="Identificação do veículo"
          description="Dados principais para identificar o veículo na oficina."
        >
          <InputField
            label="Placa"
            placeholder="ABC1D23"
            hint={plateError || plateMessage || "Informe a placa para preenchimento automático de marca, modelo e ano."}
            error={errors.plate?.message || plateError}
            {...form.register("plate")}
            className="sm:col-span-2"
          />
          <InputField
            label="Marca"
            list="montadoras"
            placeholder="Comece a digitar ou informe outra marca"
            error={errors.brand?.message}
            {...form.register("brand")}
          />
          <datalist id="montadoras">
            {vehicleBrands.map((item) => <option key={item.name} value={item.name} />)}
          </datalist>
          <InputField
            label="Modelo"
            list="modelos-marca"
            placeholder={models.length ? "Escolha ou digite o modelo" : "Informe o modelo"}
            hint={models.length ? "Sugestões para a marca escolhida." : "Digite a marca para ver sugestões."}
            error={errors.model?.message}
            {...form.register("model")}
          />
          <datalist id="modelos-marca">
            {models.map((model) => <option key={model} value={model} />)}
          </datalist>
        </SectionGroup>

        <SectionGroup
          title="Especificações técnicas"
          description="Detalhes do veículo para registros de oficina."
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <InputField label="Ano de fabricação" inputMode="numeric" error={errors.yearFactory?.message} {...form.register("yearFactory")} />
            <InputField label="Ano do modelo" inputMode="numeric" error={errors.yearModel?.message} {...form.register("yearModel")} />
            <InputField label="Versão" error={errors.version?.message} {...form.register("version")} />
            <InputField label="Frota" hint="Opcional para clientes com vários veículos." error={errors.fleet?.message} {...form.register("fleet")} />
            <SelectField label="Combustível" error={errors.fuel?.message} {...form.register("fuel")}>
              <option value="">Selecione</option>
              <option value="Flex">Flex</option>
              <option value="Gasolina">Gasolina</option>
              <option value="Diesel">Diesel</option>
              <option value="Elétrico">Elétrico</option>
              <option value="Híbrido">Híbrido</option>
            </SelectField>
            <InputField label="Cor" error={errors.color?.message} {...form.register("color")} />
            <InputField label="Chassi" fieldClassName="sm:col-span-2" error={errors.chassis?.message} {...form.register("chassis")} />
            <TextareaField label="Observações" fieldClassName="sm:col-span-2" error={errors.notes?.message} {...form.register("notes")} />
          </div>
        </SectionGroup>

        <SectionGroup
          title="Proprietário do veículo"
          description="Escolha o cliente já cadastrado que será o dono deste veículo."
        >
          <Combobox
            label="Cliente (proprietário)"
            error={errors.clientId?.message}
            options={clientOptions}
            value={clientId}
            onChange={(value) => setValue("clientId", value, { shouldValidate: true })}
            onBlur={() => form.trigger("clientId")}
            placeholder="Busque ou selecione o cliente"
            required
            loading={clientsLoading}
            className="sm:col-span-2"
          />
        </SectionGroup>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-6">
          <Button type="button" variant="secondary" onClick={() => router.back()}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Salvar veículo
          </Button>
        </div>
      </form>
    </>
  );
}