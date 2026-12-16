"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ChangeEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { useCepLookup } from "@/components/use-cep-lookup";
import { Button } from "@/components/ui/button";
import { InputField } from "@/components/ui/field";
import { formatCep } from "@/lib/format";
import { emptyAddress } from "@/lib/seed";
import type { Organization } from "@/lib/types";

const MAX_LOGO_BYTES = 200_000;

const schema = z.object({
  name: z.string().min(3, "Informe o nome da oficina."),
  email: z.string().email("Informe um e-mail válido."),
  phone: z.string(),
  document: z.string(),
  website: z.string(),
  logo: z.string(),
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
});

type Values = z.infer<typeof schema>;

function valuesFrom(org: Organization): Values {
  return {
    name: org.name,
    email: org.email,
    phone: org.phone,
    document: org.document,
    website: org.website ?? "",
    logo: org.logo ?? "",
    address: { ...emptyAddress, ...org.address },
  };
}

function dataUrl(bytes: Uint8Array, mime: string): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:${mime};base64,${btoa(binary)}`;
}

export function OrganizationForm({ org, onSaved }: { org: Organization; onSaved?: () => void }) {
  const { store, refresh } = useData();
  const [message, setMessage] = useState("");
  const [cepMessage, setCepMessage] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: valuesFrom(org),
    mode: "onSubmit",
  });
  const { errors, isSubmitting } = form.formState;
  const logo = useWatch({ control: form.control, name: "logo" });
  const cepField = form.register("address.cep");
  useCepLookup({
    control: form.control,
    setValue: form.setValue,
    cepPath: "address.cep",
    addressPrefix: "address",
    onFound: () => setCepMessage("Endereço preenchido pelo CEP. Confira os dados."),
    onMissing: () => setCepMessage("CEP não encontrado na base local. Preencha o endereço manualmente."),
  });

  async function onLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setMessage("");
    if (!file.type.startsWith("image/")) {
      setMessage("Escolha um arquivo de imagem.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setMessage("Use uma imagem de até 200 KB.");
      return;
    }
    const content = await file.arrayBuffer();
    form.setValue("logo", dataUrl(new Uint8Array(content), file.type), { shouldDirty: true });
  }

  async function onSubmit(values: Values) {
    setMessage("");
    try {
      await store.updateOrganization(values);
      refresh();
      onSaved?.();
      setMessage("Dados da oficina salvos.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar os dados.");
    }
  }

  return (
    <form id="organizacao-form" className="grid gap-4" method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField label="Nome da oficina" error={errors.name?.message} {...form.register("name")} />
        <InputField label="E-mail de contato" type="email" error={errors.email?.message} {...form.register("email")} />
        <InputField label="Telefone" type="tel" error={errors.phone?.message} {...form.register("phone")} />
        <InputField label="CPF ou CNPJ" error={errors.document?.message} {...form.register("document")} />
        <InputField
          label="Site"
          type="url"
          placeholder="https://..."
          error={errors.website?.message}
          {...form.register("website")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <InputField
          label="CEP"
          inputMode="numeric"
          maxLength={9}
          hint={cepMessage || "Ao digitar 8 dígitos, o endereço é preenchido quando disponível na base local."}
          error={errors.address?.cep?.message}
          {...cepField}
          onChange={(event) => {
            event.target.value = formatCep(event.target.value);
            void cepField.onChange(event);
          }}
        />
        <InputField label="Rua / avenida" error={errors.address?.street?.message} {...form.register("address.street")} />
        <InputField label="Número" error={errors.address?.number?.message} {...form.register("address.number")} />
        <InputField label="Complemento" error={errors.address?.complement?.message} {...form.register("address.complement")} />
        <InputField label="Bairro" error={errors.address?.district?.message} {...form.register("address.district")} />
        <InputField label="Cidade" error={errors.address?.city?.message} {...form.register("address.city")} />
        <InputField label="UF" error={errors.address?.state?.message} {...form.register("address.state")} />
        <InputField label="Código IBGE" error={errors.address?.ibge?.message} {...form.register("address.ibge")} />
      </div>

      <div className="grid gap-2 rounded-md border border-border bg-surface-muted p-4">
        <InputField
          label="Logotipo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hint="Imagem de até 200 KB. Aparece no painel da oficina."
          onChange={onLogoChange}
        />
        {logo.startsWith("data:image/") ? (
          <div
            role="img"
            aria-label="Prévia do logotipo"
            className="h-input-lg w-fit rounded-sm border border-border bg-surface bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url("${logo}")` }}
          />
        ) : null}
      </div>

      {message || cepMessage ? (
        <p role="status" className="rounded-md border border-border bg-surface-muted px-3 py-2 text-sm text-muted">
          {message || cepMessage}
        </p>
      ) : null}

      <Button type="submit" loading={isSubmitting} variant="secondary" className="w-fit">
        Salvar alterações
      </Button>
    </form>
  );
}
