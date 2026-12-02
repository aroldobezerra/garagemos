"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { BarcodeField, DuplicateBarcodeDialog } from "@/components/barcode-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { InputField, TextareaField } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/layout";
import { formatCents, formatMargin, parseCurrencyToCents, parseQuantity, formatQuantity } from "@/lib/format";
import type { CatalogItem, CatalogKind } from "@/lib/types";

const schema = z.object({
  code: z.string().min(1, "Informe um código."),
  barcode: z.string(),
  name: z.string().min(2, "Informe o nome."),
  description: z.string(),
  price: z.string().refine((value) => parseCurrencyToCents(value) > 0, "Informe um preço maior que zero."),
  cost: z.string().refine((value) => parseCurrencyToCents(value) >= 0, "Informe um custo válido."),
  stock: z.string().refine((value) => parseQuantity(value) >= 0, "Informe uma quantidade válida."),
  minStock: z.string().refine((value) => parseQuantity(value) >= 0, "Informe um estoque mínimo válido."),
});

type Values = z.infer<typeof schema>;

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

export default function EditarProdutoPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { store, refresh, session } = useData();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [active, setActive] = useState(true);
  const [duplicate, setDuplicate] = useState<{ values: Values; item: CatalogItem } | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [formError, setFormError] = useState("");
  const canDelete = session?.member.role === "owner" || session?.member.role === "manager";
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onSubmit",
  });
  const { formState, reset, watch, control, setValue } = form;
  const { errors, isSubmitting } = formState;
  const cost = watch("cost");
  const price = watch("price");
  const barcode = watch("barcode");
  const margin = cost.trim() && price.trim()
    ? formatMargin(parseCurrencyToCents(cost), parseCurrencyToCents(price))
    : null;

  useEffect(() => {
    const id = params.id;
    if (!id) return;
    store.listCatalog("product").then((catalog) => {
      setItems(catalog);
      const found = catalog.find((item) => item.id === id);
      if (!found) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      reset({
        code: found.code,
        barcode: found.barcode ?? "",
        name: found.name,
        description: found.description,
        price: formatCents(found.priceCents),
        cost: found.costCents === undefined ? "" : formatCents(found.costCents),
        stock: found.stockQty === undefined ? "" : formatQuantity(found.stockQty),
        minStock: found.minStockQty === undefined ? "" : formatQuantity(found.minStockQty),
      });
      setActive(found.active);
      setLoading(false);
    });
  }, [params.id, reset, store]);

  async function save(values: Values) {
    setFormError("");
    try {
      const input = {
        kind: "product" as CatalogKind,
        code: values.code,
        barcode: values.barcode.trim() || undefined,
        name: values.name,
        description: values.description,
        priceCents: parseCurrencyToCents(values.price),
        costCents: parseCurrencyToCents(values.cost),
        stockQty: parseQuantity(values.stock),
        minStockQty: parseQuantity(values.minStock),
        active,
      };
      await store.updateCatalogItem(String(params.id), input);
      refresh();
      router.push("/catalogo/produtos");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Não foi possível salvar o produto.");
    }
  }

  async function onSubmit(values: Values) {
    const code = values.barcode.trim();
    const conflict = code ? items.find((item) => item.id !== params.id && item.barcode === code) : undefined;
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
      setDuplicate(null);
      await save(duplicate.values);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Não foi possível excluir o duplicado.");
    } finally {
      setReplacing(false);
    }
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><p>Carregando...</p></div>;
  }

  if (notFound) {
    return (
      <>
        <PageHeader
          eyebrow="Catálogo"
          title="Produto não encontrado"
          description="O produto pode ter sido removido ou o link está desatualizado."
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Editar produto"
        description="Atualize os dados do produto. O preço de aquisição e estoque são usados para controle interno."
      />

      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4 rounded-lg border border-card-border bg-card p-4 shadow-card sm:grid-cols-2">
        <InputField label="Código" error={errors.code?.message} {...form.register("code")} />
        <BarcodeField
          id="product-edit-barcode"
          value={barcode}
          onChange={(value) => setValue("barcode", value)}
          error={errors.barcode?.message}
        />
        <InputField label="Nome" error={errors.name?.message} {...form.register("name")} />
        <TextareaField label="Descrição" rows={2} fieldClassName="sm:col-span-2" {...form.register("description")} />
        <Controller
          control={control}
          name="cost"
          render={({ field }) => (
            <CurrencyInput
              id="product-edit-cost"
              label="Preço de aquisição"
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
              id="product-edit-price"
              label="Preço de venda"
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
        <InputField label="Estoque atual" hint="Quantidade disponível agora." error={errors.stock?.message} {...form.register("stock")} />
        <InputField label="Estoque mínimo" hint="Aviso de reposição." error={errors.minStock?.message} {...form.register("minStock")} />
        {formError && <p role="alert" className="text-xs text-danger sm:col-span-2">{formError}</p>}
        <div className="flex items-end justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="secondary" onClick={() => router.back()}>Voltar</Button>
          <Button type="submit" loading={isSubmitting}>Salvar alterações</Button>
        </div>
      </form>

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
