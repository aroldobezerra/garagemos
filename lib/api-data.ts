import type {
  Approval,
  Budget,
  BudgetInput,
  BudgetItem,
  BudgetItemInput,
  CashMovement,
  CashMovementInput,
  CashRegister,
  CashRegisterInput,
  Sale,
  SaleInput,
  SaleResult,
  CatalogInput,
  CatalogItem,
  CatalogKind,
  ChecklistAnswer,
  ChecklistAnswerInput,
  Client,
  ClientInput,
  DataStore,
  FinancialAccount,
  Id,
  LoginInput,
  Member,
  MemberInput,
  MemberPasswordResetResult,
  MemberUpdateInput,
  NFe,
  NFeInput,
  NPS,
  NPSInput,
  OnboardingInput,
  OptionDomain,
  Organization,
  OrganizationInput,
  OrganizationStatus,
  PlanType,
  PasswordChangeInput,
  PasswordResetInput,
  PasswordResetRequestInput,
  OrderAnalysis,
  OrderSend,
  PartRequest,
  PartRequestInput,
  PartStatus,
  Payment,
  PaymentInput,
  Photo,
  PhotoInput,
  Role,
  SendInput,
  ServiceOrder,
  ServiceOrderInput,
  Session,
  SettingOption,
  StockMovement,
  StockMovementInput,
  Summary,
  Supplier,
  SupplierInput,
  Vehicle,
  VehicleInput,
  PurchaseOrder,
  PurchaseOrderInput,
  PurchaseOrderItem,
  PurchaseOrderItemInput,
  PurchaseOrderStatus,
  OrderStatus,
  Appointment,
  NFePurchaseImport,
  NFePurchaseImportInput,
  NFePurchaseItemImport,
  NFePurchaseItemImportInput,
  NFeImportStatus,
} from "@/lib/types";

async function readError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { error?: string };
    return payload.error ?? "Não foi possível concluir a solicitação.";
  } catch {
    return "Não foi possível concluir a solicitação.";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/data${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) throw new Error(await readError(response));
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function authRequest<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`/api/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

async function currentSession(): Promise<Session> {
  const session = await request<Session | null>("/me");
  if (!session) throw new Error("Entre na sua conta para continuar.");
  return session;
}

export const apiDataStore: DataStore = {
  async getSession() {
    try {
      return await request<Session | null>("/me");
    } catch {
      return null;
    }
  },

  async onboarding(input: OnboardingInput) {
    if (!input.password) throw new Error("Defina uma senha para criar a conta.");
    await authRequest<{ needsConfirmation: boolean }>("/onboarding", input);
    if ((await this.getSession()) === null) {
      throw new Error("Confirme seu e-mail e entre para continuar.");
    }
    return currentSession();
  },

  async login(input: LoginInput) {
    await authRequest("/login", input);
    return currentSession();
  },

  async changePassword(input: PasswordChangeInput) {
    await authRequest("/change-password", input);
    return currentSession();
  },

  requestPasswordReset(input: PasswordResetRequestInput) {
    return authRequest<{ sent: boolean }>("/forgot-password", input);
  },

  resetPassword(input: PasswordResetInput) {
    return authRequest<{ reset: boolean }>("/reset-password", input);
  },

  async logout() {
    await authRequest("/logout", {});
  },

  listOptions(domain) {
    return request<SettingOption[]>(`/settings/options${query({ domain })}`);
  },

  listTeam() {
    return request<Member[]>("/settings/team");
  },

  listTeamAll() {
    return request<Member[]>("/settings/team?all=true");
  },

  updateOrganization(input: OrganizationInput) {
    return request<Organization>("/settings/organization", json("PATCH", input));
  },

  listOrganizations() {
    return request<Organization[]>("/organizations");
  },

  createOrganization(input: OrganizationInput) {
    return request<Organization>("/organizations", json("POST", input));
  },

  updateOrganizationStatus(id: Id, status: OrganizationStatus) {
    return request<Organization>(`/organizations/${id}/status`, json("PATCH", { status }));
  },

  setOrganizationPlan(id: Id, plan: PlanType, planStatus: "active" | "past_due" | "canceled" | "trial") {
    return request<Organization>(`/organizations/${id}/plan`, json("PATCH", { plan, planStatus }));
  },

  deleteOrganization(id: Id) {
    return request<void>(`/organizations/${id}`, { method: "DELETE" });
  },

  addMember(input: MemberInput) {
    return request<Member>("/settings/team", json("POST", input));
  },

  updateMember(id: Id, input: MemberUpdateInput) {
    return request<Member>(`/settings/team/${id}`, json("PATCH", input));
  },

  resetMemberPassword(id: Id) {
    return request<MemberPasswordResetResult>(`/settings/team/${id}/reset-password`, json("POST", {}));
  },

  setMemberRole(id: Id, role: Role) {
    return request<Member>(`/settings/team/${id}`, json("PATCH", { role }));
  },

  setMemberActive(id: Id, active: boolean) {
    return request<Member>(`/settings/team/${id}`, json("PATCH", { active }));
  },

  removeMember(id: Id) {
    return request<void>(`/settings/team/${id}`, { method: "DELETE" });
  },

  setMemberModuleAccess(id: Id, access: Record<string, boolean>) {
    return request<Member>(`/settings/team/${id}`, json("PATCH", { moduleAccess: access }));
  },

  listClients(search) {
    return request<Client[]>(`/clients${query({ q: search })}`);
  },

  getClient(id) {
    return request<Client | null>(`/clients/${id}`);
  },

  createClient(input: ClientInput) {
    return request<Client>("/clients", json("POST", input));
  },

  updateClient(id, input) {
    return request<Client>(`/clients/${id}`, json("PATCH", input));
  },

  listVehicles(search) {
    return request<Vehicle[]>(`/vehicles${query({ q: search })}`);
  },

  getVehicle(id) {
    return request<Vehicle | null>(`/vehicles/${id}`);
  },

  createVehicle(input: VehicleInput) {
    return request<Vehicle>("/vehicles", json("POST", input));
  },

  listServiceOrders(search) {
    return request<ServiceOrder[]>(`/service-orders${query({ q: search })}`);
  },

  getServiceOrder(id) {
    return request<ServiceOrder | null>(`/service-orders/${id}`);
  },

  createServiceOrder(input: ServiceOrderInput) {
    return request<ServiceOrder>("/service-orders", json("POST", input));
  },

  updateServiceOrder(id, input) {
    return request<ServiceOrder>(`/service-orders/${id}`, json("PATCH", input));
  },

  listBudgetItems(orderId) {
    return request<BudgetItem[]>(`/service-orders/${orderId}/items`);
  },

  addBudgetItem(orderId, input: BudgetItemInput) {
    return request<BudgetItem>(`/service-orders/${orderId}/items`, json("POST", input));
  },

  updateBudgetItem(orderId, itemId, input: BudgetItemInput) {
    return request<BudgetItem>(`/service-orders/${orderId}/items/${itemId}`, json("PATCH", input));
  },

  async removeBudgetItem(orderId, itemId) {
    await request<void>(`/service-orders/${orderId}/items/${itemId}`, { method: "DELETE" });
  },

  setItemApproval(orderId, itemId, approval: Approval) {
    return request<BudgetItem>(`/service-orders/${orderId}/approval`, json("POST", { itemId, decision: approval }));
  },

  setOrderStatus(orderId, status: OrderStatus) {
    return request<ServiceOrder>(`/service-orders/${orderId}`, json("PATCH", { status }));
  },

  listPartRequests(orderId) {
    return request<PartRequest[]>(`/service-orders/${orderId}/part-requests`);
  },

  addPartRequest(orderId, input: PartRequestInput) {
    return request<PartRequest>(`/service-orders/${orderId}/part-requests`, json("POST", input));
  },

  setPartRequestStatus(orderId, requestId, status: PartStatus) {
    return request<PartRequest>(`/service-orders/${orderId}/part-requests/${requestId}`, json("PATCH", { status }));
  },

  listChecklistAnswers(orderId) {
    return request<ChecklistAnswer[]>(`/service-orders/${orderId}/checklist`);
  },

  saveChecklistAnswers(orderId, inputs: ChecklistAnswerInput[]) {
    return request<ChecklistAnswer[]>(`/service-orders/${orderId}/checklist`, json("POST", { answers: inputs }));
  },

  listPhotos(orderId) {
    return request<Photo[]>(`/service-orders/${orderId}/photos`);
  },

  addPhoto(orderId, input: PhotoInput) {
    return request<Photo>(`/service-orders/${orderId}/photos`, json("POST", input));
  },

  async removePhoto(orderId: Id, photoId: Id) {
    await request<void>(`/service-orders/${orderId}/photos/${photoId}`, { method: "DELETE" });
  },

  getOrderAnalysis(orderId) {
    return request<OrderAnalysis | null>(`/service-orders/${orderId}/analysis`);
  },

  listOrderSends(orderId) {
    return request<OrderSend[]>(`/service-orders/${orderId}/send`);
  },

  sendOrder(orderId, input: SendInput) {
    return request<OrderSend>(`/service-orders/${orderId}/send`, json("POST", input));
  },

  getPayment(orderId) {
    return request<Payment | null>(`/service-orders/${orderId}/negotiation`);
  },

  savePayment(orderId, input: PaymentInput) {
    return request<Payment>(`/service-orders/${orderId}/negotiation`, json("POST", input));
  },

  listCatalog(kind: CatalogKind) {
    return request<CatalogItem[]>(`/catalog/${kind}`);
  },

  listBudgets() {
    return request<Budget[]>("/budgets");
  },

  createBudget(input: BudgetInput) {
    return request<Budget>("/budgets", json("POST", input));
  },

  getBudget(id: Id) {
    return request<Budget | null>(`/budgets/${id}`);
  },

  updateBudget(id: Id, input: BudgetInput) {
    return request<Budget>(`/budgets/${id}`, json("PATCH", input));
  },

  createCatalogItem(input: CatalogInput) {
    return request<CatalogItem>(`/catalog/${input.kind}`, json("POST", input));
  },

  updateCatalogItem(id: Id, input: CatalogInput) {
    return request<CatalogItem>(`/catalog/${input.kind}/${id}`, json("PATCH", input));
  },

  setCatalogActive(id, active) {
    return request<CatalogItem>(`/catalog/all/${id}`, json("PATCH", { active }));
  },

  deleteCatalogItem(kind: CatalogKind, id: Id) {
    return request<void>(`/catalog/${kind}/${id}`, { method: "DELETE" });
  },

  listAppointments() {
    return request<Appointment[]>("/appointments");
  },

  listAccounts() {
    return request<FinancialAccount[]>("/finance/accounts");
  },

  createAccount(input: Omit<FinancialAccount, "id" | "orgId">) {
    return request<FinancialAccount>("/finance/accounts", json("POST", input));
  },

  setAccountStatus(id, status) {
    return request<FinancialAccount>(`/finance/accounts/${id}`, json("PATCH", { status }));
  },

  createOption(domain, name) {
    return request<SettingOption>("/settings/options", json("POST", { domainName: domain, name }));
  },

  setOptionActive(id, active) {
    return request<SettingOption>(`/settings/options/${id}`, json("PATCH", { active }));
  },

  getSummary() {
    return request<Summary>("/reports/summary");
  },

  getCashRegister() {
    return request<CashRegister | null>("/cash-register");
  },

  openCashRegister(input: { openingAmountCents: number; notes: string }) {
    return request<CashRegister>("/cash-register", json("POST", input));
  },

  closeCashRegister(input: { closingAmountCents: number; notes: string }) {
    return request<CashRegister>("/cash-register/close", json("POST", input));
  },

  listCashMovements() {
    return request<CashMovement[]>("/cash-movements");
  },

  addCashMovement(input: CashMovementInput) {
    return request<CashMovement>("/cash-movements", json("POST", input));
  },

  listSales() {
    return request<Sale[]>("/sales");
  },

  createSale(input: SaleInput) {
    return request<SaleResult>("/sales", json("POST", input));
  },

  listNFe() {
    return request<NFe[]>("/nfe");
  },

  createNFe(input: NFeInput) {
    return request<NFe>("/nfe", json("POST", input));
  },

  cancelNFe(id: Id) {
    return request<NFe>(`/nfe/${id}`, json("DELETE", {}));
  },

  listNPS() {
    return request<NPS[]>("/nps");
  },

  saveNPS(input: NPSInput) {
    return request<NPS>("/nps", json("POST", input));
  },

  listSuppliers() {
    return request<Supplier[]>("/suppliers");
  },

  createSupplier(input: SupplierInput) {
    return request<Supplier>("/suppliers", json("POST", input));
  },

  updateSupplier(id: Id, input: SupplierInput) {
    return request<Supplier>(`/suppliers/${id}`, json("PATCH", input));
  },

  setSupplierActive(id: Id, active: boolean) {
    return request<Supplier>(`/suppliers/${id}/active`, json("PATCH", { active }));
  },

  listPurchaseOrders() {
    return request<PurchaseOrder[]>("/purchase-orders");
  },

  createPurchaseOrder(input: PurchaseOrderInput) {
    return request<PurchaseOrder>("/purchase-orders", json("POST", input));
  },

  updatePurchaseOrderStatus(id: Id, status: PurchaseOrderStatus) {
    return request<PurchaseOrder>(`/purchase-orders/${id}/status`, json("PATCH", { status }));
  },

  listPurchaseOrderItems(purchaseOrderId: Id) {
    return request<PurchaseOrderItem[]>(`/purchase-orders/${purchaseOrderId}/items`);
  },

  addPurchaseOrderItem(purchaseOrderId: Id, input: PurchaseOrderItemInput) {
    return request<PurchaseOrderItem>(`/purchase-orders/${purchaseOrderId}/items`, json("POST", input));
  },

  receivePurchaseOrderItem(itemId: Id, receivedQuantity: number) {
    return request<PurchaseOrderItem>(`/purchase-orders/items/${itemId}/receive`, json("POST", { receivedQuantity }));
  },

  listStockMovements(catalogItemId?: Id) {
    return request<StockMovement[]>(`/stock-movements${query({ catalogItemId: catalogItemId ?? undefined })}`);
  },

  stockAdjustment(input: StockMovementInput) {
    return request<StockMovement>("/stock-movements", json("POST", input));
  },

  listNFePurchaseImports() {
    return request<NFePurchaseImport[]>("/nfe-purchase-imports");
  },

  importNFePurchase(input: { fileName: string; xmlContent: string }) {
    return request<NFePurchaseImport>("/nfe-purchase-imports", json("POST", input));
  },

  listNFePurchaseImportItems(importId: Id) {
    return request<NFePurchaseItemImport[]>(`/nfe-purchase-imports/${importId}/items`);
  },

  confirmNFePurchaseImport(importId: Id) {
    return request<NFePurchaseImport>(`/nfe-purchase-imports/${importId}/confirm`, json("POST", {}));
  },
};
