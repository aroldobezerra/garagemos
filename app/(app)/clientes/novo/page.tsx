"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { useCepLookup } from "@/components/use-cep-lookup";
import { Button } from "@/components/ui/button";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/layout";
import { cn, formatCep, onlyDigits } from "@/lib/format";
import { emptyAddress } from "@/lib/seed";
import type { Client, PersonType } from "@/lib/types";

const FORM_ID = "cliente-form";

const schema = z
  .object({
    personType: z.enum(["pf", "pj"]),
    name: z.string().min(2, "Informe o nome ou a razão social."),
    tradeName: z.string(),
    document: z.string(),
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
  })
  .superRefine((values, ctx) => {
    const isLegal = values.personType === "pj";
    const expected = isLegal ? 14 : 11;
    if (onlyDigits(values.document).length !== expected) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["document"],
        message: isLegal ? "Informe um CNPJ com 14 dígitos." : "Informe um CPF com 11 dígitos.",
      });
    }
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
  icms: "Não contribuinte",
  phones: ["", "", "", "", "", ""],
  email: "",
  website: "",
  social: "",
  address: { ...emptyAddress },
  notes: "",
};

function valuesFromClient(client: Client): Values {
  return {
    personType: client.personType,
    name: client.name,
    tradeName: client.tradeName,
    document: client.document,
    rg: client.rg,
    stateRegistration: client.stateRegistration,
    municipalRegistration: client.municipalRegistration,
    status: client.status,
    icms: client.icms,
    phones: Array.from({ length: 6 }, (_, index) => client.phones[index] ?? ""),
    email: client.email,
    website: client.website,
    social: client.social,
    address: { ...emptyAddress, ...client.address },
    notes: client.notes,
  };
}

const tabs = ["Dados básicos", "Contatos", "Endereço"] as const;
type Tab = (typeof tabs)[number];

const tabIds: Record<Tab, string> = {
  "Dados básicos": "dados-basicos",
  Contatos: "contatos",
  Endereço: "endereco",
};

export default function ClienteFormPage() {
  const router = useRouter();
  const { store, refresh } = useData();
  const [tab, setTab] = useState<Tab>("Dados básicos");
  const [editingId, setEditingId] = useState("");
  const [cepMessage, setCepMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;
  const { reset, setValue } = form;
  const personType = useWatch({ control: form.control, name: "personType" });
  const personField = form.register("personType");
  const cepField = form.register("address.cep");

  const selectTab = useCallback((next: Tab, focus: "tab" | "field" = "tab") => {
    setTab(next);
    if (typeof window === "undefined") return;
    const tabId = tabIds[next];
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${tabId}`);
    requestAnimationFrame(() => {
      if (focus === "tab") {
        document.getElementById(`tab-${tabId}`)?.focus();
        return;
      }
      const panel = document.getElementById(`panel-${tabId}`);
      panel?.querySelector<HTMLElement>('[name="address.street"]')?.focus();
    });
  }, []);

  useCepLookup({
    control: form.control,
    setValue: form.setValue,
    cepPath: "address.cep",
    addressPrefix: "address",
    onFound: () => {
      setCepMessage("Endereço preenchido pelo CEP.");
      selectTab("Endereço", "field");
    },
    onMissing: (cep) => setCepMessage(`CEP ${formatCep(cep)} não encontrado na base local. Preencha o endereço manualmente.`),
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromHash = tabs.find((item) => tabIds[item] === window.location.hash.replace("#", ""));
    if (fromHash) setTab(fromHash);
    const id = params.get("cliente") ?? "";
    if (!id) return;
    setEditingId(id);
    store.getClient(id).then((found) => {
      if (!found) {
        setNotFound(true);
        return;
      }
      reset(valuesFromClient(found));
    });
  }, [reset, store]);

  function changePersonType(event: ChangeEvent<HTMLSelectElement>) {
    void personField.onChange(event);
    const next = event.target.value as PersonType;
    if (next === "pf") {
      setValue("tradeName", "");
      setValue("stateRegistration", "");
      setValue("municipalRegistration", "");
      setValue("icms", "Não contribuinte");
    } else {
      setValue("rg", "");
    }
  }

  async function onSubmit(values: Values) {
    setSaveError("");
    try {
      if (editingId) {
        await store.updateClient(editingId, values);
        refresh();
        router.push("/clientes");
        return;
      }
      const client = await store.createClient(values);
      refresh();
      router.push(`/veiculos/novo?cliente=${client.id}`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Não foi possível salvar o cliente.");
    }
  }

  const errorCount = Object.keys(errors).length;

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title={editingId ? "Editar cliente" : "Novo cliente"}
        description={editingId
          ? "Altere os dados da ficha e salve para atualizar o cadastro."
          : "Depois de salvar, você já pode vincular o veículo deste atendimento."}
      />

      {notFound ? (
        <p role="alert" className="rounded-sm border border-danger bg-danger-surface px-4 py-3 text-sm text-danger">
          Cliente não encontrado. Volte à lista e escolha outro cadastro.
        </p>
      ) : null}

      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4">
        {errorCount > 0 || saveError ? (
          <p role="alert" className="rounded-sm border border-danger bg-danger-surface px-4 py-3 text-sm text-danger">
            {saveError || `Revise ${errorCount} ${errorCount === 1 ? "campo" : "campos"} destacado${errorCount === 1 ? "" : "s"} antes de salvar.`}
          </p>
        ) : null}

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
                tabIndex={tab === item ? 0 : -1}
                onClick={() => selectTab(item)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                  event.preventDefault();
                  const index = tabs.indexOf(item);
                  const next = event.key === "ArrowRight"
                    ? (index + 1) % tabs.length
                    : (index - 1 + tabs.length) % tabs.length;
                  selectTab(tabs[next] ?? item);
                }}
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
                {...personField}
                onChange={changePersonType}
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
              {personType === "pj" ? (
                <InputField label="Nome fantasia" error={errors.tradeName?.message} {...form.register("tradeName")} />
              ) : null}
              <InputField
                label={personType === "pj" ? "CNPJ" : "CPF"}
                inputMode="numeric"
                error={errors.document?.message}
                {...form.register("document")}
              />
              {personType === "pf" ? (
                <InputField label="RG" error={errors.rg?.message} {...form.register("rg")} />
              ) : null}
              {personType === "pj" ? (
                <>
                  <InputField
                    label="Inscrição estadual"
                    error={errors.stateRegistration?.message}
                    {...form.register("stateRegistration")}
                  />
                  <InputField
                    label="Inscrição municipal"
                    error={errors.municipalRegistration?.message}
                    {...form.register("municipalRegistration")}
                  />
                  <SelectField label="ICMS" error={errors.icms?.message} {...form.register("icms")}>
                    <option value="">Selecione</option>
                    <option value="Contribuinte">Contribuinte</option>
                    <option value="Não contribuinte">Não contribuinte</option>
                    <option value="Isento">Isento</option>
                  </SelectField>
                </>
              ) : null}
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
                inputMode="numeric"
                maxLength={9}
                hint={cepMessage || "Digite 8 dígitos para preencher o endereço quando disponível."}
                error={errors.address?.cep?.message}
                {...cepField}
                onChange={(event) => {
                  event.target.value = formatCep(event.target.value);
                  void cepField.onChange(event);
                }}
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
          <Button type="submit" loading={isSubmitting}>
            {editingId ? "Salvar alterações" : "Salvar cliente"}
          </Button>
        </div>
      </form>
    </>
  );
}
