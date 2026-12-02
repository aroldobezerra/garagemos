"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField, TextareaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/layout";
import { formatCents, parseCurrencyToCents } from "@/lib/format";
import type { CatalogKind } from "@/lib/types";

const schema = z.object({
  code: z.string().min(1, "Informe um código."),
  name: z.string().min(2, "Informe o nome."),
  description: z.string(),
  price: z.string().refine((value) => parseCurrencyToCents(value) > 0, "Informe um preço maior que zero."),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  code: "",
  name: "",
  description: "",
  price: "",
};

export default function EditarServicoPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { store, refresh } = useData();
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [active, setActive] = useState(true);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { formState, reset } = form;
  const { errors, isSubmitting } = formState;

  useEffect(() => {
    const id = params.id;
    if (!id) return;
    store.listCatalog("service").then((items) => {
      const found = items.find((item) => item.id === id);
      if (!found) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      reset({
        code: found.code,
        name: found.name,
        description: found.description,
        price: formatCents(found.priceCents),
      });
      setActive(found.active);
      setLoading(false);
    });
  }, [params.id, reset, store]);

  async function onSubmit(values: Values) {
    const input = {
      kind: "service" as CatalogKind,
      code: values.code,
      name: values.name,
      description: values.description,
      priceCents: parseCurrencyToCents(values.price),
      active,
    };
    await store.updateCatalogItem(String(params.id), input);
    refresh();
    router.push("/catalogo/servicos");
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><p>Carregando...</p></div>;
  }

  if (notFound) {
    return (
      <>
        <PageHeader
          eyebrow="Catálogo"
          title="Serviço não encontrado"
          description="O serviço pode ter sido removido ou o link está desatualizado."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Editar serviço"
        description="Atualize os dados do serviço. O preço é usado como referência nos orçamentos."
      />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4 rounded-lg border border-card-border bg-card p-4 shadow-card sm:grid-cols-2">
        <InputField label="Código" error={errors.code?.message} {...form.register("code")} />
        <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
        <TextareaField label="Descrição" fieldClassName="sm:col-span-2" {...form.register("description")} />
        <InputField label="Preço de referência" error={errors.price?.message} {...form.register("price")} />
        <div className="flex items-end sm:col-span-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Voltar</Button>
          <Button type="submit" loading={isSubmitting} className="ml-auto">Salvar alterações</Button>
        </div>
      </form>
    </>
  );
}