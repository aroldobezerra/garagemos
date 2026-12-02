"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { useForm, useWatch, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { useCepLookup } from "@/components/use-cep-lookup";
import { Button } from "@/components/ui/button";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { PageHeader, Skeleton, Tabs, SectionGroup } from "@/components/ui/layout";
import { cn, formatCep, onlyDigits } from "@/lib/format";
import { emptyAddress } from "@/lib/seed";
import { Plus, Trash2, ChevronDown } from "lucide-react";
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
    phones: z.array(z.string()).min(1, "Informe pelo menos um telefone.").max(5),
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
    if (!values.document) return; // CPF/CNPJ opcional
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
  phones: ["", ""],
  email: "",
  website: "",
  social: "",
  address: { ...emptyAddress },
  notes: "",
};

function normalizeName(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function firstPhone(values: Pick<Values, "phones"> | Client): string {
  return onlyDigits(values.phones.find(Boolean) ?? "");
}

function valuesFromClient(client: Client): Values {
  const clientPhones = client.phones.filter(Boolean).slice(0, 5);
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
    phones: clientPhones.length >= 2 ? clientPhones : [...clientPhones, ...Array(2 - clientPhones.length).fill("")],
    email: client.email,
    website: client.website,
    social: client.social,
    address: { ...emptyAddress, ...client.address },
    notes: client.notes,
  };
}

const tabs: { id: string; label: string }[] = [
  { id: "dados-basicos", label: "Dados básicos" },
  { id: "contatos", label: "Contatos" },
  { id: "endereco", label: "Endereço" },
];

export default function ClienteFormPage() {
  const router = useRouter();
  const { store, refresh } = useData();
  const [tabId, setTabId] = useState<string>("dados-basicos");
  const [editingId, setEditingId] = useState("");
  const [cepMessage, setCepMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [nameSuggestions, setNameSuggestions] = useState<Client[]>([]);
  const [selectedExistingId, setSelectedExistingId] = useState("");
  const [nameMessage, setNameMessage] = useState("");
  const nameRequest = useRef(0);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;
  const { reset, setValue, control } = form;
  const personType = useWatch({ control, name: "personType" });
  const personField = form.register("personType");
  const nameField = form.register("name");
  const cepField = form.register("address.cep");
  const { fields: phoneFields, append: addPhone, remove: removePhone } = useFieldArray({
    control: control as any,
    name: "phones",
  });

  const selectTab = useCallback((nextId: string) => {
    setTabId(nextId);
    if (typeof window === "undefined") return;
    window.history.replaceState(null, "", `${window.location.pathname}#${nextId}`);
  }, []);

  const tab = tabs.find((t) => t.id === tabId) ?? tabs[0];

  useCepLookup({
    control: form.control,
    setValue: form.setValue,
    cepPath: "address.cep",
    addressPrefix: "address",
    onFound: () => {
      setCepMessage("Endereço preenchido pelo CEP.");
      setTabId("endereco");
    },
    onMissing: (cep) => setCepMessage(`CEP ${formatCep(cep)} não encontrado na base local. Preencha o endereço manualmente.`),
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("cliente") ?? "";
    if (!id) return;
    setEditingId(id);
    setNameSuggestions([]);
    setSelectedExistingId("");
    setNameMessage("");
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

  async function handleNameChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    void nameField.onChange(event);
    const request = ++nameRequest.current;
    const query = value.trim();

    if (query.length < 2) {
      setNameSuggestions([]);
      setSelectedExistingId("");
      setNameMessage("");
      return;
    }

    const found = await store.listClients(query);
    if (request !== nameRequest.current) return;

    const normalized = normalizeName(query);
    const exact = found.find((client) => normalizeName(client.name) === normalized);
    setNameSuggestions(found.filter((client) => client.id !== editingId).slice(0, 8));
    setSelectedExistingId(exact?.id ?? "");
    setNameMessage(
      exact
        ? `Cliente já cadastrado: ${exact.name}. O salvamento vai vincular este cadastro, sem criar duplicata.`
        : "",
    );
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
      let existingId = selectedExistingId;
      if (!existingId) {
        const document = onlyDigits(values.document);
        const phone = firstPhone(values);
        const candidates = await store.listClients(values.name);
        existingId = candidates.find((client) => {
          const candidateDocument = onlyDigits(client.document);
          if (document && candidateDocument && document === candidateDocument) return true;
          return (
            normalizeName(client.name) === normalizeName(values.name) &&
            !!phone &&
            phone === firstPhone(client)
          );
        })?.id ?? "";
      }

      if (existingId) {
        refresh();
        router.push(`/veiculos/novo?cliente=${existingId}`);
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
        actions={
          <Button variant="secondary" onClick={() => router.back()}>
            Voltar
          </Button>
        }
      />

      {notFound ? (
        <div className="rounded-lg border border-danger bg-danger-surface p-4 text-sm text-danger" role="alert">
          Cliente não encontrado. Volte à lista e escolha outro cadastro.
        </div>
      ) : null}

      {errorCount > 0 || saveError ? (
        <div className="mb-6 rounded-lg border border-danger bg-danger-surface p-4 text-sm text-danger" role="alert">
          {saveError || `Revise ${errorCount} ${errorCount === 1 ? "campo" : "campos"} destacado${errorCount === 1 ? "" : "s"} antes de salvar.`}
        </div>
      ) : null}

      <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* Abas */}
        <Tabs value={tabId} onValueChange={setTabId} items={tabs} />

        {/* Dados básicos */}
        <div
          id="panel-dados-basicos"
          role="tabpanel"
          aria-labelledby="tab-dados-basicos"
          hidden={tabId !== "dados-basicos"}
          className="grid gap-6 sm:grid-cols-2"
        >
          <SectionGroup
            title="Dados da pessoa"
            description="Informações principais de identificação do cliente."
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
              list="clientes-existentes"
              hint={nameMessage || "Comece a digitar para ver clientes já cadastrados."}
              error={errors.name?.message}
              {...nameField}
              onChange={handleNameChange}
            />
            <datalist id="clientes-existentes">
              {nameSuggestions.map((client) => <option key={client.id} value={client.name} />)}
            </datalist>
            {personType === "pj" ? (
              <InputField label="Nome fantasia" error={errors.tradeName?.message} {...form.register("tradeName")} />
            ) : null}
            <InputField
              label={personType === "pj" ? "CNPJ (opcional)" : "CPF (opcional)"}
              inputMode="numeric"
              hint="Deixe em branco se não quiser informar."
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
          </SectionGroup>
        </div>

        {/* Contatos */}
        <div
          id="panel-contatos"
          role="tabpanel"
          aria-labelledby="tab-contatos"
          hidden={tabId !== "contatos"}
          className="grid gap-6 sm:grid-cols-2"
        >
          <SectionGroup
            title="Contatos"
            description="Meios de contato com o cliente."
          >
            <InputField label="E-mail" type="email" error={errors.email?.message} {...form.register("email")} />
            <div className="sm:col-span-2">
              <label className="form-label">Telefones</label>
              <div className="grid gap-2 mt-1">
                {phoneFields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <InputField
                      label={`Telefone ${index + 1}`}
                      type="tel"
                      error={errors.phones?.[index]?.message}
                      {...form.register(`phones.${index}`)}
                      className="flex-1"
                    />
                    {phoneFields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-10 px-3 text-danger hover:bg-danger-surface"
                        onClick={() => removePhone(index)}
                        aria-label={`Remover telefone ${index + 1}`}
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {phoneFields.length < 5 && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="w-fit h-10 px-4"
                    onClick={() => addPhone("")}
                  >
                    <Plus aria-hidden="true" className="h-4 w-4" /> Adicionar telefone
                  </Button>
                )}
              </div>
            </div>
          </SectionGroup>
        </div>

        {/* Endereço */}
        <div
          id="panel-endereco"
          role="tabpanel"
          aria-labelledby="tab-endereco"
          hidden={tabId !== "endereco"}
          className="grid gap-6 sm:grid-cols-2"
        >
          <SectionGroup
            title="Endereço"
            description="Endereço completo do cliente. O CEP pode preencher automaticamente."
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
              className="sm:col-span-2"
            />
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
          </SectionGroup>
        </div>

        {/* Avançado */}
        <div className="border-t border-border pt-6">
          <button
            type="button"
            onClick={() => setAdvancedOpen(!advancedOpen)}
            className="flex items-center gap-2 text-sm font-semibold text-text hover:text-accent"
            aria-expanded={advancedOpen}
          >
            <ChevronDown
              aria-hidden="true"
              className={cn("h-5 w-5 text-muted transition-transform", advancedOpen && "rotate-180")}
            />
            Avançado
          </button>
          {advancedOpen && (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 animate-in fade-in slide-in-from-top-2 duration-200">
              <SectionGroup title="Informações complementares" description="Campos opcionais para cadastro completo.">
                <InputField label="Código IBGE" hint="Código do município (preenchido automaticamente pelo CEP)." error={errors.address?.ibge?.message} {...form.register("address.ibge")} />
                <InputField label="Site" error={errors.website?.message} {...form.register("website")} />
                <InputField label="Rede social" error={errors.social?.message} {...form.register("social")} />
              </SectionGroup>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-6">
          <Button type="button" variant="secondary" onClick={() => router.back()}>
            Cancelar
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {editingId ? "Salvar alterações" : "Salvar cliente"}
          </Button>
        </div>
      </form>
    </>
  );
}