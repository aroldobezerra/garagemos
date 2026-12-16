"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { BarcodeField, DuplicateBarcodeDialog } from "@/components/barcode-field";
import { Button } from "@/components/ui/button";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Card, EmptyState, PageHeader, Skeleton, Tabs } from "@/components/ui/layout";
import { cn, formatCents, parseCurrencyToCents, parseQuantity } from "@/lib/format";
import { Package, Plus, Minus, Truck, Warehouse, AlertTriangle, MoreHorizontal, Truck as TruckIcon } from "lucide-react";
import type { CatalogItem, StockMovement } from "@/lib/types";

const itemSchema = z.object({
  code: z.string().min(1, "Informe o código."),
  barcode: z.string(),
  name: z.string().min(2, "Informe o nome."),
  description: z.string().optional(),
  price: z.string().refine((v) => parseCurrencyToCents(v) > 0, "Informe um valor maior que zero."),
  cost: z.string().refine((v) => parseCurrencyToCents(v) >= 0, "Informe um custo válido."),
  stock: z.string().refine((v) => parseQuantity(v) >= 0, "Informe uma quantidade válida."),
  minStock: z.string().refine((v) => parseQuantity(v) >= 0, "Informe um estoque mínimo válido."),
});

type ItemValues = z.infer<typeof itemSchema>;

const adjustmentSchema = z.object({
  catalogItemId: z.string().min(1, "Selecione o produto."),
  type: z.enum(["entry", "exit", "adjustment"]),
  quantity: z.string().refine((v) => parseInt(v, 10) > 0, "Informe uma quantidade maior que zero."),
  unitCost: z.string().refine((v) => parseCurrencyToCents(v) >= 0, "Informe um custo válido."),
  reason: z.string().optional(),
});

type AdjustmentValues = z.infer<typeof adjustmentSchema>;

export default function EstoquePage() {
  const { store, revision, session } = useData();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"estoque" | "baixo" | "ajuste" | "relatorios">("estoque");
  const [message, setMessage] = useState("");
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [showProductModal, setShowProductModal] = useState(false);
  const [duplicate, setDuplicate] = useState<{ values: ItemValues; item: CatalogItem } | null>(null);
  const [replacing, setReplacing] = useState(false);
  const canDelete = session?.member.role === "owner" || session?.member.role === "manager";

  const form = useForm<ItemValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: { code: "", barcode: "", name: "", description: "", price: "", cost: "", stock: "0", minStock: "0" },
    mode: "onSubmit",
  });
  const { formState, register: registerField, reset, watch, setValue } = form;
  const { errors, isSubmitting } = formState;
  const barcode = watch("barcode");

  const adjustmentForm = useForm<AdjustmentValues>({
    resolver: zodResolver(adjustmentSchema),
    defaultValues: { catalogItemId: "", type: "entry", quantity: "1", unitCost: "0", reason: "" },
    mode: "onSubmit",
  });
  const { formState: adjFormState, register: adjRegisterField, reset: adjReset } = adjustmentForm;
  const { errors: adjErrors, isSubmitting: adjIsSubmitting } = adjFormState;

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listCatalog("product"), store.listStockMovements()]).then(([items, movs]) => {
      if (!active) return;
      setItems(items);
      setStockMovements(movs);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const lowStock = items.filter((i) => (i.stockQty || 0) <= (i.minStockQty || 0));
  const totalValue = items.reduce((sum, i) => sum + (i.priceCents || 0) * (i.stockQty || 0), 0);
  const totalItems = items.reduce((sum, i) => sum + (i.stockQty || 0), 0);

  async function save(values: ItemValues) {
    setMessage("");
    try {
      const created = await store.createCatalogItem({
        kind: "product",
        code: values.code,
        barcode: values.barcode.trim() || undefined,
        name: values.name,
        description: values.description ?? "",
        priceCents: parseCurrencyToCents(values.price),
        costCents: parseCurrencyToCents(values.cost),
        stockQty: parseQuantity(values.stock),
        minStockQty: parseQuantity(values.minStock),
        active: true,
      });
      reset({ code: "", barcode: "", name: "", description: "", price: "", cost: "", stock: "0", minStock: "0" });
      setShowProductModal(false);
      setItems((current) => [created, ...current.filter((item) => item.id !== created.id)]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível salvar o produto.");
    }
  }

  async function addItem(values: ItemValues) {
    const code = values.barcode.trim();
    const conflict = code ? items.find((item) => item.barcode === code) : undefined;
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
      setMessage(error instanceof Error ? error.message : "Não foi possível excluir o duplicado.");
    } finally {
      setReplacing(false);
    }
  }

  async function updateStock(id: string, newStock: number) {
    try {
      const item = items.find((i) => i.id === id);
      if (!item) return;
      await store.updateCatalogItem(id, {
        ...item,
        stockQty: newStock,
      });
      setItems((current) => current.map((entry) => entry.id === id ? { ...entry, stockQty: newStock } : entry));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível atualizar o estoque.");
    }
  }

  async function addStockAdjustment(values: AdjustmentValues) {
    setMessage("");
    try {
      await store.stockAdjustment({
        catalogItemId: values.catalogItemId,
        type: values.type,
        quantity: parseInt(values.quantity, 10),
        unitCostCents: parseCurrencyToCents(values.unitCost),
        reason: values.reason,
        referenceId: undefined,
        referenceType: "manual",
      });
      adjReset({ catalogItemId: "", type: "entry", quantity: "1", unitCost: "0", reason: "" });
      store.listCatalog("product").then(setItems);
      setMessage("Movimentação de estoque registrada.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível registrar a movimentação.");
    }
  }

  const lowStockItems = items.filter((i) => (i.stockQty || 0) <= (i.minStockQty || 0));

  // Cálculos para relatório de estoque
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const recentMovements = stockMovements.filter((m) => m.createdAt >= thirtyDaysAgo);

  // Mais vendidos: agrupado por produto (saídas)
  const soldByItem = stockMovements
    .filter((m) => m.type === "exit")
    .reduce((acc, m) => {
      const existing = acc.find((a) => a.catalogItemId === m.catalogItemId);
      if (existing) existing.quantity += m.quantity;
      else acc.push({ catalogItemId: m.catalogItemId, quantity: m.quantity });
      return acc;
    }, [] as { catalogItemId: string; quantity: number }[]);

    const topSold = soldByItem
    .map((s) => {
      const item = items.find((i) => i.id === s.catalogItemId);
      if (!item) return null;
      return {
        item,
        quantity: s.quantity,
        revenue: s.quantity * item.priceCents,
        profit: s.quantity * (item.priceCents - (item.costCents || 0)),
      };
    })
    .filter((s): s is { item: CatalogItem; quantity: number; revenue: number; profit: number } => s !== null)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10);

  // Mais lucrativos: por margem total
  const topProfitable = [...topSold]
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 10);

  // Parados: produtos sem movimento nos últimos 30 dias
  const movedItemIds = new Set(recentMovements.map((m) => m.catalogItemId));
  const stagnantItems = items.filter((i) => !movedItemIds.has(i.id) && (i.stockQty || 0) > 0);

  return (
    <>
      <PageHeader
        eyebrow="Cadastros"
        title="Estoque"
        description="Controle de produtos, estoque mínimo, alertas de reposição e movimentações."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setActiveTab("estoque")}>
              Produtos
            </Button>
            <Button variant="outline" onClick={() => setActiveTab("ajuste")}>
              <TruckIcon className="h-4 w-4 mr-1" /> Movimentação
            </Button>
            <Button variant="primary" onClick={() => setShowProductModal(true)}>
              Novo Produto
            </Button>
          </div>
        }
      />

      {message && (
        <p role="status" className="mb-4 rounded-md border border-success bg-success-surface px-3 py-2 text-sm text-success">
          {message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Card className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Total de Produtos</p>
              <p className="text-xl font-bold text-text">{items.length}</p>
            </div>
            <Package className="w-8 h-8 text-accent" />
          </div>
        </Card>
        <Card className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Total em Estoque</p>
              <p className="text-xl font-bold text-text">{totalItems}</p>
            </div>
            <Warehouse className="w-8 h-8 text-accent" />
          </div>
        </Card>
        <Card className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Valor Total em Estoque</p>
              <p className="text-xl font-bold text-text">{formatCents(totalValue)}</p>
            </div>
            <Package className="w-8 h-8 text-accent" />
          </div>
        </Card>
        <Card className="grid gap-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Baixo Estoque</p>
              <p className="text-xl font-bold text-danger">{lowStockItems.length}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-warning" />
          </div>
        </Card>
      </div>

      {activeTab === "estoque" && (
        <>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "estoque" | "baixo" | "ajuste" | "relatorios")} items={[
            { id: "estoque", label: "Produtos em Estoque" },
            { id: "baixo", label: "Baixo Estoque" },
            { id: "ajuste", label: "Movimentação" },
            { id: "relatorios", label: "Relatórios" },
          ]} className="mb-6" />

          <div className="w-full min-w-0 overflow-hidden rounded-xl border border-card-border bg-card shadow-card">
            {items.length === 0 ? (
              <div className="px-6 py-12 text-center"><EmptyState title="Nenhum produto cadastrado" description="Cadastre o primeiro produto para controlar o estoque." /></div>
            ) : (
              <>
                <div className="grid gap-3 p-3 md:hidden">
                  {items.map((item) => {
                    const isLowStock = (item.stockQty || 0) <= (item.minStockQty || 0);
                    const isBelowMin = (item.stockQty || 0) < (item.minStockQty || 0);
                    return (
                      <article key={item.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">{item.code}</p><p className="font-semibold text-text">{item.name}</p><p className="text-xs text-text-muted">{item.description || "-"}</p></div>
                          <Badge tone={isLowStock ? "danger" : "success"} label={isLowStock ? "Baixo Estoque" : "OK"}>{isLowStock ? "Baixo Estoque" : "OK"}</Badge>
                        </div>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                          <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Preço/Custo</dt><dd className="text-text">{formatCents(item.priceCents)} / {formatCents(item.costCents || 0)}</dd></div>
                          <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Estoque / Mín.</dt><dd className={cn(isBelowMin ? "font-semibold text-danger" : "text-text")}>{item.stockQty || 0} / {item.minStockQty || 0}</dd></div>
                        </dl>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" className="flex-1" onClick={() => document.getElementById(`edit-item-${item.id}`)?.classList.remove("hidden")}><MoreHorizontal className="w-3 h-3" /></Button>
                          <Button variant="ghost" size="sm" className="flex-1" onClick={() => updateStock(item.id, (item.stockQty || 0) + 1)}><Plus className="w-3 h-3" /></Button>
                          <Button variant="ghost" size="sm" className="flex-1" onClick={() => updateStock(item.id, Math.max(0, (item.stockQty || 0) - 1))} disabled={item.stockQty === 0}><Minus className="w-3 h-3" /></Button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <caption className="sr-only">Produtos em estoque</caption>
                    <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                      <tr>
                        <th scope="col" className="px-6 py-4">Código</th><th scope="col" className="px-6 py-4">Nome</th><th scope="col" className="px-6 py-4">Categoria</th><th scope="col" className="px-6 py-4 text-right">Preço Venda</th><th scope="col" className="px-6 py-4 text-right">Custo</th><th scope="col" className="px-6 py-4 text-right">Estoque</th><th scope="col" className="px-6 py-4 text-right">Min. Estoque</th><th scope="col" className="px-6 py-4 text-right">Status</th><th scope="col" className="px-6 py-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y border-border/50">
                      {items.map((item) => {
                        const isLowStock = (item.stockQty || 0) <= (item.minStockQty || 0);
                        const isBelowMin = (item.stockQty || 0) < (item.minStockQty || 0);
                        return (
                          <tr key={item.id} className="hover:bg-surface-muted transition-colors duration-200">
                            <td className="px-6 py-4 font-semibold text-text-muted">{item.code}</td>
                            <td className="px-6 py-4 text-sm text-text">{item.name}</td>
                            <td className="px-6 py-4 text-sm text-text-muted">{item.description || "-"}</td>
                            <td className="px-6 py-4 text-right text-sm font-semibold text-text">{formatCents(item.priceCents)}</td>
                            <td className="px-6 py-4 text-right text-sm text-text-muted">{formatCents(item.costCents || 0)}</td>
                            <td className={cn("px-6 py-4 text-right text-sm font-semibold", isBelowMin ? "text-danger" : "text-text")}>{item.stockQty || 0}</td>
                            <td className={cn("px-6 py-4 text-right text-sm", isBelowMin ? "font-semibold text-danger" : "text-text-muted")}>{item.minStockQty || 0}</td>
                            <td className="px-6 py-4 text-right"><Badge tone={isLowStock ? "danger" : "success"} label={isLowStock ? "Baixo Estoque" : "OK"}>{isLowStock ? "Baixo Estoque" : "OK"}</Badge></td>
                            <td className="px-6 py-4 text-right"><div className="flex items-center gap-2"><Button variant="ghost" size="sm" onClick={() => document.getElementById(`edit-item-${item.id}`)?.classList.remove("hidden")}><MoreHorizontal className="w-3 h-3" /></Button><Button variant="ghost" size="sm" onClick={() => updateStock(item.id, (item.stockQty || 0) + 1)}><Plus className="w-3 h-3" /></Button><Button variant="ghost" size="sm" onClick={() => updateStock(item.id, Math.max(0, (item.stockQty || 0) - 1))} disabled={item.stockQty === 0}><Minus className="w-3 h-3" /></Button></div></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {activeTab === "baixo" && (
        <Card>
          <h2 className="text-sm font-semibold text-text mb-4">Baixo Estoque</h2>
          <p className="text-xs text-text-muted mb-4">Produtos com estoque igual ou abaixo do mínimo.</p>
          {lowStockItems.length === 0 ? (
            <EmptyState title="Sem alertas" description="Todos os produtos estão acima do estoque mínimo." />
          ) : (
            <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-card">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                  <tr>
                    <th scope="col" className="px-6 py-3">Código</th>
                    <th scope="col" className="px-6 py-3">Nome</th>
                    <th scope="col" className="px-6 py-3 text-right">Estoque</th>
                    <th scope="col" className="px-6 py-3 text-right">Mínimo</th>
                    <th scope="col" className="px-6 py-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-border/50">
                  {lowStockItems.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-muted">
                      <td className="px-6 py-3 font-semibold text-text-muted">{item.code}</td>
                      <td className="px-6 py-3 text-sm text-text">{item.name}</td>
                      <td className="px-6 py-3 text-right text-sm font-semibold text-danger">{item.stockQty || 0}</td>
                      <td className="px-6 py-3 text-right text-sm text-text-muted">{item.minStockQty || 0}</td>
                      <td className="px-6 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => updateStock(item.id, (item.minStockQty || 0) + 10)}>
                          Repor Estoque
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {activeTab === "ajuste" && (
        <Card>
          <h2 className="text-sm font-semibold text-text mb-4">Movimentação de Estoque</h2>
          <p className="text-xs text-text-muted mb-4">Registre entradas, saídas e ajustes de estoque manualmente.</p>
          <form onSubmit={adjustmentForm.handleSubmit(addStockAdjustment)} noValidate className="grid gap-4 sm:grid-cols-3">
            <SelectField label="Produto" error={adjErrors.catalogItemId?.message} {...adjRegisterField("catalogItemId")} required>
              <option value="">Selecione o produto</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </SelectField>
            <SelectField label="Tipo" error={adjErrors.type?.message} {...adjRegisterField("type")} required>
              <option value="entry">Entrada</option>
              <option value="exit">Saída</option>
              <option value="adjustment">Ajuste</option>
            </SelectField>
            <InputField label="Quantidade" type="number" error={adjErrors.quantity?.message} {...adjRegisterField("quantity")} required />
            <InputField label="Custo Unit. (R$)" type="number" error={adjErrors.unitCost?.message} {...adjRegisterField("unitCost")} required />
            <InputField label="Motivo / Observação" {...adjRegisterField("reason")} className="sm:col-span-2" />
            <div className="flex items-end gap-3 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => adjReset({ catalogItemId: "", type: "entry", quantity: "1", unitCost: "0", reason: "" })}>
                Cancelar
              </Button>
              <Button type="submit" loading={adjIsSubmitting} className="w-full">Registrar Movimentação</Button>
            </div>
          </form>
        </Card>
      )}

      {activeTab === "relatorios" && (
        <Card>
          <h2 className="text-sm font-semibold text-text mb-4">Relatórios de Estoque</h2>
          <p className="text-xs text-text-muted mb-4">Análise dos últimos 30 dias com base nas movimentações de estoque.</p>
          <div className="grid gap-4">
            {/* Mais Vendidos */}
            <Card>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-subtle mb-4">Produtos Mais Vendidos</h3>
              {topSold.length === 0 ? (
                <div className="p-4 text-center text-text-muted">Sem vendas no período.</div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                    <tr>
                      <th scope="col" className="px-6 py-3">Produto</th>
                      <th scope="col" className="px-6 py-3 text-right">Qtde Vendida</th>
                      <th scope="col" className="px-6 py-3 text-right">Receita</th>
                      <th scope="col" className="px-6 py-3 text-right">Lucro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-border/50">
                    {topSold.map((s) => (
                      <tr key={s.item.id} className="hover:bg-surface-muted">
                        <td className="px-6 py-3 text-sm text-text">{s.item.name}</td>
                        <td className="px-6 py-3 text-right text-sm font-semibold text-text-muted">{s.quantity}</td>
                        <td className="px-6 py-3 text-right text-sm font-semibold text-text">{formatCents(s.revenue)}</td>
                        <td className="px-6 py-3 text-right text-sm font-semibold text-success">{formatCents(s.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            {/* Mais Lucrativos */}
            <Card>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-subtle mb-4">Produtos Mais Lucrativos</h3>
              {topProfitable.length === 0 ? (
                <div className="p-4 text-center text-text-muted">Sem vendas no período.</div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                    <tr>
                      <th scope="col" className="px-6 py-3">Produto</th>
                      <th scope="col" className="px-6 py-3 text-right">Qtde Vendida</th>
                      <th scope="col" className="px-6 py-3 text-right">Lucro Unitário</th>
                      <th scope="col" className="px-6 py-3 text-right">Lucro Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-border/50">
                    {topProfitable.map((s) => (
                      <tr key={s.item.id} className="hover:bg-surface-muted">
                        <td className="px-6 py-3 text-sm text-text">{s.item.name}</td>
                        <td className="px-6 py-3 text-right text-sm font-semibold text-text-muted">{s.quantity}</td>
                        <td className="px-6 py-3 text-right text-sm text-text-muted">{formatCents((s.item.priceCents || 0) - (s.item.costCents || 0))}</td>
                        <td className="px-6 py-3 text-right font-semibold text-success">{formatCents(s.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>

            {/* Parados */}
            <Card>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-text-subtle mb-4">Produtos Parados</h3>
              <p className="text-xs text-text-muted mb-2">Produtos sem movimento nos últimos 30 dias.</p>
              {stagnantItems.length === 0 ? (
                <div className="p-4 text-center text-text-muted">Nenhum produto parado no período.</div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                    <tr>
                      <th scope="col" className="px-6 py-3">Produto</th>
                      <th scope="col" className="px-6 py-3 text-right">Estoque</th>
                      <th scope="col" className="px-6 py-3 text-right">Valor Parado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-border/50">
                    {stagnantItems.map((item) => (
                      <tr key={item.id} className="hover:bg-surface-muted">
                        <td className="px-6 py-3 text-sm text-text">{item.name}</td>
                        <td className="px-6 py-3 text-right text-sm font-semibold text-text-muted">{item.stockQty || 0}</td>
                        <td className="px-6 py-3 text-right font-semibold text-danger">{formatCents((item.stockQty || 0) * (item.priceCents || 0))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        </Card>
      )}

      {showProductModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialog-title"
          aria-describedby="dialog-description"
          className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4"
        >
          <div className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-lg bg-surface shadow-pop border border-card-border p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="grid gap-1">
                <h2 id="dialog-title" className="text-lg font-bold text-text">Novo Produto</h2>
                <p id="dialog-description" className="text-sm text-text-muted">Cadastre um novo produto para controle de estoque.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowProductModal(false)}>
                Fechar
              </Button>
            </div>
            <form onSubmit={form.handleSubmit(addItem)} noValidate className="space-y-4">
              <InputField label="Código" error={errors.code?.message} {...registerField("code")} />
              <BarcodeField
                id="stock-product-barcode"
                value={barcode}
                onChange={(value) => setValue("barcode", value)}
                error={errors.barcode?.message}
              />
              <InputField label="Nome" error={errors.name?.message} {...registerField("name")} />
              <TextareaField label="Descrição" fieldClassName="sm:col-span-2" {...registerField("description")} />
              <div className="grid gap-4 sm:grid-cols-2">
                <InputField label="Preço de Compra (R$)" error={errors.cost?.message} {...registerField("cost")} />
                <InputField label="Preço de Venda (R$)" error={errors.price?.message} {...registerField("price")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <InputField label="Estoque Atual" error={errors.stock?.message} {...registerField("stock")} />
                <InputField label="Estoque Mínimo" error={errors.minStock?.message} {...registerField("minStock")} />
              </div>
              <div className="flex items-end gap-3 pt-4">
                <Button type="button" variant="secondary" onClick={() => setShowProductModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={isSubmitting} className="w-full">
                  Salvar Produto
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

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
