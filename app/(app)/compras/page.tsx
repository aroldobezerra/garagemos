"use client";

import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { Truck, Plus, Search } from "lucide-react";
import { formatCents, parseCurrencyToCents } from "@/lib/format";
import type { Supplier, PurchaseOrder, PurchaseOrderItem, CatalogItem } from "@/lib/types";

export default function PedidosCompraPage() {
  const { store, revision } = useData();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"list" | "new" | "detail">("list");
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [poItems, setPoItems] = useState<PurchaseOrderItem[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listSuppliers(), store.listCatalog("product"), store.listPurchaseOrders()]).then(([sups, cat, pos]) => {
      if (!active) return;
      setSuppliers(sups);
      setCatalog(cat);
      setPurchaseOrders(pos);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  async function createPurchaseOrder(values: { supplierId: string; description: string; expectedAt: string }) {
    setMessage("");
    try {
      await store.createPurchaseOrder({
        supplierId: values.supplierId,
        description: values.description,
        expectedAt: values.expectedAt,
        notes: "",
      });
      store.listPurchaseOrders().then(setPurchaseOrders);
      setActiveTab("list");
      setMessage("Pedido de compra criado com sucesso.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível criar o pedido.");
    }
  }

  async function togglePOStatus(id: string, status: "open" | "received" | "cancelled") {
    setMessage("");
    try {
      await store.updatePurchaseOrderStatus(id, status);
      store.listPurchaseOrders().then(setPurchaseOrders);
      setSelectedPO(null);
      setPoItems([]);
      setMessage(`Pedido ${status === "received" ? "recebido" : status === "cancelled" ? "cancelado" : "reativado"} com sucesso.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível alterar o pedido.");
    }
  }

  async function addItemToPO(values: { catalogItemId: string | undefined; description: string; quantity: number; unitPriceCents: number }) {
    if (!selectedPO) return;
    setMessage("");
    try {
      const totalCents = values.quantity * values.unitPriceCents;
      await store.addPurchaseOrderItem(selectedPO.id, {
        catalogItemId: values.catalogItemId,
        description: values.description,
        quantity: values.quantity,
        unitPriceCents: values.unitPriceCents,
        totalCents,
        receivedQuantity: 0,
      });
      const items = await store.listPurchaseOrderItems(selectedPO.id);
      setPoItems(items as unknown as PurchaseOrderItem[]);
      setMessage("Item adicionado ao pedido.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível adicionar o item.");
    }
  }

  async function receiveItem(itemId: string, quantity: number) {
    setMessage("");
    try {
      await store.receivePurchaseOrderItem(itemId, quantity);
      store.listPurchaseOrders().then(setPurchaseOrders);
      setMessage("Item recebido no estoque.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível receber o item.");
    }
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  const poTotalCents = (po: PurchaseOrder) => {
    return po.totalCents;
  };

  return (
    <>
      <PageHeader
        eyebrow="Estoque"
        title="Pedidos de Compra"
        description="Gerencie pedidos de compra para fornecedores."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => setActiveTab("list")}>
              Lista
            </Button>
            <Button variant="primary" onClick={() => setActiveTab("new")}>
              <Plus className="h-4 w-4 mr-1" /> Novo Pedido
            </Button>
          </div>
        }
      />

      {message && (
        <p role="status" className="mb-4 rounded-md border border-success bg-success-surface px-3 py-2 text-sm text-success">
          {message}
        </p>
      )}

      {activeTab === "list" && (
        <>
          <div className="grid gap-4 sm:grid-cols-4 mb-6">
            <Card className="grid gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Total de Pedidos</p>
              <p className="text-xl font-bold text-text">{purchaseOrders.length}</p>
            </Card>
            <Card className="grid gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Abertos</p>
              <p className="text-xl font-bold text-warning">{purchaseOrders.filter((po) => po.status === "open").length}</p>
            </Card>
            <Card className="grid gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Recebidos</p>
              <p className="text-xl font-bold text-success">{purchaseOrders.filter((po) => po.status === "received").length}</p>
            </Card>
          </div>

          <div className="w-full min-w-0 overflow-hidden rounded-xl border border-card-border bg-card shadow-card">
            {purchaseOrders.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <EmptyState title="Nenhum pedido de compra" description="Crie o primeiro pedido para comprar itens de fornecedores." />
              </div>
            ) : (
              <>
                <div className="grid gap-3 p-3 md:hidden">
                  {purchaseOrders.map((po) => {
                    const supplier = suppliers.find((s) => s.id === po.supplierId);
                    return (
                      <article key={po.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm" onClick={() => { setSelectedPO(po); setActiveTab("detail"); }}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Número</p>
                            <p className="font-semibold text-text">{po.number}</p>
                            <p className="truncate text-xs text-text-muted">{supplier?.name || "—"}</p>
                          </div>
                          <span className={`text-xs font-semibold rounded-full px-2.5 py-0.5 ${po.status === "received" ? "bg-success-surface text-success" : po.status === "cancelled" ? "bg-danger-surface text-danger" : "bg-warning-surface text-warning"}`}>
                            {po.status === "received" ? "Recebido" : po.status === "cancelled" ? "Cancelado" : "Aberto"}
                          </span>
                        </div>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                          <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Valor</dt><dd className="font-semibold text-text">{formatCents(po.totalCents)}</dd></div>
                          <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Criado em</dt><dd className="text-text-muted">{formatDate(po.createdAt)}</dd></div>
                        </dl>
                        <Button variant="ghost" size="sm" className="w-full" onClick={(e) => { e.stopPropagation(); setSelectedPO(po); setActiveTab("detail"); }}>Ver pedido</Button>
                      </article>
                    );
                  })}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <caption className="sr-only">Pedidos de compra</caption>
                    <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                      <tr>
                        <th scope="col" className="px-6 py-4">Número</th>
                        <th scope="col" className="px-6 py-4">Fornecedor</th>
                        <th scope="col" className="px-6 py-4 text-right">Valor</th>
                        <th scope="col" className="px-6 py-4">Status</th>
                        <th scope="col" className="px-6 py-4">Criado em</th>
                        <th scope="col" className="px-6 py-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y border-border/50">
                      {purchaseOrders.map((po) => {
                        const supplier = suppliers.find((s) => s.id === po.supplierId);
                        return (
                          <tr key={po.id} className="hover:bg-surface-muted transition-colors duration-200 cursor-pointer" onClick={() => { setSelectedPO(po); setActiveTab("detail"); }}>
                            <td className="px-6 py-4 font-semibold text-text">{po.number}</td>
                            <td className="px-6 py-4 text-sm text-text-muted">{supplier?.name || "—"}</td>
                            <td className="px-6 py-4 text-right font-semibold text-text">{formatCents(po.totalCents)}</td>
                            <td className="px-6 py-4 text-right">
                              <span className={`text-xs font-semibold rounded-full px-2.5 py-0.5 ${po.status === "received" ? "bg-success-surface text-success" : po.status === "cancelled" ? "bg-danger-surface text-danger" : "bg-warning-surface text-warning"}`}>
                                {po.status === "received" ? "Recebido" : po.status === "cancelled" ? "Cancelado" : "Aberto"}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-text-muted">{formatDate(po.createdAt)}</td>
                            <td className="px-6 py-4 text-right">
                              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedPO(po); setActiveTab("detail"); }}>Ver</Button>
                            </td>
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

      {activeTab === "new" && (
        <Card>
          <h2 className="text-sm font-semibold text-text mb-4">Novo Pedido de Compra</h2>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            createPurchaseOrder({
              supplierId: formData.get("supplierId") as string,
              description: formData.get("description") as string,
              expectedAt: formData.get("expectedAt") as string,
            });
          }}>
            <SelectField label="Fornecedor" name="supplierId" required>
              <option value="">Selecione o fornecedor</option>
              {suppliers.filter((s) => s.active).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </SelectField>
            <InputField label="Descrição" name="description" className="sm:col-span-2" />
            <InputField label="Previsão de Entrega" type="date" name="expectedAt" />
            <div className="flex items-end gap-3 sm:col-span-2">
              <Button type="button" variant="secondary" onClick={() => setActiveTab("list")}>
                Cancelar
              </Button>
              <Button type="submit" className="w-full">Criar Pedido</Button>
            </div>
          </form>
        </Card>
      )}

      {activeTab === "detail" && selectedPO && (
        <>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-semibold text-text">Pedido #{selectedPO.number}</h2>
              <p className="text-sm text-text-muted">{selectedPO.supplierId} - {formatDate(selectedPO.createdAt)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setActiveTab("list")}>
                Voltar
              </Button>
              <Button variant={selectedPO.status === "open" ? "primary" : "secondary"} onClick={() => togglePOStatus(selectedPO.id, "open")} disabled={selectedPO.status !== "open"}>
                Reabrir
              </Button>
              <Button variant="secondary" onClick={() => togglePOStatus(selectedPO.id, "received")} disabled={selectedPO.status !== "open"}>
                Receber Pedido
              </Button>
              <Button variant={selectedPO.status === "cancelled" ? "secondary" : "danger"} onClick={() => togglePOStatus(selectedPO.id, "cancelled")} disabled={selectedPO.status === "cancelled"}>
                Cancelar
              </Button>
            </div>
          </div>

          <div className="grid gap-6">
            <div className="lg:col-span-2">
              <Card>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-subtle mb-4">Itens do Pedido</h3>
                <form className="grid gap-4 sm:grid-cols-4 mb-6" onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  addItemToPO({
                    catalogItemId: formData.get("catalogItemId") as string,
                    description: formData.get("description") as string,
                    quantity: parseInt(formData.get("quantity") as string, 10) || 1,
                    unitPriceCents: parseCurrencyToCents(formData.get("unitPriceCents") as string),
                  });
                }}>
                  <SelectField label="Produto" name="catalogItemId">
                    <option value="">Selecione o produto</option>
                    {catalog.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </SelectField>
                  <InputField label="Descrição" name="description" required />
                  <InputField label="Qtd" type="number" name="quantity" defaultValue="1" />
                  <InputField label="Preço Unit." type="number" name="unitPriceCents" />
                  <Button type="submit" className="w-full sm:col-span-2">Adicionar Item</Button>
                </form>

                <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-card">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                      <tr>
                        <th scope="col" className="px-6 py-3">Descrição</th>
                        <th scope="col" className="px-6 py-3 text-right">Qtd</th>
                        <th scope="col" className="px-6 py-3 text-right">Unitário</th>
                        <th scope="col" className="px-6 py-3 text-right">Total</th>
                        <th scope="col" className="px-6 py-3 text-right">Recebido</th>
                        <th scope="col" className="px-6 py-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y border-border/50">
                      {poItems.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-text-muted">Nenhum item adicionado.</td>
                        </tr>
                      ) : (
                        poItems.map((item) => (
                          <tr key={item.id} className="hover:bg-surface-muted">
                            <td className="px-6 py-3 text-sm text-text">{item.description}</td>
                            <td className="px-6 py-3 text-right text-sm text-text-muted">{item.quantity}</td>
                            <td className="px-6 py-3 text-right text-sm text-text-muted">{formatCents(item.unitPriceCents)}</td>
                            <td className="px-6 py-3 text-right font-semibold text-text">{formatCents(item.totalCents)}</td>
                            <td className="px-6 py-3 text-right text-sm">{item.receivedQuantity} / {item.quantity}</td>
                            <td className="px-6 py-3 text-right">
                              <div className="flex items-center gap-2">
                                <InputField label="Receber" type="number" name="receiveQty" min="0" max={item.quantity - item.receivedQuantity} placeholder="0" />
                                <Button variant="ghost" size="sm" onClick={() => receiveItem(item.id, item.receivedQuantity + 1)} disabled={item.receivedQuantity >= item.quantity}>
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-surface-muted">
                        <td colSpan={3} className="px-6 py-3 text-right font-bold text-text">Total</td>
                        <td className="px-6 py-3 text-right font-bold text-text">{formatCents(selectedPO.totalCents)}</td>
                        <td colSpan={2} className="px-6 py-3"></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            </div>
            <div className="lg:col-span-1">
              <Card>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-subtle mb-4">Resumo</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-text-muted">Fornecedor</span>
                    <span className="text-sm font-semibold text-text">{suppliers.find((s) => s.id === selectedPO.supplierId)?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-text-muted">Status</span>
                    <span className={`text-xs font-semibold rounded-full px-2.5 py-0.5 ${selectedPO.status === "received" ? "bg-success-surface text-success" : selectedPO.status === "cancelled" ? "bg-danger-surface text-danger" : "bg-warning-surface text-warning"}`}>
                      {selectedPO.status === "received" ? "Recebido" : selectedPO.status === "cancelled" ? "Cancelado" : "Aberto"}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-border">
                    <span className="text-sm font-semibold text-text">Total</span>
                    <span className="text-sm font-bold text-accent">{formatCents(selectedPO.totalCents)}</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}