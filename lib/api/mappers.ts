import type {
  Appointment,
  Approval,
  Budget,
  BudgetItem,
  CashMovement,
  CashRegister,
  CatalogItem,
  ChecklistAnswer,
  ChecklistResult,
  Client,
  FinancialAccount,
  Member,
  OptionDomain,
  OrderAnalysis,
  OrderSend,
  Organization,
  OrganizationStatus,
  PartRequest,
  Payment,
  PlanType,
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseOrderStatus,
  Sale,
  SaleItem,
  SalePayment,
  SendChannel,
  ServiceOrder,
  SettingOption,
  Supplier,
  Vehicle,
  NPS,
  NPSScore,
} from "@/lib/types";
import { fromDbRole } from "@/lib/roles";

type Row = Record<string, any>;

const str = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
const num = (value: unknown): number => (value === null || value === undefined ? 0 : Number(value));
const bool = (value: unknown): boolean => value === true;

const fuelFromDb: Record<string, string> = {
  gasoline: "Gasolina",
  diesel: "Diesel",
  ethanol: "Etanol",
  flex: "Flex",
  natural_gas: "Gás natural",
  hybrid: "Híbrido",
  electric: "Elétrico",
};

const fuelToDb: Record<string, string> = {
  Gasolina: "gasoline",
  Diesel: "diesel",
  Etanol: "ethanol",
  Flex: "flex",
  "Gás natural": "natural_gas",
  Híbrido: "hybrid",
  Elétrico: "electric",
};

const icmsFromDb: Record<string, string> = {
  contributor: "Contribuinte",
  exempt: "Isento",
  not_contributor: "Não contribuinte",
  foreign: "Não contribuinte",
};

const icmsToDb: Record<string, string> = {
  Contribuinte: "contributor",
  Isento: "exempt",
  "Não contribuinte": "not_contributor",
};

export function toOrganization(row: Row): Organization {
  const address = {
    cep: str(row.address_cep),
    street: str(row.address_street),
    number: str(row.address_number),
    complement: str(row.address_complement),
    district: str(row.address_district),
    city: str(row.address_city),
    state: str(row.address_state),
    ibge: str(row.address_ibge),
  };
  return {
    id: str(row.id),
    name: str(row.name),
    email: str(row.email),
    phone: str(row.phone),
    document: str(row.document),
    website: str(row.website),
    address: Object.values(address).some(Boolean) ? address : undefined,
    logo: str(row.logo),
    status: str(row.status || "active") as OrganizationStatus,
    plan: str(row.plan || "starter") as PlanType,
    planStatus: str(row.plan_status || "active") as "active" | "past_due" | "canceled" | "trial",
    trialEndsAt: row.trial_ends_at ? str(row.trial_ends_at) : undefined,
    createdAt: str(row.created_at),
  };
}

export function toMember(row: Row, profile?: Row | null): Member {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    name: str(profile?.full_name),
    email: str(profile?.email ?? row.email),
    role: fromDbRole(str(row.role)),
    active: bool(row.active),
    moduleAccess: (row.module_access as Record<string, boolean> | null) ?? undefined,
    mustChangePassword: bool(row.must_change_password),
  };
}

export function toOption(row: Row): SettingOption {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    domain: row.domain as OptionDomain,
    name: str(row.name),
    active: bool(row.active),
  };
}

export function toClient(row: Row, contacts: Row[]): Client {
  const document = str(row.cnpj) || str(row.cpf);
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    personType: row.person_type === "legal" ? "pj" : "pf",
    name: str(row.name),
    tradeName: str(row.trade_name),
    document,
    rg: str(row.rg),
    stateRegistration: str(row.state_registration),
    municipalRegistration: str(row.municipal_registration),
    status: row.status === "inactive" ? "inactive" : "active",
    icms: icmsFromDb[str(row.icms_status)] ?? "Não contribuinte",
    phones: contacts.filter((c) => c.kind !== "email").map((c) => str(c.value)),
    email: str(contacts.find((c) => c.kind === "email")?.value ?? row.email),
    website: str(row.website),
    social: str(row.social),
    address: {
      cep: str(row.postal_code),
      street: str(row.address),
      number: str(row.address_number),
      complement: str(row.address_complement),
      district: str(row.neighborhood),
      city: str(row.city),
      state: str(row.state),
      ibge: str(row.city_ibge_code),
    },
    notes: str(row.notes),
    createdAt: str(row.created_at),
  };
}

export function clientToRow(input: Record<string, any>) {
  const isLegal = input.personType === "pj";
  const digits = str(input.document).replace(/\D/g, "");
  const address = (input.address ?? {}) as Record<string, any>;
  return {
    person_type: isLegal ? "legal" : "physical",
    status: input.status === "inactive" ? "inactive" : "active",
    icms_status: icmsToDb[str(input.icms)] ?? "not_contributor",
    name: str(input.name),
    trade_name: str(input.tradeName) || null,
    cpf: !isLegal && digits ? digits : null,
    cnpj: isLegal && digits ? digits : null,
    rg: str(input.rg) || null,
    state_registration: str(input.stateRegistration) || null,
    municipal_registration: str(input.municipalRegistration) || null,
    email: str(input.email) || null,
    website: str(input.website) || null,
    social: str(input.social) || null,
    notes: str(input.notes) || null,
    postal_code: str(address.cep) || null,
    address: str(address.street) || null,
    address_number: str(address.number) || null,
    address_complement: str(address.complement) || null,
    neighborhood: str(address.district) || null,
    city: str(address.city) || null,
    state: str(address.state) || null,
    city_ibge_code: str(address.ibge) || null,
  };
}

export function clientContactsFromInput(input: Record<string, any>) {
  const rows: Array<{ kind: string; value: string; position: number }> = [];
  (input.phones ?? []).forEach((phone: unknown, index: number) => {
    if (str(phone)) rows.push({ kind: "phone", value: str(phone), position: index + 1 });
  });
  if (str(input.email)) rows.push({ kind: "email", value: str(input.email), position: rows.length + 1 });
  return rows;
}

export function toVehicle(row: Row): Vehicle {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    clientId: str(row.client_id),
    plate: str(row.plate),
    brand: str(row.brand),
    model: str(row.model),
    yearFactory: row.year_manufacture ? str(row.year_manufacture) : "",
    yearModel: row.year_model ? str(row.year_model) : "",
    version: str(row.version),
    fleet: str(row.fleet),
    fuel: fuelFromDb[str(row.fuel)] ?? "",
    color: str(row.color),
    chassis: str(row.chassis),
    notes: str(row.notes),
    createdAt: str(row.created_at),
  };
}

export function vehicleToRow(input: Record<string, any>) {
  return {
    client_id: str(input.clientId),
    plate: str(input.plate) || null,
    brand: str(input.brand) || null,
    model: str(input.model) || null,
    year_manufacture: str(input.yearFactory) ? Number(input.yearFactory) : null,
    year_model: str(input.yearModel) ? Number(input.yearModel) : null,
    version: str(input.version) || null,
    fleet: str(input.fleet) || null,
    fuel: fuelToDb[str(input.fuel)] ?? null,
    color: str(input.color) || null,
    chassis: str(input.chassis) || null,
    notes: str(input.notes) || null,
  };
}

const dbToUiStatus = (value: string) =>
  value === "approved" || value === "delivered" || value === "cancelled" ? value : "open";
const uiToDbStatus = (value: string) => (value === "open" ? "in_progress" : value);

export function toServiceOrder(row: Row, options: Row[]): ServiceOrder {
  const findName = (id: unknown) => options.find((option) => option.id === id)?.name ?? "";
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    number: `OS-${String(row.number).padStart(4, "0")}`,
    clientId: str(row.client_id),
    vehicleId: str(row.vehicle_id),
    responsibleId: str(row.responsible_id),
    situation: findName(row.situation_id),
    location: findName(row.location_id),
    km: row.odometer_km === null ? "" : str(row.odometer_km),
    entryAt: str(row.entry_at),
    forecastAt: str(row.forecast_at),
    tow: bool(row.towed),
    reservice: bool(row.reserved_service),
    internalNotes: str(row.internal_notes),
    customerDescription: str(row.customer_description),
    status: dbToUiStatus(str(row.status)),
    createdAt: str(row.created_at),
  };
}

export function serviceOrderToRow(
  input: Record<string, any>,
  options: Row[],
  includeOrg: boolean,
  orgId: string,
) {
  const optionId = (domain: string, name: string) =>
    options.find((option) => option.domain === domain && option.name === name)?.id ?? null;
  const row: Row = {
    client_id: str(input.clientId),
    vehicle_id: str(input.vehicleId),
    responsible_id: str(input.responsibleId) || null,
    situation_id: optionId("situation", str(input.situation)),
    location_id: optionId("location", str(input.location)),
    status: uiToDbStatus(str(input.status) || "open"),
    odometer_km: str(input.km).replace(/\D/g, "") ? Number(str(input.km).replace(/\D/g, "")) : null,
    towed: bool(input.tow),
    reserved_service: bool(input.reservice),
    entry_at: str(input.entryAt) || new Date().toISOString(),
    forecast_at: str(input.forecastAt) || null,
    internal_notes: str(input.internalNotes) || null,
    customer_description: str(input.customerDescription) || null,
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toBudget(row: Row, items: Row[] = []): Budget {
  const dbStatus = str(row.status);
  const status: Budget["status"] =
    dbStatus === "approved" || dbStatus === "expired" || dbStatus === "cancelled"
      ? dbStatus
      : "open";
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    number: `ORC-${String(num(row.number)).padStart(4, "0")}`,
    clientId: str(row.client_id),
    vehicleId: str(row.vehicle_id),
    description: str(row.notes),
    validUntil: str(row.valid_until),
    totalCents: items.reduce((sum, item) => sum + num(item.total_cents), 0),
    status,
    createdAt: str(row.created_at),
  };
}

export function budgetToRow(input: Record<string, any>): Row {
  const validUntil = str(input.validUntil);
  return {
    client_id: str(input.clientId) || null,
    vehicle_id: str(input.vehicleId) || null,
    notes: str(input.description),
    valid_until: /^\d{4}-\d{2}-\d{2}$/.test(validUntil) ? `${validUntil}T23:59:59` : validUntil,
  };
}

export function budgetTotalItemRow(input: Record<string, any>, orgId: string, budgetId: string) {
  const totalCents = Math.max(0, Math.round(num(input.totalCents)));
  return {
    org_id: orgId,
    budget_id: budgetId,
    description: "Valor do orçamento",
    quantity: 1,
    unit_cents: totalCents,
    total_cents: totalCents,
    currency: "BRL",
    position: 0,
  };
}

export function toBudgetItem(row: Row, members: Row[], sectors: Row[]): BudgetItem {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    orderId: str(row.service_order_id),
    quantity: num(row.quantity),
    description: str(row.description),
    responsible: members.find((member) => member.id === row.employee_id)?.full_name ?? "",
    sector: sectors.find((sector) => sector.id === row.sector_id)?.name ?? "",
    unitPriceCents: num(row.unit_cents),
    approval: (row.approval as Approval) ?? "pending",
    createdAt: str(row.created_at),
  };
}

export function budgetItemToRow(
  input: Record<string, any>,
  orgId: string,
  orderId: string,
  memberId: string | null,
  sectorId: string | null,
  position: number,
  includeOrg: boolean,
) {
  const row: Row = {
    service_order_id: orderId,
    source_type: "manual",
    description: str(input.description),
    quantity: Number(input.quantity) || 1,
    unit_cents: num(input.unitPriceCents),
    total_cents: Math.round((Number(input.quantity) || 1) * num(input.unitPriceCents)),
    cost_cents: 0,
    employee_id: memberId,
    sector_id: sectorId,
    position,
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toPartRequest(row: Row): PartRequest {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    orderId: str(row.service_order_id),
    description: str(row.description),
    quantity: num(row.quantity),
    supplier: str(row.supplier),
    expectedAt: str(row.expected_at),
    status: row.status === "received" || row.status === "cancelled" ? row.status : "requested",
    createdAt: str(row.created_at),
  };
}

export function partRequestToRow(input: Record<string, any>, orgId: string, orderId: string, includeOrg: boolean) {
  const row: Row = {
    service_order_id: orderId,
    description: str(input.description),
    quantity: Number(input.quantity) || 1,
    supplier: str(input.supplier) || null,
    expected_at: str(input.expectedAt) || null,
    status: "requested",
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toChecklistAnswer(row: Row): ChecklistAnswer {
  const answer = (row.answer ?? {}) as Record<string, unknown>;
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    orderId: str(row.service_order_id),
    template: str(row.template_title),
    item: str(row.item_description),
    result: (answer.result as ChecklistResult) ?? "ok",
    notes: str(row.notes),
    createdAt: str(row.created_at),
  };
}

export function toPhoto(row: Row, signedUrl: string) {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    orderId: str(row.service_order_id),
    title: str(row.description),
    caption: "",
    dataUrl: signedUrl,
    createdAt: str(row.created_at),
  };
}

export function toCatalogItem(row: Row, kind: "service" | "product"): CatalogItem {
  const base: CatalogItem = {
    id: str(row.id),
    orgId: str(row.org_id),
    kind,
    code: str(row.code),
    barcode: str(row.barcode) || undefined,
    name: str(row.name),
    description: str(row.description),
    priceCents: num(kind === "service" ? row.price_cents : row.sale_cents),
    active: bool(row.active),
    createdAt: str(row.created_at),
  };
  if (kind === "product") {
    base.costCents = num(row.cost_cents);
    base.stockQty = num(row.stock_qty);
    base.minStockQty = num(row.min_stock_qty);
  }
  return base;
}

export function catalogToRow(input: Record<string, any>, kind: "service" | "product", orgId: string, includeOrg: boolean) {
  const row: Row = {
    name: str(input.name),
    code: str(input.code) || null,
    description: str(input.description) || "",
    active: bool(input.active),
  };
  row[kind === "service" ? "price_cents" : "sale_cents"] = num(input.priceCents);
  if (kind === "product") {
    row.cost_cents = num(input.costCents);
    row.barcode = str(input.barcode) || null;
    row.stock_qty = num(input.stockQty);
    row.min_stock_qty = num(input.minStockQty);
  }
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toAppointment(row: Row): Appointment {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    title: str(row.short_description),
    startsAt: str(row.starts_at),
    endsAt: str(row.ends_at),
    responsible: str(row.responsible_name),
    plate: str(row.plate),
    channel: row.alert_channel === "sms" || row.alert_channel === "email" ? row.alert_channel : "none",
    notes: str(row.message),
  };
}

export function appointmentToRow(input: Record<string, any>, orgId: string, memberId: string | null, includeOrg: boolean) {
  const row: Row = {
    responsible_id: memberId,
    alert_channel: input.channel === "sms" || input.channel === "email" ? input.channel : "none",
    starts_at: str(input.startsAt),
    ends_at: str(input.endsAt),
    short_description: str(input.title),
    plate: str(input.plate) || null,
    message: str(input.notes) || null,
    status: "scheduled",
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toAccount(row: Row): FinancialAccount {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    kind: row.kind === "payable" ? "payable" : "receivable",
    description: str(row.description),
    amountCents: num(row.amount_cents),
    dueAt: str(row.due_at),
    status: row.status === "paid" || row.status === "overdue" ? row.status : "open",
  };
}

export function accountToRow(input: Record<string, any>, orgId: string, includeOrg: boolean) {
  const row: Row = {
    kind: input.kind === "payable" ? "payable" : "receivable",
    description: str(input.description),
    amount_cents: num(input.amountCents),
    due_at: str(input.dueAt),
    status: "open",
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toSend(row: Row): OrderSend {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    orderId: str(row.service_order_id),
    channel: str(row.channel) as SendChannel,
    recipient: str(row.recipient),
    sentAt: str(row.sent_at ?? row.created_at),
    status: row.status === "failed" ? "failed" : "sent",
  };
}

export function toPayment(row: Row, methodName: string): Payment {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    orderId: str(row.service_order_id),
    totalCents: num(row.total_cents),
    discountPercent: num(row.discount_pct),
    interestPercent: num(row.interest_pct),
    installments: num(row.installments),
    method: methodName,
    status: "pending",
    createdAt: str(row.created_at),
  };
}

export function toAnalysis(
  order: Row,
  items: Row[],
  options: Row[],
  members: Row[],
): OrderAnalysis {
  const entry = new Date(str(order.entry_at)).getTime();
  const forecast = new Date(str(order.forecast_at)).getTime();
  const closed = order.delivered_at ? new Date(str(order.delivered_at)).getTime() : null;
  const findName = (id: unknown) => options.find((option) => option.id === id)?.name ?? "";
  return {
    orderId: str(order.id),
    entryAt: str(order.entry_at),
    forecastAt: str(order.forecast_at),
    closedAt: order.delivered_at ? str(order.delivered_at) : null,
    elapsedMinutes: Number.isFinite(entry)
      ? Math.max(0, Math.round(((closed ?? Date.now()) - entry) / 60000))
      : 0,
    itemCount: items.length,
    pendingCount: items.filter((item) => item.approval === "pending").length,
    totalCents: items.reduce((sum, item) => sum + num(item.total_cents), 0),
    approvedCents: items
      .filter((item) => item.approval === "approved")
      .reduce((sum, item) => sum + num(item.total_cents), 0),
    responsible: members.find((member) => member.id === order.responsible_id)?.full_name ?? "",
    situation: findName(order.situation_id),
  };
}

export function toCashRegister(row: Row): CashRegister {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    status: row.status === "closed" ? "closed" : "open",
    openingAmountCents: num(row.opening_cents),
    closingAmountCents: row.closing_cents === null || row.closing_cents === undefined ? null : num(row.closing_cents),
    openedAt: str(row.opened_at ?? row.created_at),
    closedAt: row.closed_at ? str(row.closed_at) : null,
    notes: str(row.notes),
    createdAt: str(row.created_at),
  };
}

export function toCashMovement(row: Row): CashMovement {
  const type = str(row.movement_type) as CashMovement["type"];
  const fallback = row.kind === "inflow" ? "receita" : "despesa";
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    registerId: str(row.register_id),
    type: type || fallback,
    description: str(row.description),
    amountCents: num(row.amount_cents),
    paymentMethod: row.payment_method ? str(row.payment_method) : null,
    reference: row.reference ? str(row.reference) : null,
    notes: row.notes ? str(row.notes) : null,
    clientId: row.client_id ? str(row.client_id) : null,
    serviceOrderId: row.service_order_id ? str(row.service_order_id) : null,
    saleId: row.sale_id ? str(row.sale_id) : null,
    createdAt: str(row.created_at),
  };
}

export function cashMovementToRow(input: Record<string, any>, orgId: string, registerId: string, kind: "inflow" | "outflow", includeOrg: boolean) {
  const row: Row = {
    register_id: registerId,
    movement_type: str(input.type),
    kind,
    amount_cents: num(input.amountCents),
    description: str(input.description),
    payment_method: input.paymentMethod ? str(input.paymentMethod) : null,
    reference: input.reference ? str(input.reference) : null,
    notes: input.notes ? str(input.notes) : null,
    client_id: input.clientId || null,
    service_order_id: input.serviceOrderId || null,
    sale_id: input.saleId || null,
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toSaleItem(row: Row): SaleItem {
  const kind = str(row.item_kind);
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    saleId: str(row.sale_id),
    kind: kind === "service" || kind === "manual" ? kind : "product",
    catalogId: row.catalog_id || row.product_id ? str(row.catalog_id ?? row.product_id) : null,
    description: str(row.description),
    quantity: num(row.quantity),
    unitPriceCents: num(row.unit_cents),
    totalCents: num(row.total_cents),
    createdAt: str(row.created_at),
  };
}

export function toSale(row: Row, items: Row[] = []): Sale {
  const paymentsValue = row.payments;
  const payments: SalePayment[] = Array.isArray(paymentsValue)
    ? paymentsValue.map((payment) => ({
        method: str(payment?.method),
        amountCents: num(payment?.amountCents ?? payment?.amount_cents),
      }))
    : [];
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    number: `V-${String(num(row.number)).padStart(6, "0")}`,
    clientId: str(row.client_id),
    serviceOrderId: row.service_order_id ? str(row.service_order_id) : null,
    cashMovementId: row.cash_movement_id ? str(row.cash_movement_id) : null,
    operatorId: row.employee_id ? str(row.employee_id) : null,
    payments,
    totalCents: num(row.total_cents),
    status: row.status === "cancelled" ? "cancelled" : "completed",
    soldAt: str(row.sold_at ?? row.created_at),
    createdAt: str(row.created_at),
    items: items.map(toSaleItem),
  };
}

export function saleToRow(input: Record<string, any>, orgId: string, number: number, movementId: string | null, memberId: string | null, includeOrg: boolean) {
  const row: Row = {
    number,
    client_id: input.clientId || null,
    service_order_id: input.serviceOrderId || null,
    employee_id: memberId,
    cash_movement_id: movementId,
    payments: input.payments ?? [],
    total_cents: num(input.totalCents),
    status: "completed",
    sold_at: new Date().toISOString(),
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function saleItemToRow(input: Record<string, any>, orgId: string, saleId: string, includeOrg: boolean) {
  const kind = input.kind === "service" || input.kind === "manual" ? input.kind : "product";
  const row: Row = {
    sale_id: saleId,
    item_kind: kind,
    catalog_id: kind === "manual" ? null : input.catalogId || null,
    product_id: kind === "product" ? input.catalogId || null : null,
    service_id: kind === "service" ? input.catalogId || null : null,
    description: str(input.description),
    quantity: num(input.quantity),
    unit_cents: num(input.unitPriceCents),
    total_cents: num(input.totalCents),
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}

export function toSupplier(row: Row): Supplier {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    name: str(row.name),
    tradeName: str(row.trade_name),
    document: str(row.document),
    email: str(row.email),
    phone: str(row.phone),
    address: {
      cep: str(row.address_cep),
      street: str(row.address_street),
      number: str(row.address_number),
      complement: str(row.address_complement),
      district: str(row.address_district),
      city: str(row.address_city),
      state: str(row.address_state),
      ibge: str(row.address_ibge),
    },
    contactPerson: str(row.contact_person),
    notes: str(row.notes),
    active: bool(row.active),
    createdAt: str(row.created_at),
  };
}

export function toNPS(row: Row): NPS {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    clientId: str(row.client_id),
    score: num(row.score) as NPSScore,
    comment: row.comment ? str(row.comment) : undefined,
    createdAt: str(row.created_at),
  };
}

export function toPurchaseOrder(row: Row): PurchaseOrder {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    number: str(row.number),
    supplierId: str(row.supplier_id),
    description: str(row.description),
    expectedAt: row.expected_at ? str(row.expected_at) : undefined,
    notes: row.notes ? str(row.notes) : undefined,
    status: str(row.status) as PurchaseOrderStatus,
    totalCents: num(row.total_cents),
    createdAt: str(row.created_at),
  };
}

export function toPurchaseOrderItem(row: Row): PurchaseOrderItem {
  return {
    id: str(row.id),
    orgId: str(row.org_id),
    purchaseOrderId: str(row.purchase_order_id),
    catalogItemId: row.catalog_item_id ? str(row.catalog_item_id) : undefined,
    description: str(row.description),
    quantity: num(row.quantity),
    unitPriceCents: num(row.unit_price_cents),
    totalCents: num(row.total_cents),
    receivedQuantity: num(row.received_quantity),
    createdAt: str(row.created_at),
  };
}

export function supplierToRow(input: Record<string, any>, orgId: string, includeOrg: boolean) {
  const address = (input.address ?? {}) as Record<string, any>;
  const row: Row = {
    name: str(input.name),
    trade_name: str(input.tradeName) || null,
    document: str(input.document) || null,
    email: str(input.email) || null,
    phone: str(input.phone) || null,
    address_cep: str(address.cep) || null,
    address_street: str(address.street) || null,
    address_number: str(address.number) || null,
    address_complement: str(address.complement) || null,
    address_district: str(address.district) || null,
    address_city: str(address.city) || null,
    address_state: str(address.state) || null,
    address_ibge: str(address.ibge) || null,
    contact_person: str(input.contactPerson) || null,
    notes: str(input.notes) || null,
    active: input.active === undefined ? true : bool(input.active),
  };
  if (includeOrg) row.org_id = orgId;
  return row;
}
