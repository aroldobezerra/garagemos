"use client";

import { useEffect, useState } from "react";
import { useData } from "@/components/data-provider";
import { BarcodeField } from "@/components/barcode-field";
import { Button } from "@/components/ui/button";
import { InputField, SelectField } from "@/components/ui/field";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { findProductByBarcode } from "@/lib/barcode";
import { formatCents, parseCurrencyToCents } from "@/lib/format";
import { Plus, ShoppingCart, CreditCard, Wallet, Clock, User, Truck } from "lucide-react";
import type { CatalogItem, Client, ServiceOrderInput, Vehicle } from "@/lib/types";

const PAYMENT_METHODS = [
  { value: "Dinheiro", label: "Dinheiro" },
  { value: "PIX", label: "PIX" },
  { value: "Cartão de Crédito", label: "Cartão de Crédito" },
  { value: "Cartão de Débito", label: "Cartão de Débito" },
] as const;

interface SaleItem {
  catalogItemId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
}

export default function BalcaoPage() {
  const { store, revision, session } = useData();
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [selectedCatalogId, setSelectedCatalogId] = useState("");
  const [itemQuantity, setItemQuantity] = useState("1");
  const [paymentMethod, setPaymentMethod] = useState("Dinheiro");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [barcodeValue, setBarcodeValue] = useState("");
  const [barcodeFeedback, setBarcodeFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([store.listClients(), store.listVehicles(), store.listCatalog("product"), store.listCatalog("service")]).then(([c, v, products, services]) => {
      if (!active) return;
      setClients(c);
      setVehicles(v);
      setCatalog([...products, ...services]);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const clientVehicles = vehicles.filter((v) => v.clientId === selectedClientId);
  const subtotal = saleItems.reduce((sum, item) => sum + item.totalCents, 0);

  function addCatalogItemToSale(item: CatalogItem, quantity = 1) {
    const qty = quantity > 0 ? quantity : 1;
    const unitPriceCents = item.priceCents || 0;
    setSaleItems((current) => [
      ...current,
      { catalogItemId: item.id, name: item.name, quantity: qty, unitPriceCents, totalCents: unitPriceCents * qty },
    ]);
  }

  async function addItemToSale() {
    const item = catalog.find((c) => c.id === selectedCatalogId);
    if (!item) return;
    const qty = parseInt(itemQuantity, 10) || 1;
    addCatalogItemToSale(item, qty);
    setSelectedCatalogId("");
    setItemQuantity("1");
  }

  function handleBarcodeScan(code: string) {
    const item = findProductByBarcode(catalog, code);
    if (!item) {
      setBarcodeFeedback({ tone: "danger", text: `Nenhum produto ativo com o código "${code}".` });
      return;
    }

    addCatalogItemToSale(item);
    setBarcodeValue("");
    setBarcodeFeedback({ tone: "success", text: `Item adicionado: ${item.name}.` });
  }

  function removeItem(index: number) {
    setSaleItems(saleItems.filter((_, i) => i !== index));
  }

  async function finalizeSale() {
    if (saleItems.length === 0) return;
    if (!selectedClientId) return;
    if (!selectedVehicleId) return;

    setSubmitting(true);
    try {
      const orderInput: ServiceOrderInput = {
        clientId: selectedClientId,
        vehicleId: selectedVehicleId,
        situation: "balcao",
        location: "balcao",
        km: "",
        entryAt: new Date().toISOString(),
        forecastAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        tow: false,
        reservice: false,
        internalNotes: "Venda de balcão",
        customerDescription: saleItems.map((i) => `${i.name} x${i.quantity}`).join(", "),
        responsibleId: session?.member.id ?? "",
      } as ServiceOrderInput;

      const order = await store.createServiceOrder(orderInput);

      // Add budget items for each sale item
      for (const item of saleItems) {
        const budgetItem = await store.addBudgetItem(order.id, {
          quantity: item.quantity,
          description: item.name,
          responsible: "balcao",
          sector: "balcao",
          unitPriceCents: item.unitPriceCents,
        });
        await store.setItemApproval(order.id, budgetItem.id, "approved");
      }

      // Record cash movement
      await store.addCashMovement({
        type: "sale",
        description: `Venda balcão - ${order.number}`,
        amountCents: subtotal,
        paymentMethod,
        reference: order.id,
        notes: `Cliente: ${selectedClientId}, Veículo: ${selectedVehicleId}`,
      });

      setSaleItems([]);
      setSelectedClientId("");
      setSelectedVehicleId("");
      setPaymentMethod("Dinheiro");
      setBarcodeValue("");
      setBarcodeFeedback(null);
      setSubmitting(false);
    } catch (error) {
      setSubmitting(false);
      // Error already handled by store
    }
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  return (
    <>
      <PageHeader
        eyebrow="Financeiro"
        title="Balcão / PDV"
        description="Venda rápida de produtos e serviços no ponto de venda."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => window.location.assign("/financeiro/caixa")}>
              Caixa
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Venda form */}
        <Card className="col-span-full md:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Nova Venda</h2>
            <span className="text-xs font-semibold text-success">{formatCents(subtotal)}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <BarcodeField
                id="balcao-barcode"
                value={barcodeValue}
                onChange={(value) => {
                  setBarcodeValue(value);
                  setBarcodeFeedback(null);
                }}
                onScan={handleBarcodeScan}
                advanceFocus={false}
                hint="Leia com a pistola ou digite e pressione Enter para adicionar."
              />
              {barcodeFeedback && (
                <p
                  role="status"
                  className={`mt-1 text-xs ${barcodeFeedback.tone === "danger" ? "text-danger" : "text-success"}`}
                >
                  {barcodeFeedback.text}
                </p>
              )}
            </div>
            <SelectField label="Cliente" error={!selectedClientId ? "Selecione um cliente" : undefined} onChange={(e) => setSelectedClientId(e.target.value)}>
              <option value="">Selecione o cliente</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </SelectField>
            <SelectField label="Veículo" disabled={!selectedClientId} error={!selectedVehicleId ? "Selecione o veículo" : undefined} onChange={(e) => setSelectedVehicleId(e.target.value)}>
              <option value="">Selecione o veículo</option>
              {clientVehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>{vehicle.plate} - {vehicle.brand} {vehicle.model}</option>
              ))}
            </SelectField>
            <SelectField label="Produto / Serviço" error={!selectedCatalogId ? "Selecione o item" : undefined} onChange={(e) => setSelectedCatalogId(e.target.value)}>
              <option value="">Selecione do catálogo</option>
              {catalog.map((item) => (
                <option key={item.id} value={item.id}>{item.name} - {formatCents(item.priceCents)}</option>
              ))}
            </SelectField>
            <InputField label="Qtd" type="number" value={itemQuantity} onChange={(e) => setItemQuantity(e.target.value)} />
            <div className="flex items-end">
              <Button onClick={addItemToSale} className="w-full">
                <Plus className="h-4 w-4 mr-1" /> Adicionar
              </Button>
            </div>
          </div>

          <div className="mt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-subtle mb-2">Itens da venda</h3>
            {saleItems.length === 0 ? (
              <div className="text-center py-8 text-text-muted">Nenhum item adicionado.</div>
            ) : (
              <>
                <div className="grid gap-3 md:hidden">
                  {saleItems.map((item, index) => (
                    <article key={index} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Item</p><p className="font-medium text-text">{item.name}</p></div>
                        <p className="font-semibold text-text">{formatCents(item.totalCents)}</p>
                      </div>
                      <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Qtd / Unit.</dt><dd className="text-text-muted">{item.quantity} x {formatCents(item.unitPriceCents)}</dd></div></dl>
                      <Button variant="ghost" size="sm" className="w-full" onClick={() => removeItem(index)}>Remover</Button>
                    </article>
                  ))}
                </div>
                <div className="hidden overflow-x-auto rounded-lg border border-card-border bg-card shadow-card min-w-0 md:block">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="bg-surface-muted text-xs uppercase tracking-wider text-text-subtle">
                      <tr><th scope="col" className="px-6 py-3">Item</th><th scope="col" className="px-6 py-3 text-right">Qtd</th><th scope="col" className="px-6 py-3 text-right">Unitário</th><th scope="col" className="px-6 py-3 text-right">Total</th><th scope="col" className="px-6 py-3 text-right">Ação</th></tr>
                    </thead>
                    <tbody className="divide-y border-border/50">
                      {saleItems.map((item, index) => (
                        <tr key={index} className="hover:bg-surface-muted">
                          <td className="px-6 py-3 text-sm text-text">{item.name}</td>
                          <td className="px-6 py-3 text-right text-sm font-semibold text-text-muted">{item.quantity}</td>
                          <td className="px-6 py-3 text-right text-sm text-text-muted">{formatCents(item.unitPriceCents)}</td>
                          <td className="px-6 py-3 text-right font-semibold text-text">{formatCents(item.totalCents)}</td>
                          <td className="px-6 py-3 text-right"><Button variant="ghost" size="sm" onClick={() => removeItem(index)}>Remover</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <SelectField label="Forma de pagamento" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.value} value={pm.value}>{pm.label}</option>
              ))}
            </SelectField>
            <Button onClick={finalizeSale} loading={submitting} disabled={saleItems.length === 0 || !selectedClientId || !selectedVehicleId} className="w-full bg-accent text-on-accent">
              <ShoppingCart className="h-4 w-4 mr-1" /> Finalizar Venda
            </Button>
          </div>
        </Card>

        {/* Quick actions */}
        <Card>
          <div className="grid gap-3">
            <Button variant="outline" onClick={() => window.location.assign("/clientes/novo")} className="w-full">
              <User className="h-4 w-4 mr-2" /> Novo Cliente
            </Button>
            <Button variant="outline" onClick={() => window.location.assign("/veiculos/novo")} className="w-full">
              <Truck className="h-4 w-4 mr-2" /> Novo Veículo
            </Button>
            <Button variant="outline" onClick={() => window.location.assign("/catalogo/produtos")} className="w-full">
              <ShoppingCart className="h-4 w-4 mr-2" /> Catálogo Produtos
            </Button>
            <Button variant="outline" onClick={() => window.location.assign("/catalogo/servicos")} className="w-full">
              <CreditCard className="h-4 w-4 mr-2" /> Catálogo Serviços
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
