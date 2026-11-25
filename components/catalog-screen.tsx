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
import { formatCents, formatQuantity, parseCurrencyToCents, parseQuantity } from "@/lib/format";
import type { CatalogInput, CatalogItem, CatalogKind } from "@/lib/types";

const baseSchema = z.object({
  code: z.string().min(1, "Informe um código."),
  name: z.string().min(2, "Informe o nome."),
  description: z.string(),
  price: z.string().refine((value) => parseCurrencyToCents(value) > 0, "Informe um preço maior que zero."),
  cost: z.string(),
  stock: z.string(),
  minStock: z.string(),
});

type Values = z.infer<typeof baseSchema>;

const defaults: Values = {
  code: "",
  name: "",
  description: "",
  price: "",
  cost: "",
  stock: "",
  minStock: "",
};

function schemaFor(kind: CatalogKind) {
  if (kind === "service") return baseSchema;
  return baseSchema.extend({
    cost: z.string().refine((value) => parseCurrencyToCents(value) >= 0, "Informe um custo válido."),
    stock: z.string().refine((value) => parseQuantity(value) >= 0, "Informe uma quantidade válida."),
    minStock: z.string().refine((value) => parseQuantity(value) >= 0, "Informe um estoque mínimo válido."),
  });
}

export function CatalogScreen({ kind }: { kind: CatalogKind }) {
  const isService = kind === "service";
  const { store, revision, refresh } = useData();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const form = useForm<Values>({
    resolver: zodResolver(schemaFor(kind)),
    defaultValues: defaults,
  });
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
    const input: CatalogInput = {
      kind,
      code: values.code,
      name: values.name,
      description: values.description,
      priceCents: parseCurrencyToCents(values.price),
      active: true,
      ...(isService
        ? {}
        : {
            costCents: parseCurrencyToCents(values.cost),
            stockQty: parseQuantity(values.stock),
            minStockQty: parseQuantity(values.minStock),
          }),
    };
    await store.createCatalogItem(input);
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
        description={
          isService
            ? "Valores de referência para os serviços da oficina."
            : "Preços de aquisição e venda, estoque atual e reposição."
        }
      />

      <form
        onSubmit={form.handleSubmit(add)}
        noValidate
        className="grid gap-4 rounded-lg border border-card-border bg-card p-4 shadow-card sm:grid-cols-2"
      >
        <InputField label="Código" error={errors.code?.message} {...form.register("code")} />
        <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
        <TextareaField label="Descrição" fieldClassName="sm:col-span-2" {...form.register("description")} />
        {isService ? (
          <InputField label="Preço de referência" error={errors.price?.message} {...form.register("price")} />
        ) : (
          <>
            <InputField label="Preço de aquisição" error={errors.cost?.message} {...form.register("cost")} />
            <InputField label="Preço de venda" error={errors.price?.message} {...form.register("price")} />
            <InputField label="Estoque atual" hint="Quantidade disponível agora." error={errors.stock?.message} {...form.register("stock")} />
            <InputField label="Estoque mínimo" hint="Aviso de reposição." error={errors.minStock?.message} {...form.register("minStock")} />
          </>
        )}
        <div className="flex items-end sm:col-span-2">
          <Button type="submit" loading={formState.isSubmitting}>Adicionar {isService ? "serviço" : "produto"}</Button>
        </div>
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
                {!isService && (
                  <>
                    <th scope="col" className="px-4 py-3">Aquisição</th>
                    <th scope="col" className="px-4 py-3">Estoque mín.</th>
                  </>
                )}
                <th scope="col" className="px-4 py-3">{isService ? "Preço" : "Venda"}</th>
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
                  {!isService && (
                    <>
                      <td className="px-4 py-3 text-muted">{item.costCents === undefined ? "—" : formatCents(item.costCents)}</td>
                      <td className="px-4 py-3 text-muted">{item.minStockQty === undefined ? "—" : `${formatQuantity(item.minStockQty)} un.`}</td>
                    </>
                  )}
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
