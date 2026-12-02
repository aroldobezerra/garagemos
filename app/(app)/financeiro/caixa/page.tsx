"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useData } from "@/components/data-provider";
import { BarcodeField } from "@/components/barcode-field";
import { Button } from "@/components/ui/button";
import { InputField, SelectField, TextareaField } from "@/components/ui/field";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Combobox } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import { Card, EmptyState, PageHeader, Skeleton, Tabs } from "@/components/ui/layout";
import { findProductByBarcode } from "@/lib/barcode";
import { formatCents, formatDateTime, parseCurrencyToCents, parseQuantity } from "@/lib/format";
import { cashMovementLabel, isCashInflow, isCashOutflow } from "@/lib/cash-movements";
import { Plus, MoreHorizontal, Printer, X, Trash2 } from "lucide-react";
import { PaymentModal } from "@/components/ui/payment-modal";
import type { ReceiptItem, ReceiptPayment } from "@/components/ui/receipt";
import { Receipt, printReceipt } from "@/components/ui/receipt";
import type {
  CashRegister,
  CashMovement,
  CatalogItem,
  Client,
  Payment,
  Sale,
  SaleItemInput,
  SaleItemKind,
  ServiceOrder,
  Vehicle,
} from "@/lib/types";

const MOVEMENT_TYPES = [
  { value: "receita", label: "Receita" },
  { value: "despesa", label: "Despesa" },
  { value: "sangria", label: "Sangria" },
  { value: "suprimento", label: "Suprimento" },
] as const;

type MovementFilter = "all" | "in" | "out";

const movementSchema = z.object({
  type: z.enum(["receita", "despesa", "sangria", "suprimento"]),
  description: z.string().min(2, "Descreva a movimentação."),
  amount: z.string().refine((v) => parseCurrencyToCents(v) > 0, "Informe um valor maior que zero."),
  reference: z.string().optional(),
  notes: z.string().optional(),
});

type MovementValues = z.infer<typeof movementSchema>;

const movementDefaults: MovementValues = {
  type: "receita",
  description: "",
  amount: "",
  reference: "",
  notes: "",
};

type DraftItem = {
  key: string;
  kind: SaleItemKind;
  catalogId: string;
  description: string;
  quantity: string;
  unitPrice: string;
};

type ReceiptData = {
  receiptNumber: string;
  saleNumber?: string;
  serviceOrderNumber?: string;
  clientName?: string;
  clientDocument?: string;
  vehiclePlate?: string;
  items: ReceiptItem[];
  payments: ReceiptPayment[];
  totalCents: number;
};

function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function draftItemTotal(item: DraftItem): number {
  const quantity = parseQuantity(item.quantity);
  const unitPriceCents = parseCurrencyToCents(item.unitPrice);
  return Math.round(quantity * unitPriceCents);
}

function newDraftItem(): DraftItem {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "product",
    catalogId: "",
    description: "",
    quantity: "1",
    unitPrice: "",
  };
}

export default function CaixaPage() {
  const { store, session, revision } = useData();
  const [register, setRegister] = useState<CashRegister | null>(null);
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [clientId, setClientId] = useState("");
  const [serviceOrderId, setServiceOrderId] = useState("");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [pendingItems, setPendingItems] = useState<ReceiptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [formOpeningAmount, setFormOpeningAmount] = useState("");
  const [formOpeningNotes, setFormOpeningNotes] = useState("");
  const [closingAmount, setClosingAmount] = useState("");
  const [closingNotes, setClosingNotes] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [receiptOrigin, setReceiptOrigin] = useState<"sale" | "history">("sale");
  const [sales, setSales] = useState<Sale[]>([]);
  const [movementFilter, setMovementFilter] = useState<MovementFilter>("all");
  const [detailMovement, setDetailMovement] = useState<CashMovement | null>(null);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [autoFilledOs, setAutoFilledOs] = useState<string | null>(null);
  const [barcodeValue, setBarcodeValue] = useState("");
  const [barcodeFeedback, setBarcodeFeedback] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const osFillRequest = useRef(0);

  useEffect(() => {
    if (!confirmCloseOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConfirmCloseOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmCloseOpen]);

  const form = useForm<MovementValues>({
    resolver: zodResolver(movementSchema),
    defaultValues: movementDefaults,
    mode: "onSubmit",
  });
  const { register: registerField, reset, setValue, control } = form;
  const { errors, isSubmitting } = form.formState;
  const [watchedAmount, watchedDescription, watchedType] = useWatch({
    control,
    name: ["amount", "description", "type"],
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      store.getCashRegister(),
      store.listCashMovements(),
      store.listClients(),
      store.listServiceOrders(),
      store.listVehicles(),
      store.listCatalog("product"),
      store.listCatalog("service"),
      store.listSales(),
    ]).then(([reg, movs, cls, orders, vehs, products, services, allSales]) => {
      if (!active) return;
      setRegister(reg);
      setMovements(movs);
      setClients(cls);
      setServiceOrders(orders);
      setVehicles(vehs);
      setCatalog([...products, ...services]);
      setSales(allSales);
      setLoading(false);
    });
    return () => { active = false; };
  }, [store, revision]);

  const isOpen = register?.status === "open";
  const openingAmount = register?.openingAmountCents ?? 0;
  const totalIn = movements
    .filter((m) => isCashInflow(m.type))
    .reduce((sum, m) => sum + m.amountCents, 0);
  const totalOut = movements
    .filter((m) => isCashOutflow(m.type))
    .reduce((sum, m) => sum + m.amountCents, 0);
  const currentBalance = openingAmount + totalIn - totalOut;
  const countedCents = parseCurrencyToCents(closingAmount);
  const hasCountedAmount = closingAmount.trim().length > 0;
  const closingDifferenceCents = hasCountedAmount ? countedCents - currentBalance : null;
  const closingDifferenceLabel = closingDifferenceCents === null
    ? "Informe o valor contado"
    : closingDifferenceCents === 0
      ? "Sem diferença"
      : closingDifferenceCents > 0
        ? `Sobra ${formatCents(closingDifferenceCents)}`
        : `Quebra ${formatCents(Math.abs(closingDifferenceCents))}`;
  const closingDifferenceTone = closingDifferenceCents === null
    ? "muted"
    : closingDifferenceCents === 0
      ? "success"
      : closingDifferenceCents > 0
        ? "warning"
        : "danger";
  const closingDifferenceNote = closingDifferenceCents === null || closingDifferenceCents === 0
    ? ""
    : closingDifferenceCents > 0
      ? `Diferença de caixa: sobra de ${formatCents(closingDifferenceCents)}.`
      : `Diferença de caixa: quebra de ${formatCents(Math.abs(closingDifferenceCents))}.`;

  const filteredMovements = movements.filter((movement) => {
    if (movementFilter === "in") return isCashInflow(movement.type);
    if (movementFilter === "out") return isCashOutflow(movement.type);
    return true;
  });
  const inflowCount = movements.filter((movement) => isCashInflow(movement.type)).length;
  const outflowCount = movements.filter((movement) => isCashOutflow(movement.type)).length;

  const normalizedDraftItems: SaleItemInput[] = draftItems.map((item) => ({
    kind: item.kind,
    catalogId: item.kind === "manual" ? null : item.catalogId || null,
    description: item.description.trim(),
    quantity: parseQuantity(item.quantity),
    unitPriceCents: parseCurrencyToCents(item.unitPrice),
    totalCents: draftItemTotal(item),
  }));
  const itemsTotalCents = normalizedDraftItems.reduce((sum, item) => sum + item.totalCents, 0);
  const effectiveTotalCents = draftItems.length > 0
    ? itemsTotalCents
    : parseCurrencyToCents(watchedAmount ?? "");

  useEffect(() => {
    if (watchedType !== "receita" || draftItems.length === 0) return;
    const calculated = centsToInput(itemsTotalCents);
    if ((watchedAmount ?? "") !== calculated) {
      setValue("amount", calculated, { shouldValidate: true });
    }
  }, [draftItems.length, itemsTotalCents, setValue, watchedAmount, watchedType]);

  const clientOptions = clients.map((client) => ({
    value: client.id,
    label: client.tradeName ? `${client.name} · ${client.tradeName}` : client.name,
  }));
  const orderOptions = serviceOrders
    .filter((order) => !clientId || order.clientId === clientId)
    .map((order) => ({
      value: order.id,
      label: `${order.number}${clientId ? "" : ` — ${clients.find((c) => c.id === order.clientId)?.name ?? ""}`}`,
    }));

  function handleClientChange(value: string) {
    osFillRequest.current += 1;
    if (autoFilledOs) {
      setValue("description", "");
      setValue("amount", "");
      setDraftItems([]);
    }
    setAutoFilledOs(null);
    setClientId(value);
    setServiceOrderId("");
  }

  async function handleServiceOrderChange(value: string) {
    const request = ++osFillRequest.current;
    if (autoFilledOs && autoFilledOs !== value) {
      setValue("description", "");
      setValue("amount", "");
      setDraftItems([]);
    }
    setAutoFilledOs(null);
    setServiceOrderId(value);
    if (!value) return;

    const order = serviceOrders.find((entry) => entry.id === value);
    if (!order) return;

    try {
      const [items, payment] = await Promise.all([
        store.listBudgetItems(value),
        store.getPayment(value),
      ]);
      if (request !== osFillRequest.current) return;

      const approvedItems = items.filter((item) => item.approval === "approved");
      const filledItems: DraftItem[] = approvedItems.map((item) => ({
        key: `os-${item.id}`,
        kind: "manual",
        catalogId: "",
        description: item.description,
        quantity: String(item.quantity),
        unitPrice: centsToInput(item.unitPriceCents),
      }));
      const itemsTotal = approvedItems.reduce(
        (sum, item) => sum + Math.round(item.quantity * item.unitPriceCents),
        0,
      );
      const totalCents = payment?.totalCents ?? itemsTotal;
      if (payment && payment.totalCents !== itemsTotal) {
        filledItems.push({
          key: `os-ajuste-${order.id}`,
          kind: "manual",
          catalogId: "",
          description: "Ajuste da negociação",
          quantity: "1",
          unitPrice: centsToInput(totalCents - itemsTotal),
        });
      }

      setValue(
        "description",
        `${order.number}${order.customerDescription ? ` · ${order.customerDescription}` : ""}`,
        { shouldValidate: true },
      );
      setValue("amount", centsToInput(totalCents), { shouldValidate: true });
      setDraftItems(filledItems);
      setAutoFilledOs(value);
      setMessage("");
    } catch (error) {
      if (request !== osFillRequest.current) return;
      setMessage(error instanceof Error ? error.message : "Não foi possível preencher os dados da OS.");
    }
  }

  function receiptFromSale(sale: Sale): ReceiptData {
    const client = clients.find((entry) => entry.id === sale.clientId);
    const order = serviceOrders.find((entry) => entry.id === sale.serviceOrderId);
    const vehicle = vehicles.find((entry) => entry.id === order?.vehicleId);
    return {
      receiptNumber: sale.number,
      saleNumber: sale.number,
      serviceOrderNumber: order?.number,
      clientName: client?.name,
      clientDocument: client?.document,
      vehiclePlate: vehicle?.plate,
      items: sale.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        totalCents: item.totalCents,
        kind: item.kind,
      })),
      payments: sale.payments.map((payment) => ({ method: payment.method, amount: payment.amountCents })),
      totalCents: sale.totalCents,
    };
  }

  function openMovementDetails(movement: CashMovement) {
    setDetailMovement(movement);
    const sale = movement.saleId
      ? sales.find((entry) => entry.id === movement.saleId || entry.cashMovementId === movement.id)
      : undefined;
    setReceiptData(sale ? receiptFromSale(sale) : null);
    setReceiptOrigin(sale ? "history" : "sale");
    setShowReceipt(true);
  }

  function updateDraftItem(key: string, patch: Partial<DraftItem>) {
    setDraftItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
  }

  function handleBarcodeScan(code: string) {
    const item = findProductByBarcode(catalog, code);
    if (!item) {
      setBarcodeFeedback({ tone: "danger", text: `Nenhum produto ativo com o código "${code}".` });
      return;
    }

    setDraftItems((current) => [
      ...current,
      { ...newDraftItem(), catalogId: item.id, description: item.name, unitPrice: centsToInput(item.priceCents) },
    ]);
    setBarcodeValue("");
    setBarcodeFeedback({ tone: "success", text: `Item adicionado: ${item.name}.` });
  }

  function selectCatalogItem(item: DraftItem, catalogId: string) {
    const selected = catalog.find((entry) => entry.id === catalogId);
    updateDraftItem(item.key, {
      catalogId,
      description: selected?.name ?? "",
      unitPrice: selected ? centsToInput(selected.priceCents) : "",
    });
  }

  function changeItemKind(item: DraftItem, kind: SaleItemKind) {
    updateDraftItem(item.key, { kind, catalogId: "", description: "", unitPrice: "" });
  }

  function validateDraftItems(): string | null {
    for (const item of normalizedDraftItems) {
      if (!item.description) return "Descreva todos os itens da venda.";
      if (item.quantity <= 0) return "Informe uma quantidade maior que zero em todos os itens.";
      if (item.kind !== "manual" && !item.catalogId) return "Selecione o produto ou serviço de cada item.";
    }
    if (draftItems.length > 0 && itemsTotalCents <= 0) return "Informe o valor unitário dos itens.";
    return null;
  }

  function resetForm() {
    osFillRequest.current += 1;
    reset({ type: "receita", description: "", amount: "", reference: "", notes: "" });
    setClientId("");
    setServiceOrderId("");
    setDraftItems([]);
    setPendingItems([]);
    setAutoFilledOs(null);
    setBarcodeValue("");
    setBarcodeFeedback(null);
  }

  async function openRegister(values: { openingAmount: string; notes: string }) {
    setMessage("");
    try {
      await store.openCashRegister({
        openingAmountCents: parseCurrencyToCents(values.openingAmount),
        notes: values.notes,
      });
      refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível abrir o caixa.");
    }
  }

  function handleNext() {
    setMessage("");
    const values = form.getValues() as MovementValues;

    if (values.type === "receita") {
      if (!clientId) {
        setMessage("Selecione o cliente da venda.");
        return;
      }
      const invalidItem = validateDraftItems();
      if (invalidItem) {
        setMessage(invalidItem);
        return;
      }
      if (draftItems.length > 0) {
        form.setValue("amount", centsToInput(itemsTotalCents), { shouldValidate: true });
      }
      setPendingItems(normalizedDraftItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        totalCents: item.totalCents,
        kind: item.kind,
      })));
    } else {
      setPendingItems([]);
    }

    setShowPaymentModal(true);
  }

  async function confirmSale(
    values: MovementValues,
    payments: ReceiptPayment[],
    items: ReceiptItem[],
    totalCents: number,
  ) {
    setMessage("");
    try {
      const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
      if (totalPaid !== totalCents) {
        setMessage("A soma das formas de pagamento deve ser igual ao valor da venda.");
        return;
      }

      if (values.type === "receita") {
        if (!clientId) throw new Error("Selecione o cliente da venda.");
        const saleItems: SaleItemInput[] = draftItems.length > 0
          ? normalizedDraftItems
          : items.map((item) => ({
              kind: "manual",
              catalogId: null,
              description: item.description,
              quantity: item.quantity,
              unitPriceCents: item.unitPriceCents,
              totalCents: item.totalCents,
            }));
        const result = await store.createSale({
          clientId,
          serviceOrderId: serviceOrderId || null,
          description: values.description,
          totalCents,
          payments: payments.map((payment) => ({ method: payment.method, amountCents: payment.amount })),
          items: saleItems,
          paymentMethod: payments.map((payment) => payment.method).join(", "),
          reference: values.reference ?? null,
          notes: values.notes ?? null,
        });
        setReceiptData(receiptFromSale(result.sale));
        setReceiptOrigin("sale");
        setShowReceipt(true);
      } else {
        await store.addCashMovement({
          type: values.type as CashMovement["type"],
          description: values.description,
          amountCents: totalCents,
          paymentMethod: payments.map((p) => p.method).join(", "),
          reference: values.reference ?? null,
          notes: values.notes ?? null,
        });
      }

      resetForm();
      refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível registrar a movimentação.");
    }
  }

  async function closeRegister(values: { closingAmount: string; notes: string }) {
    setMessage("");
    try {
      await store.closeCashRegister({
        closingAmountCents: parseCurrencyToCents(values.closingAmount),
        notes: values.notes,
      });
      refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível fechar o caixa.");
    }
  }

  function refresh() {
    setMessage("");
    store.getCashRegister().then(setRegister);
    store.listCashMovements().then(setMovements);
    store.listSales().then(setSales);
  }

  function closeReceipt() {
    setShowReceipt(false);
    setReceiptData(null);
    setDetailMovement(null);
    setReceiptOrigin("sale");
  }

  if (loading) {
    return <div className="grid gap-4" aria-busy="true"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  return (
    <>
      {showPaymentModal && (
        <PaymentModal
          open={showPaymentModal}
          totalCents={effectiveTotalCents}
          description={watchedDescription || "Venda"}
          items={pendingItems}
          onClose={() => setShowPaymentModal(false)}
          onConfirm={(payments, items) => {
            setShowPaymentModal(false);
            const values = form.getValues() as MovementValues;
            confirmSale(values, payments, items, effectiveTotalCents);
          }}
        />
      )}

      {showReceipt && (receiptData || detailMovement) && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-bg/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={detailMovement ? "Comprovante da movimentação" : "Recibo de Venda"}
        >
          <div className="flex max-h-[90vh] w-full max-w-[92mm] flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
            <div className="no-print flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold text-text">
                {detailMovement ? "Comprovante da movimentação" : "Recibo de Venda"}
              </h2>
              <div className="flex items-center gap-2">
                {receiptData && (
                  <Button variant="outline" size="sm" onClick={() => printReceipt(closeReceipt)}>
                    <Printer className="mr-1 h-4 w-4" />
                    {receiptOrigin === "history" ? "Reimprimir Recibo" : "Imprimir Recibo"}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closeReceipt}
                  aria-label={detailMovement ? "Fechar comprovante" : "Fechar recibo"}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              {receiptData ? (
                <Receipt
                  receiptNumber={receiptData.receiptNumber}
                  saleNumber={receiptData.saleNumber}
                  serviceOrderNumber={receiptData.serviceOrderNumber}
                  clientName={receiptData.clientName}
                  clientDocument={receiptData.clientDocument}
                  vehiclePlate={receiptData.vehiclePlate}
                  items={receiptData.items}
                  payments={receiptData.payments}
                  totalCents={receiptData.totalCents}
                  organizationName={session?.org?.name ?? "GaragemOS"}
                  organizationDocument={session?.org?.document}
                  operatorName={session?.member?.name}
                />
              ) : detailMovement ? (
                <dl className="grid gap-3 text-sm">
                  {[
                    ["Data", formatDateTime(detailMovement.createdAt)],
                    ["Tipo", MOVEMENT_TYPES.find((t) => t.value === detailMovement.type)?.label ?? cashMovementLabel(detailMovement.type)],
                    ["Descrição", detailMovement.description],
                    ["Valor", `${isCashInflow(detailMovement.type) ? "+" : isCashOutflow(detailMovement.type) ? "-" : ""} ${formatCents(detailMovement.amountCents)}`],
                    ["Forma de pagamento", detailMovement.paymentMethod ?? "—"],
                    ["Referência", detailMovement.reference ?? "—"],
                    ["Observações", detailMovement.notes ?? "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
                      <dt className="text-text-muted">{label}</dt>
                      <dd className="text-right font-semibold text-text">{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {confirmCloseOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-close-title"
          aria-describedby="confirm-close-description"
        >
          <div className="w-full max-w-md rounded-xl border border-card-border bg-surface p-6 shadow-pop">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="grid gap-1">
                <h2 id="confirm-close-title" className="text-lg font-bold text-text">Confirmar fechamento do caixa</h2>
                <p id="confirm-close-description" className="text-sm text-text-muted">Confira os valores antes de concluir.</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmCloseOpen(false)}
                aria-label="Cancelar fechamento"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <dl className="grid gap-3 text-sm">
              {[
                ["Saldo esperado", formatCents(currentBalance)],
                ["Valor contado", formatCents(countedCents)],
                ["Diferença", closingDifferenceLabel],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="font-semibold text-text">{value}</dd>
                </div>
              ))}
            </dl>
            {closingDifferenceNote && (
              <p className="mt-4 rounded-md border border-border bg-warning-surface px-3 py-2 text-xs text-warning">
                {closingDifferenceNote} Ela será registrada nas observações do fechamento.
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmCloseOpen(false)}>Voltar</Button>
              <Button
                variant="danger"
                onClick={() => {
                  setConfirmCloseOpen(false);
                  closeRegister({
                    closingAmount,
                    notes: [closingNotes.trim(), closingDifferenceNote].filter(Boolean).join(" · "),
                  });
                }}
              >
                Confirmar fechamento
              </Button>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        eyebrow="Financeiro"
        title="Caixa"
        description={isOpen ? "Caixa aberto - registre movimentações e feche no final do dia." : "Caixa fechado - abra para iniciar o expediente."}
        actions={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={() => window.location.assign("/financeiro/contas")}>
              Contas
            </Button>
            <Button variant="secondary" onClick={() => window.location.assign("/financeiro/fluxo-caixa")}>
              Fluxo de Caixa
            </Button>
          </div>
        }
      />

      {message && (
        <p role="status" className="mb-4 rounded-md border border-danger bg-danger-surface px-3 py-2 text-sm text-danger">
          {message}
        </p>
      )}

      {!isOpen ? (
        <Card className="max-w-md">
          <h2 className="text-sm font-semibold text-text">Abrir caixa</h2>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              openRegister({ openingAmount: formOpeningAmount, notes: formOpeningNotes });
            }}
            className="grid gap-4"
          >
            <CurrencyInput
              id="caixa-valor-inicial"
              label="Valor inicial do caixa"
              value={formOpeningAmount}
              onChange={setFormOpeningAmount}
              required
              showCurrency
            />
            <TextareaField
              label="Observações (opcional)"
              value={formOpeningNotes}
              onChange={(e) => setFormOpeningNotes(e.target.value)}
              rows={2}
            />
            <Button type="submit" className="w-full">Abrir caixa</Button>
          </form>
        </Card>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="grid gap-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Saldo inicial</p>
              <p className="text-xl font-bold text-text">{formatCents(openingAmount)}</p>
            </Card>
            <Card className="grid gap-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Entradas</p>
              <p className="text-xl font-bold text-success">{formatCents(totalIn)}</p>
            </Card>
            <Card className="grid gap-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Saídas</p>
              <p className="text-xl font-bold text-danger">{formatCents(totalOut)}</p>
            </Card>
            <Card className="grid gap-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-subtle">Saldo esperado</p>
              <p className="text-xl font-bold text-text">{formatCents(currentBalance)}</p>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-text">Nova venda / movimentação</h2>
              </div>
              <form onSubmit={(e) => {
                e.preventDefault();
                handleNext();
              }} noValidate className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2 min-w-0">
                <SelectField label="Tipo" error={errors.type?.message} {...registerField("type")}>
                  {MOVEMENT_TYPES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </SelectField>
                <InputField label="Descrição" error={errors.description?.message} {...registerField("description")} />
                <CurrencyInput
                  id="caixa-valor-venda"
                  label="Valor total"
                  value={watchedAmount ?? ""}
                  onChange={(v) => form.setValue("amount", v, { shouldValidate: true })}
                  error={errors.amount?.message}
                  required
                  showCurrency
                  readOnly={watchedType === "receita" && draftItems.length > 0}
                />
                {watchedType === "receita" && draftItems.length > 0 && (
                  <p className="mt-1 text-[11px] text-text-muted">
                    Calculado automaticamente pelos itens da venda.
                  </p>
                )}
                <InputField label="Referência (opcional)" {...registerField("reference")} />

                {watchedType === "receita" && (
                  <>
                    <Combobox
                      label="Cliente"
                      options={clientOptions}
                      value={clientId}
                      onChange={handleClientChange}
                      placeholder="Busque ou selecione o cliente"
                      required
                    />
                    <Combobox
                      label="Ordem de serviço"
                      options={orderOptions}
                      value={serviceOrderId}
                      onChange={handleServiceOrderChange}
                      disabled={!clientId}
                      placeholder={clientId ? "Busque ou selecione a OS" : "Selecione um cliente primeiro"}
                    />

                    <div className="rounded-lg border border-border bg-surface-muted/40 p-3 sm:col-span-2">
                      <div className="mb-3">
                        <BarcodeField
                          id="caixa-barcode"
                          value={barcodeValue}
                          onChange={(value) => {
                            setBarcodeValue(value);
                            setBarcodeFeedback(null);
                          }}
                          onScan={handleBarcodeScan}
                          advanceFocus={false}
                          hint="Leia com a pistola ou digite e pressione Enter para adicionar aos itens."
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
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-text">Itens da venda</p>
                          <p className="text-[11px] text-text-muted">
                            Produto, serviço ou item avulso. Quando informados, definem o total.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-text">{formatCents(itemsTotalCents)}</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDraftItems((current) => [...current, newDraftItem()])}
                          >
                            <Plus className="mr-1 h-4 w-4" /> Adicionar item
                          </Button>
                        </div>
                      </div>

                      {draftItems.length === 0 ? (
                        <p className="text-[11px] text-text-muted">
                          Sem itens detalhados: o recibo usará a descrição e o valor informados acima.
                        </p>
                      ) : (
                        <div className="grid gap-3">
                          {draftItems.map((item) => {
                            const options = catalog
                              .filter((entry) => entry.active && entry.kind === item.kind)
                              .map((entry) => ({
                                value: entry.id,
                                label: entry.code ? `${entry.name} · ${entry.code}` : entry.name,
                              }));
                            return (
                              <div key={item.key} className="grid gap-2 rounded-lg border border-border bg-surface p-2 sm:grid-cols-2 lg:grid-cols-5 min-w-0">
                                <SelectField
                                  label="Tipo"
                                  value={item.kind}
                                  onChange={(event) => changeItemKind(item, event.target.value as SaleItemKind)}
                                >
                                  <option value="product">Produto</option>
                                  <option value="service">Serviço</option>
                                  <option value="manual">Outro</option>
                                </SelectField>
                                {item.kind === "manual" ? (
                                  <InputField
                                    label="Descrição"
                                    value={item.description}
                                    onChange={(event) => updateDraftItem(item.key, { description: event.target.value })}
                                    placeholder="Item avulso"
                                    className="sm:col-span-2"
                                  />
                                ) : (
                                  <Combobox
                                    label={item.kind === "product" ? "Produto" : "Serviço"}
                                    options={options}
                                    value={item.catalogId}
                                    onChange={(value) => selectCatalogItem(item, value)}
                                    placeholder={item.kind === "product" ? "Busque o produto" : "Busque o serviço"}
                                    className="sm:col-span-2"
                                  />
                                )}
                                <InputField
                                  label="Qtd"
                                  type="number"
                                  min="0"
                                  step="0,001"
                                  value={item.quantity}
                                  onChange={(event) => updateDraftItem(item.key, { quantity: event.target.value })}
                                />
                                <CurrencyInput
                                  id={`sale-item-unit-${item.key}`}
                                  label="Unitário"
                                  value={item.unitPrice}
                                  onChange={(value) => updateDraftItem(item.key, { unitPrice: value })}
                                  showCurrency
                                />
                                <div className="flex items-end justify-between gap-1">
                                  <div>
                                    <p className="text-xs font-semibold text-text-subtle">Total</p>
                                    <p className="text-sm font-bold text-text">{formatCents(draftItemTotal(item))}</p>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    aria-label="Remover item"
                                    onClick={() => setDraftItems((current) => current.filter((entry) => entry.key !== item.key))}
                                  >
                                    <Trash2 className="h-4 w-4 text-danger" />
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}

                <TextareaField label="Observações (opcional)" fieldClassName="sm:col-span-2" rows={1} {...registerField("notes")} />
                <div className="flex items-end gap-2 sm:col-span-2">
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Limpar
                  </Button>
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    className="flex-1"
                    disabled={
                      effectiveTotalCents <= 0 ||
                      (watchedDescription ?? "").trim().length < 2 ||
                      (watchedType === "receita" && !clientId)
                    }
                  >
                    <Plus className="mr-1 h-4 w-4" /> Próximo - Pagamento
                  </Button>
                </div>
              </form>
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-text">Fechamento</h2>
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!hasCountedAmount) {
                    setMessage("Informe o valor contado no caixa.");
                    return;
                  }
                  setMessage("");
                  setConfirmCloseOpen(true);
                }}
                className="grid gap-4"
              >
                <CurrencyInput
                  id="caixa-valor-contado"
                  label="Valor contado no caixa"
                  value={closingAmount}
                  onChange={setClosingAmount}
                  required
                  showCurrency
                />
                <TextareaField
                  label="Observações (opcional)"
                  value={closingNotes}
                  onChange={(e) => setClosingNotes(e.target.value)}
                  rows={2}
                />
                <div className="grid gap-2 rounded-lg border border-border bg-surface-muted/40 p-3 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-text-muted">
                    <span>Saldo esperado</span>
                    <strong className="text-text">{formatCents(currentBalance)}</strong>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-text-muted">Diferença</span>
                    <Badge tone={closingDifferenceTone}>{closingDifferenceLabel}</Badge>
                  </div>
                </div>
                <Button type="submit" variant="danger" className="w-full">Fechar caixa</Button>
              </form>
            </Card>
          </div>

          <Card className="mt-4">
            <div className="mb-4 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
              <h2 className="text-sm font-semibold text-text">Movimentações do dia</h2>
              <Tabs
                value={movementFilter}
                onValueChange={(value) => setMovementFilter(value as MovementFilter)}
                items={[
                  { id: "all", label: `Todas (${movements.length})` },
                  { id: "in", label: `Receitas (${inflowCount})` },
                  { id: "out", label: `Saídas (${outflowCount})` },
                ]}
              />
            </div>
            <div id={`panel-${movementFilter}`} role="tabpanel" aria-labelledby={`tab-${movementFilter}`}>
              {filteredMovements.length === 0 ? (
                <EmptyState
                  title="Nenhuma movimentação"
                  description={movementFilter === "all" ? "Registre a primeira movimentação acima." : "Nenhuma movimentação neste filtro."}
                />
              ) : (
                <>
                  <div className="grid gap-3 md:hidden">
                    {filteredMovements.map((mov) => {
                      const isPositive = isCashInflow(mov.type);
                      const isNegative = isCashOutflow(mov.type);
                      return (
                        <article key={mov.id} className="grid gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Hora</p><p className="text-sm text-text-muted">{formatDateTime(mov.createdAt)}</p><p className="font-medium text-text">{mov.description}</p></div>
                            <Badge tone={isPositive ? "success" : isNegative ? "danger" : "muted"}>{MOVEMENT_TYPES.find((t) => t.value === mov.type)?.label ?? cashMovementLabel(mov.type)}</Badge>
                          </div>
                          <dl className="grid grid-cols-2 gap-3 text-sm"><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Forma</dt><dd className="text-text-muted">{mov.paymentMethod ?? "—"}</dd></div><div><dt className="text-[11px] font-semibold uppercase tracking-wide text-text-subtle">Valor</dt><dd className="font-semibold text-text">{isPositive ? "+" : isNegative ? "-" : ""} {formatCents(mov.amountCents)}</dd></div></dl>
                          <Button variant="ghost" size="sm" className="w-full" aria-label={`Ver comprovante: ${mov.description}`} onClick={() => openMovementDetails(mov)}><MoreHorizontal className="h-4 w-4 mr-1" /> Detalhes</Button>
                        </article>
                      );
                    })}
                  </div>
                  <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface shadow-card min-w-0 md:block">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="bg-surface-muted text-xs uppercase tracking-wide text-text-subtle">
                        <tr><th scope="col" className="px-4 py-3">Hora</th><th scope="col" className="px-4 py-3">Tipo</th><th scope="col" className="px-4 py-3">Descrição</th><th scope="col" className="px-4 py-3">Forma</th><th scope="col" className="px-4 py-3 text-right">Valor</th><th scope="col" className="px-4 py-3 text-right">Ações</th></tr>
                      </thead>
                      <tbody>
                        {filteredMovements.map((mov) => {
                          const isPositive = isCashInflow(mov.type);
                          const isNegative = isCashOutflow(mov.type);
                          return (
                            <tr key={mov.id} className="border-t border-border hover:bg-surface-muted">
                              <td className="px-6 py-3 text-sm text-text-muted">{formatDateTime(mov.createdAt)}</td>
                              <td className="px-6 py-3"><Badge tone={isPositive ? "success" : isNegative ? "danger" : "muted"}>{MOVEMENT_TYPES.find((t) => t.value === mov.type)?.label ?? cashMovementLabel(mov.type)}</Badge></td>
                              <td className="px-6 py-3 text-sm text-text">{mov.description}</td>
                              <td className="px-6 py-3 text-sm text-text-muted">{mov.paymentMethod ?? "—"}</td>
                              <td className="px-6 py-3 text-right font-semibold">{isPositive ? "+" : isNegative ? "-" : ""} {formatCents(mov.amountCents)}</td>
                              <td className="px-6 py-3"><Button variant="ghost" size="sm" aria-label={`Ver comprovante: ${mov.description}`} onClick={() => openMovementDetails(mov)}><MoreHorizontal className="h-4 w-4" /></Button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </Card>
        </>
      )}
    </>
  );
}
