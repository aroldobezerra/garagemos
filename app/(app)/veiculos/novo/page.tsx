"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { usePlateLookup } from "@/components/use-plate-lookup";
import { Button } from "@/components/ui/button";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/layout";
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
  const [clientQuery, setClientQuery] = useState("");
  const [plateMessage, setPlateMessage] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;
  const { setValue, getValues } = form;
  const brand = useWatch({ control: form.control, name: "brand" });
  const models = modelsForBrand(brand);
  usePlateLookup({
    control: form.control,
    setValue,
    getValues,
    platePath: "plate",
    onFound: () => setPlateMessage("Dados locais de demonstração preenchidos. Confira antes de salvar."),
  });

  useEffect(() => {
    store.listClients().then((value) => {
      setClients(value);
      const wanted = new URLSearchParams(window.location.search).get("cliente");
      if (!wanted) return;
      const found = value.find((client) => client.id === wanted);
      if (!found) return;
      setValue("clientId", found.id, { shouldDirty: true });
      setClientQuery(found.name);
    });
  }, [store, setValue]);

  function chooseClient(name: string) {
    setClientQuery(name);
    const found = clients.find((client) => client.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"));
    setValue("clientId", found?.id ?? "", { shouldDirty: true, shouldValidate: true });
  }

  async function onSubmit(values: Values) {
    const vehicle = await store.createVehicle(values);
    refresh();
    router.push(`/ordens-de-servico/novo?cliente=${values.clientId}&veiculo=${vehicle.id}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Novo veículo"
        description="O veículo fica vinculado ao cliente escolhido e já pode entrar na ordem."
      />

      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4">
        <section className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card sm:grid-cols-2">
          <div className="grid gap-1 sm:col-span-2">
            <label htmlFor="cliente-veiculo" className="text-xs font-semibold text-text">Cliente</label>
            <input
              id="cliente-veiculo"
              list="clientes-disponiveis"
              value={clientQuery}
              onChange={(event) => chooseClient(event.target.value)}
              placeholder="Digite o nome do cliente"
              className="h-input-md w-full rounded-sm border border-border-input bg-surface px-3 text-sm"
              aria-invalid={errors.clientId ? true : undefined}
              aria-describedby={errors.clientId ? "cliente-veiculo-erro" : undefined}
            />
            <datalist id="clientes-disponiveis">
              {clients.map((client) => <option key={client.id} value={client.name} />)}
            </datalist>
            {errors.clientId && <span id="cliente-veiculo-erro" role="alert" className="text-xs text-danger">{errors.clientId.message}</span>}
            <input type="hidden" {...form.register("clientId")} />
          </div>

          <InputField
            label="Placa"
            placeholder="ABC1D23"
            hint={plateMessage || "Placas da base local preenchem marca, modelo e ano automaticamente."}
            error={errors.plate?.message}
            {...form.register("plate")}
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
        </section>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Voltar</Button>
          <Button type="submit" loading={isSubmitting}>Salvar veículo</Button>
        </div>
      </form>
    </>
  );
}
