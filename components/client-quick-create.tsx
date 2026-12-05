"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InputField } from "@/components/ui/field";
import { onlyDigits } from "@/lib/format";
import type { Client, ClientInput } from "@/lib/types";

const schema = z
  .object({
    name: z.string().min(2, "Informe o nome ou a razão social."),
    document: z.string(),
    phone: z.string(),
  })
  .superRefine((values, ctx) => {
    if (!values.document) return;
    if (onlyDigits(values.document).length !== 11 && onlyDigits(values.document).length !== 14) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["document"],
        message: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).",
      });
    }
  });

type Values = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (client: Client) => void;
  createClient: (input: ClientInput) => Promise<Client>;
}

/** Cadastro enxuto de cliente, usado dentro da Nova Ordem de Serviço. */
export function ClientQuickCreate({ open, onClose, onCreated, createClient }: Props) {
  const [saveError, setSaveError] = useState("");
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", document: "", phone: "" },
    mode: "onSubmit",
  });

  async function save(values: Values) {
    setSaveError("");
    try {
      const client = await createClient({
        personType: onlyDigits(values.document).length === 14 ? "pj" : "pf",
        name: values.name.trim(),
        tradeName: "",
        document: values.document.trim(),
        rg: "",
        stateRegistration: "",
        municipalRegistration: "",
        status: "active",
        icms: "Não contribuinte",
        phones: values.phone.trim() ? [values.phone.trim()] : [],
        email: "",
        website: "",
        social: "",
        address: {
          cep: "",
          street: "",
          number: "",
          complement: "",
          district: "",
          city: "",
          state: "",
          ibge: "",
        },
        notes: "",
      });
      form.reset();
      onCreated(client);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Não foi possível salvar o cliente.");
    }
  }

  const { errors, isSubmitting } = form.formState;

  return (
    <Dialog open={open} onClose={onClose} title="Cadastrar cliente" description="Cadastre o cliente e selecione-o nesta ordem de serviço.">
      <form className="grid gap-4" onSubmit={form.handleSubmit(save)} noValidate>
        <InputField label="Nome / Razão social" error={errors.name?.message} {...form.register("name")} autoComplete="name" />
        <InputField label="CPF / CNPJ" error={errors.document?.message} {...form.register("document")} inputMode="numeric" hint="Opcional" />
        <InputField label="Telefone" error={errors.phone?.message} {...form.register("phone")} inputMode="tel" hint="Opcional" />
        {saveError ? <p role="alert" className="text-sm text-danger">{saveError}</p> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting}>Salvar e selecionar</Button>
        </div>
      </form>
    </Dialog>
  );
}
