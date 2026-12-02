"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "./data-provider";
import { BarcodeField, DuplicateBarcodeDialog } from "./barcode-field";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { CurrencyInput } from "./ui/currency-input";
import { InputField, TextareaField } from "./ui/field";
import { EmptyState, PageHeader, Skeleton } from "./ui/layout";
import {
  cn,
  formatCents,
  formatMargin,
  formatQuantity,
  parseCurrencyToCents,
  parseQuantity,
} from "@/lib/format";
import { Pencil, Plus, Search } from "lucide-react";
import type { CatalogInput, CatalogItem, CatalogKind } from "@/lib/types";

type StatusFilter = "all" | "active" | "inactive";

const baseSchema = z.object({
  code: z.string().min(1, "Informe um código."),
  barcode: z.string(),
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
  barcode: "",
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
  const { store, revision, refresh, session } = useData();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [duplicate, setDuplicate] = useState<{ values: Values; item: CatalogItem } | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [formError, setFormError] = useState("");
  const canDelete = session?.member.role === "owner" || session?.member.role === "manager";
  const form = useForm<Values>({
    resolver: zodResolver(schemaFor(kind)),
    defaultValues: defaults,
  });
  const { formState, reset, watch, control, setValue } = form;
  const { errors } = formState;
  const cost = watch("cost");
  const price = watch("price");
  const barcode = watch("barcode");

  const filteredItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    return items.filter((item) => {
      const matchesTerm =
        !term ||
        item.code.toLocaleLowerCase("pt-BR").includes(term) ||
        item.name.toLocaleLowerCase("pt-BR").includes(term) ||
        (item.barcode?.toLocaleLowerCase("pt-BR").includes(term) ?? false);
      const matchesStatus = status === "all" || (status === "active" ? item.active : !item.active);
      return matchesTerm && matchesStatus;
    });
  }, [items, search, status]);

  const margin = !isService && cost.trim() && price.trim()
    ? formatMargin(parseCurrencyToCents(cost), parseCurrencyToCents(price))
    : null;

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

  async function save(values: Values) {
    setFormError("");
    try {
      const input: CatalogInput = {
        kind,
        code: values.code,
        barcode: values.barcode.trim() || undefined,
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
      const created = await store.createCatalogItem(input);
      setItems((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      reset(defaults);
      setShowForm(false);
      refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Não foi possível salvar o item.");
    }
  }

  async function add(values: Values) {
    const code = values.barcode.trim();
    const conflict = !isService && code ? items.find((item) => item.barcode === code) : undefined;
    if (conflict) {
      setDuplicate({ values, item: conflict });
      return;
    }
    await save(values);
  }

  async function replaceDuplicate() {
    if (!duplicate) return;
    setReplacing(true);
    try {
      await store.deleteCatalogItem("product", duplicate.item.id);
      setItems((current) => current.filter((item) => item.id !== duplicate.item.id));
      setDuplicate(null);
      await save(duplicate.values);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Não foi possível excluir o duplicado.");
    } finally {
      setReplacing(false);
    }
  }

  async function toggle(item: CatalogItem) {
    const updated = await store.setCatalogActive(item.id, !item.active);
    setItems((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)));
    refresh();
  }

  function closeForm() {
    reset(defaults);
    setShowForm(false);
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
        actions={
          <Button
            variant="primary"
            onClick={() => setShowForm(true)}
          >
            <Plus className="w-4 h-4 mr-1" />
            {isService ? "Novo Serviço" : "Novo Produto"}
          </Button>
        }
      />

      {showForm && (
        <form
          onSubmit={form.handleSubmit(add)}
          noValidate
          className="grid gap-4 rounded-lg border border-card-border bg-card p-4 shadow-card sm:grid-cols-2 mb-6"
        >
          <InputField label="Código" error={errors.code?.message} {...form.register("code")} />
          {!isService && (
            <BarcodeField
              id={`catalog-barcode-${kind}`}
              value={barcode}
              onChange={(value) => setValue("barcode", value)}
              error={errors.barcode?.message}
              hint="Digite, cole ou leia com a pistola. Enter avança para o nome."
            />
          )}
          <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
          <TextareaField label="Descrição" rows={2} fieldClassName="sm:col-span-2" {...form.register("description")} />
          {isService ? (
            <Controller
              control={control}
              name="price"
              render={({ field }) => (
                <CurrencyInput
                  id="catalog-price-service"
                  label="Preço de referência"
                  showCurrency
                  required
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.price?.message}
                />
              )}
            />
          ) : (
            <>
              <Controller
                control={control}
                name="cost"
                render={({ field }) => (
                  <CurrencyInput
                    id="catalog-cost-product"
                    label="Preço de Compra"
                    showCurrency
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.cost?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="price"
                render={({ field }) => (
                  <CurrencyInput
                    id="catalog-price-product"
                    label="Preço de Venda"
                    showCurrency
                    required
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    error={errors.price?.message}
                  />
                )}
              />
              {margin && <p className="text-xs text-muted sm:col-span-2">{margin}</p>}
              <InputField label="Estoque Atual" hint="Quantidade disponível agora." error={errors.stock?.message} {...form.register("stock")} />
              <InputField label="Estoque Mínimo" hint="Aviso de reposição." error={errors.minStock?.message} {...form.register("minStock")} />
            </>
          )}
          {formError && <p role="alert" className="text-xs text-danger sm:col-span-2">{formError}</p>}
          <div className="flex items-end justify-end gap-2 sm:col-span-2">
            <Button variant="secondary" type="button" onClick={closeForm}>
              Cancelar
            </Button>
            <Button type="submit" loading={formState.isSubmitting}>Adicionar {isService ? "serviço" : "produto"}</Button>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 sm:max-w-xs">
          <label htmlFor={`catalog-search-${kind}`} className="form-label">Buscar</label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              id={`catalog-search-${kind}`}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={isService ? "Código ou serviço" : "Código, código de barras ou produto"}
              className="input-field with-icon"
            />
          </div>
        </div>
        <div className="sm:w-44">
          <label htmlFor={`catalog-status-${kind}`} className="form-label">Situação</label>
          <select
            id={`catalog-status-${kind}`}
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
            className="select-field"
          >
            <option value="all">Todas</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>
      </div>

      <section className="mt-4 w-full min-w-0 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        {loading ? (
          <div className="p-4" aria-busy="true"><Skeleton /><Skeleton className="mt-2" /></div>
        ) : items.length === 0 ? (
          <EmptyState title={isService ? "Nenhum serviço cadastrado" : "Nenhum produto cadastrado"} description="Adicione o primeiro item para agilizar os orçamentos." />
        ) : filteredItems.length === 0 ? (
          <EmptyState title="Nenhum resultado" description="Ajuste a busca ou o filtro de situação." />
        ) : (
          <>
            <div className="grid gap-3 p-3 md:hidden">
              {filteredItems.map((item) => {
                const isBelowMin = item.minStockQty !== undefined && (item.stockQty ?? 0) < item.minStockQty;
                return (
                  <article key={item.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">{item.code}</p>
                        <h3 className="truncate font-semibold text-text">{item.name}</h3>
                        {item.description && <p className="mt-1 text-xs text-muted">{item.description}</p>}
                        {!isService && item.barcode && <p className="text-xs text-muted">Barras: {item.barcode}</p>}
                      </div>
                      <Badge tone={item.active ? "success" : "muted"} label={item.active ? "Ativo" : "Inativo"}>{item.active ? "Ativo" : "Inativo"}</Badge>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      {!isService && (
                        <>
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Aquisição</dt>
                            <dd className="text-text-muted">{item.costCents === undefined ? "—" : formatCents(item.costCents)}</dd>
                          </div>
                          <div>
                            <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Estoque mín.</dt>
                            <dd className={cn(isBelowMin ? "font-semibold text-danger" : "text-text-muted")}>{item.minStockQty === undefined ? "—" : `${formatQuantity(item.minStockQty)} un.`}</dd>
                          </div>
                        </>
                      )}
                      <div className={cn(!isService ? "" : "col-span-2")}>
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">{isService ? "Preço" : "Venda"}</dt>
                        <dd className="font-medium text-text">{formatCents(item.priceCents)}</dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/catalogo/${isService ? "servicos" : "produtos"}/${item.id}/editar`}
                        className="inline-flex h-input-sm flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text hover:bg-surface-muted"
                        aria-label={`Editar ${isService ? "serviço" : "produto"} ${item.name}`}
                      >
                        <Pencil aria-hidden="true" className="h-3 w-3" />
                        Editar
                      </Link>
                      <Button variant="secondary" size="sm" className="flex-1" onClick={() => void toggle(item)}>{item.active ? "Desativar" : "Ativar"}</Button>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] text-left text-sm">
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
                {filteredItems.map((item) => {
                  const isBelowMin = item.minStockQty !== undefined && (item.stockQty ?? 0) < item.minStockQty;
                  return (
                  <tr key={item.id} className="border-t border-border">
                    <td className="px-4 py-3 text-muted">{item.code}</td>
                    <td className="px-4 py-3">
                      <span className="block font-semibold text-text">{item.name}</span>
                      {item.description && <span className="block text-xs text-muted">{item.description}</span>}
                      {!isService && item.barcode && <span className="block text-xs text-muted">Barras: {item.barcode}</span>}
                    </td>
                    {!isService && (
                      <>
                        <td className="px-4 py-3 text-muted">{item.costCents === undefined ? "—" : formatCents(item.costCents)}</td>
                        <td className={cn(
                          "px-4 py-3",
                          isBelowMin ? "font-semibold text-danger" : "text-muted",
                        )}>{item.minStockQty === undefined ? "—" : `${formatQuantity(item.minStockQty)} un.`}</td>
                      </>
                    )}
                    <td className="px-4 py-3 text-text">{formatCents(item.priceCents)}</td>
                    <td className="px-4 py-3"><Badge tone={item.active ? "success" : "muted"} label={item.active ? "Ativo" : "Inativo"}>{item.active ? "Ativo" : "Inativo"}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/catalogo/${isService ? "servicos" : "produtos"}/${item.id}/editar`}
                          className="inline-flex h-input-sm items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text hover:bg-surface-muted"
                          aria-label={`Editar ${isService ? "serviço" : "produto"} ${item.name}`}
                        >
                          <Pencil aria-hidden="true" className="h-3 w-3" />
                          Editar
                        </Link>
                        <Button variant="secondary" size="sm" onClick={() => void toggle(item)}>{item.active ? "Desativar" : "Ativar"}</Button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </section>

      <DuplicateBarcodeDialog
        open={Boolean(duplicate)}
        productName={duplicate?.item.name ?? ""}
        canDelete={canDelete}
        loading={replacing}
        onReplace={() => void replaceDuplicate()}
        onClose={() => setDuplicate(null)}
      />
    </>
  );
}
