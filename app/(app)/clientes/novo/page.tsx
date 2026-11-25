"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { useCepLookup } from "@/components/use-cep-lookup";
import { Button } from "@/components/ui/button";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/layout";
import { cn, onlyDigits } from "@/lib/format";

const FORM_ID = "cliente-form";

const schema = z.object({
  personType: z.enum(["pf", "pj"]),
  name: z.string().min(2, "Informe o nome ou a razão social."),
  tradeName: z.string(),
  document: z.string().refine((value) => [11, 14].includes(onlyDigits(value).length), "Informe um CPF ou CNPJ."),
  rg: z.string(),
  stateRegistration: z.string(),
  municipalRegistration: z.string(),
  status: z.enum(["active", "inactive"]),
  icms: z.string(),
  phones: z.array(z.string()).length(6),
  email: z.union([z.literal(""), z.string().email("Informe um e-mail válido.")]),
  website: z.string(),
  social: z.string(),
  address: z.object({
    cep: z.string(),
    street: z.string(),
    number: z.string(),
    complement: z.string(),
    district: z.string(),
    city: z.string(),
    state: z.string(),
    ibge: z.string(),
  }),
  notes: z.string(),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  personType: "pf",
  name: "",
  tradeName: "",
  document: "",
  rg: "",
  stateRegistration: "",
  municipalRegistration: "",
  status: "active",
  icms: "",
  phones: ["", "", "", "", "", ""],
  email: "",
  website: "",
  social: "",
  address: { cep: "", street: "", number: "", complement: "", district: "", city: "", state: "", ibge: "" },
  notes: "",
};

const tabs = ["Dados básicos", "Contatos", "Endereço"] as const;
type Tab = (typeof tabs)[number];

const tabIds: Record<Tab, string> = {
  "Dados básicos": "dados-basicos",
  Contatos: "contatos",
  "Endereço": "endereco",
};

export default function NovoClientePage() {
  const router = useRouter();
  const { store, refresh } = useData();
  const [tab, setTab] = useState<Tab>("Dados básicos");
  const [cepMessage, setCepMessage] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;
  const { reset } = form;
  const personType = useWatch({ control: form.control, name: "personType" });
  useCepLookup({
    control: form.control,
    setValue: form.setValue,
    cepPath: "address.cep",
    addressPrefix: "address",
    onFound: () => setCepMessage("Endereço preenchido pelo CEP."),
  });

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("cliente");
    if (!fromUrl) return;
    store.listClients().then((clients) => {
      const found = clients.find((client) => client.id === fromUrl);
      if (!found) return;
      reset({
        personType: found.personType,
        name: found.name,
        tradeName: found.tradeName,
        document: found.document,
        rg: found.rg,
        stateRegistration: found.stateRegistration,
        municipalRegistration: found.municipalRegistration,
        status: found.status,
        icms: found.icms,
        phones: found.phones,
        email: found.email,
        website: found.website,
        social: found.social,
        address: found.address,
        notes: found.notes,
      });
    });
  }, [store, reset]);

  async function onSubmit(values: Values) {
    const client = await store.createClient(values);
    refresh();
    router.push(`/veiculos/novo?cliente=${client.id}`);
  }

  const errorCount = Object.keys(errors).length;

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Novo cliente"
        description="Depois de salvar, você já pode vincular o veículo deste atendimento."
      />

      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4">
        {errorCount > 0 && (
          <p role="alert" className="rounded-sm border border-danger bg-danger-surface px-4 py-3 text-sm text-danger">
            Revise {errorCount} {errorCount === 1 ? "campo" : "campos"} destacado{errorCount === 1 ? "" : "s"} antes de salvar.
          </p>
        )}

        <div className="rounded-lg border border-border bg-surface shadow-card">
          <div role="tablist" aria-label="Seções do cadastro" className="flex flex-wrap gap-2 border-b border-border p-4">
            {tabs.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                id={`tab-${tabIds[item]}`}
                aria-selected={tab === item}
                aria-controls={`panel-${tabIds[item]}`}
                onClick={() => setTab(item)}
                className={cn(
                  "h-input-sm rounded-sm px-4 text-sm font-semibold",
                  tab === item ? "bg-accent-surface text-accent" : "text-muted hover:bg-surface-muted",
                )}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="p-4">
            <section
              role="tabpanel"
              id="panel-dados-basicos"
              aria-labelledby="tab-dados-basicos"
              hidden={tab !== "Dados básicos"}
              className="grid gap-4 sm:grid-cols-2"
            >
              <SelectField
                label="Tipo de pessoa"
                error={errors.personType?.message}
                {...form.register("personType")}
              >
                <option value="pf">Pessoa física</option>
                <option value="pj">Pessoa jurídica</option>
              </SelectField>
              <SelectField
                label="Situação"
                error={errors.status?.message}
                {...form.register("status")}
              >
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
              </SelectField>
              <InputField
                label={personType === "pj" ? "Razão social" : "Nome completo"}
                error={errors.name?.message}
                {...form.register("name")}
              />
              <InputField
                label="Nome fantasia"
                hint="Opcional para pessoa física."
                error={errors.tradeName?.message}
                {...form.register("tradeName")}
              />
              <InputField
                label={personType === "pj" ? "CNPJ" : "CPF"}
                error={errors.document?.message}
                {...form.register("document")}
              />
              <InputField label="RG" error={errors.rg?.message} {...form.register("rg")} />
              <InputField label="Inscrição estadual" error={errors.stateRegistration?.message} {...form.register("stateRegistration")} />
              <InputField label="Inscrição municipal" error={errors.municipalRegistration?.message} {...form.register("municipalRegistration")} />
              <SelectField label="ICMS" error={errors.icms?.message} {...form.register("icms")}>
                <option value="">Selecione</option>
                <option value="Contribuinte">Contribuinte</option>
                <option value="Não contribuinte">Não contribuinte</option>
                <option value="Isento">Isento</option>
              </SelectField>
            </section>

            <section
              role="tabpanel"
              id="panel-contatos"
              aria-labelledby="tab-contatos"
              hidden={tab !== "Contatos"}
              className="grid gap-4 sm:grid-cols-2"
            >
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <InputField
                  key={index}
                  label={`Telefone ${index + 1}`}
                  type="tel"
                  error={errors.phones?.[index]?.message}
                  {...form.register(`phones.${index}`)}
                />
              ))}
              <InputField label="E-mail" type="email" error={errors.email?.message} {...form.register("email")} />
              <InputField label="Site" error={errors.website?.message} {...form.register("website")} />
              <InputField label="Rede social" error={errors.social?.message} {...form.register("social")} />
            </section>

            <section
              role="tabpanel"
              id="panel-endereco"
              aria-labelledby="tab-endereco"
              hidden={tab !== "Endereço"}
              className="grid gap-4 sm:grid-cols-2"
            >
              <InputField
                label="CEP"
                hint={cepMessage || "Digite 8 dígitos para preencher o endereço quando disponível."}
                error={errors.address?.cep?.message}
                {...form.register("address.cep")}
              />
              <InputField label="Código IBGE" hint="Código do município." error={errors.address?.ibge?.message} {...form.register("address.ibge")} />
              <InputField label="Rua / avenida" fieldClassName="sm:col-span-2" error={errors.address?.street?.message} {...form.register("address.street")} />
              <InputField label="Número" error={errors.address?.number?.message} {...form.register("address.number")} />
              <InputField label="Complemento" error={errors.address?.complement?.message} {...form.register("address.complement")} />
              <InputField label="Bairro" error={errors.address?.district?.message} {...form.register("address.district")} />
              <InputField label="Cidade" error={errors.address?.city?.message} {...form.register("address.city")} />
              <InputField label="UF" maxLength={2} error={errors.address?.state?.message} {...form.register("address.state")} />
              <TextareaField
                label="Observações internas"
                fieldClassName="sm:col-span-2"
                hint="Não aparece para o cliente."
                error={errors.notes?.message}
                {...form.register("notes")}
              />
            </section>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Voltar</Button>
          <Button type="submit" loading={isSubmitting}>Salvar cliente</Button>
        </div>
      </form>
    </>
  );
}
