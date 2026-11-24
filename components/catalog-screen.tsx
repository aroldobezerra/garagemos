"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "./data-provider";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { InputField, TextareaField } from "./ui/field";
import { EmptyState, PageHeader, Skeleton } from "./ui/layout";
import { formatCents, parseCurrencyToCents } from "@/lib/format";
import type { CatalogItem, CatalogKind } from "@/lib/types";

const schema = z.object({
  code: z.string().min(1, "Informe um código."),
  name: z.string().min(2, "Informe o nome."),
  description: z.string(),
  price: z.string().refine((value) => parseCurrencyToCents(value) > 0, "Informe um preço maior que zero."),
});
type Values = z.infer<typeof schema>;
const defaults: Values = { code: "", name: "", description: "", price: "" };

export function CatalogScreen({ kind }: { kind: CatalogKind }) {
  const isService = kind === "service";
  const { store, revision, refresh } = useData();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { formState, reset } = form;
  const { errors } = formState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    store.listCatalog(kind).then((value) => {
      if (active) {
        setItems(value);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [store, revision, kind]);

  async function add(values: Values) {
    await store.createCatalogItem({
      kind,
      code: values.code,
      name: values.name,
      description: values.description,
      priceCents: parseCurrencyToCents(values.price),
      active: true,
    });
    reset(defaults);
    refresh();
  }

  async function toggle(item: CatalogItem) {
    await store.setCatalogActive(item.id, !item.active);
    refresh();
  }

  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title={isService ? "Serviços" : "Produtos"}
        description={isService ? "Valores de referência para os serviços da oficina." : "Itens usados nos orçamentos e na reposição."}
      />

      <form onSubmit={form.handleSubmit(add)} noValidate className="grid gap-4 rounded-lg border border-border bg-surface p-4 shadow-card sm:grid-cols-2">
        <InputField label="Código" error={errors.code?.message} {...form.register("code")} />
        <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
        <TextareaField label="Descrição" fieldClassName="sm:col-span-2" {...form.register("description")} />
        <InputField label="Preço de referência" error={errors.price?.message} {...form.register("price")} />
        <div className="flex items-end"><Button type="submit" loading={formState.isSubmitting} fullWidth>Adicionar {isService ? "serviço" : "produto"}</Button></div>
      </form>

      <section className="mt-4 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        {loading ? (
          <div className="p-4" aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
        ) : items.length === 0 ? (
          <EmptyState title={isService ? "Nenhum serviço cadastrado" : "Nenhum produto cadastrado"} description="Adicione o primeiro item para agilizar os orçamentos." />
        ) : (
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{isService ? "Serviços" : "Produtos"} do catálogo</caption>
            <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Código</th>
                <th scope="col" className="px-4 py-3">Nome</th>
                <th scope="col" className="px-4 py-3">Preço</th>
                <th scope="col" className="px-4 py-3">Situação</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Ação</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-4 py-3 text-muted">{item.code}</td>
                  <td className="px-4 py-3">
                    <span className="block font-semibold text-text">{item.name}</span>
                    {item.description && <span className="block text-xs text-muted">{item.description}</span>}
                  </td>
                  <td className="px-4 py-3 text-text">{formatCents(item.priceCents)}</td>
                  <td className="px-4 py-3"><Badge tone={item.active ? "success" : "muted"}>{item.active ? "Ativo" : "Inativo"}</Badge></td>
                  <td className="px-4 py-3"><Button variant="ghost" size="sm" onClick={() => void toggle(item)}>{item.active ? "Desativar" : "Ativar"}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
