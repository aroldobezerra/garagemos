export type Id = string;

export type Role = "owner" | "manager" | "attendant" | "technician" | "platform_admin";

export type OrganizationStatus = "active" | "suspended" | "trial";

export type PlanType = "starter" | "professional" | "enterprise";

export interface Organization {
  id: Id;
  name: string;
  email: string;
  phone: string;
  document: string;
  website?: string;
  address?: Address;
  /** Data URL no protótipo; no backend, caminho/campo de texto validado no servidor. */
  logo?: string;
  status: OrganizationStatus;
  plan: PlanType;
  planStatus: "active" | "past_due" | "canceled" | "trial";
  createdAt: string;
}

export interface Member {
  id: Id;
  orgId: Id;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  /** Módulos aos quais o membro tem acesso. Quando ausente, segue a matriz do papel. */
  moduleAccess?: Record<string, boolean>;
  /** Administrador da plataforma: papel separado da oficina. */
  platformAdmin?: boolean;
  /** Obriga a trocar a senha no próximo acesso. */
  mustChangePassword?: boolean;
}

export interface Session {
  org: Organization;
  member: Member;
}

export type PersonType = "pf" | "pj";

export interface Address {
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  ibge: string;
}

export interface Client {
  id: Id;
  orgId: Id;
  personType: PersonType;
  name: string;
  tradeName: string;
  document: string;
  rg: string;
  stateRegistration: string;
  municipalRegistration: string;
  status: "active" | "inactive";
  icms: string;
  phones: string[];
  email: string;
  website: string;
  social: string;
  address: Address;
  notes: string;
  birthDate?: string;
  createdAt: string;
}

export interface Vehicle {
  id: Id;
  orgId: Id;
  clientId: Id;
  plate: string;
  brand: string;
  model: string;
  yearFactory: string;
  yearModel: string;
  version: string;
  fleet: string;
  fuel: string;
  color: string;
  chassis: string;
  notes: string;
  createdAt: string;
}

export type OrderStatus = "open" | "approved" | "delivered" | "cancelled";
export type Approval = "pending" | "approved" | "denied";

export interface ServiceOrder {
  id: Id;
  orgId: Id;
  number: string;
  clientId: Id;
  vehicleId: Id;
  responsibleId: string;
  situation: string;
  location: string;
  km: string;
  entryAt: string;
  forecastAt: string;
  tow: boolean;
  reservice: boolean;
  internalNotes: string;
  customerDescription: string;
  status: OrderStatus;
  createdAt: string;
}

export interface Budget {
  id: Id;
  orgId: Id;
  number: string;
  clientId: Id;
  vehicleId: Id;
  description: string;
  validUntil: string;
  totalCents: number;
  status: "open" | "approved" | "expired" | "cancelled";
  createdAt: string;
}

export interface BudgetInput {
  clientId: Id;
  vehicleId: Id;
  description: string;
  validUntil: string;
  totalCents: number;
}

export interface BudgetOutput extends Budget {}

export interface BudgetItem {
  id: Id;
  orgId: Id;
  orderId: Id;
  quantity: number;
  description: string;
  responsible: string;
  sector: string;
  unitPriceCents: number;
  approval: Approval;
  createdAt: string;
}

export type OptionDomain = "situation" | "location" | "sector" | "payment_method";

export interface SettingOption {
  id: Id;
  orgId: Id;
  domain: OptionDomain;
  name: string;
  active: boolean;
}

export interface Appointment {
  id: Id;
  orgId: Id;
  title: string;
  startsAt: string;
  endsAt: string;
  responsible: string;
  plate: string;
  channel: "sms" | "email" | "none";
  notes: string;
}

export interface FinancialAccount {
  id: Id;
  orgId: Id;
  kind: "payable" | "receivable";
  description: string;
  amountCents: number;
  dueAt: string;
  status: "open" | "paid" | "overdue";
}

export type CashRegisterStatus = "closed" | "open";

export interface CashRegister {
  id: Id;
  orgId: Id;
  status: CashRegisterStatus;
  openingAmountCents: number;
  closingAmountCents: number | null;
  openedAt: string;
  closedAt: string | null;
  notes: string;
  createdAt: string;
}

export interface CashRegisterInput
  extends Omit<CashRegister, "id" | "orgId" | "createdAt"> {}

export type CashMovementType = "opening" | "sale" | "expense" | "withdrawal" | "deposit" | "closing" | "receita" | "despesa" | "sangria" | "suprimento";

export interface CashMovement {
  id: Id;
  orgId: Id;
  registerId: Id;
  type: CashMovementType;
  description: string;
  amountCents: number;
  paymentMethod: string | null;
  reference: string | null;
  notes: string | null;
  clientId?: Id | null;
  serviceOrderId?: Id | null;
  saleId?: Id | null;
  createdAt: string;
}

export interface CashMovementInput
  extends Omit<CashMovement, "id" | "orgId" | "registerId" | "createdAt"> {}

export type SaleItemKind = "product" | "service" | "manual";

export interface SalePayment {
  method: string;
  amountCents: number;
}

export interface SaleItem {
  id: Id;
  orgId: Id;
  saleId: Id;
  kind: SaleItemKind;
  catalogId: Id | null;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  createdAt: string;
}

export interface SaleItemInput {
  kind: SaleItemKind;
  catalogId?: Id | null;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
}

export interface Sale {
  id: Id;
  orgId: Id;
  number: string;
  clientId: Id;
  serviceOrderId: Id | null;
  cashMovementId: Id | null;
  operatorId: Id | null;
  payments: SalePayment[];
  totalCents: number;
  status: "completed" | "cancelled";
  soldAt: string;
  createdAt: string;
  items: SaleItem[];
}

export interface SaleInput {
  clientId: Id;
  serviceOrderId?: Id | null;
  description: string;
  totalCents: number;
  payments: SalePayment[];
  items: SaleItemInput[];
  paymentMethod: string;
  reference?: string | null;
  notes?: string | null;
}

export interface SaleResult {
  sale: Sale;
  movement: CashMovement;
}

export type PartStatus = "requested" | "received" | "cancelled";

export interface Supplier {
  id: Id;
  orgId: Id;
  name: string;
  tradeName?: string;
  document: string;
  email?: string;
  phone?: string;
  address?: Address;
  contactPerson?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
}

export interface SupplierInput extends Omit<Supplier, "id" | "orgId" | "createdAt"> {}

export type PurchaseOrderStatus = "open" | "received" | "cancelled";

export interface PurchaseOrder {
  id: Id;
  orgId: Id;
  supplierId: Id;
  number: string;
  status: PurchaseOrderStatus;
  description?: string;
  totalCents: number;
  expectedAt?: string;
  receivedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface PurchaseOrderInput
  extends Omit<PurchaseOrder, "id" | "orgId" | "number" | "status" | "totalCents" | "createdAt"> {}

export interface PurchaseOrderItem {
  id: Id;
  orgId: Id;
  purchaseOrderId: Id;
  catalogItemId?: Id;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  receivedQuantity: number;
  createdAt: string;
}

export interface PurchaseOrderItemInput
  extends Omit<PurchaseOrderItem, "id" | "orgId" | "purchaseOrderId" | "createdAt"> {}

export type StockMovementType = "entry" | "exit" | "adjustment";

export interface StockMovement {
  id: Id;
  orgId: Id;
  catalogItemId: Id;
  type: StockMovementType;
  quantity: number;
  unitCostCents?: number;
  totalCents?: number;
  reason?: string;
  referenceId?: Id; // purchaseOrderId or serviceOrderId
  referenceType?: "purchase_order" | "service_order" | "manual";
  createdAt: string;
}

export interface StockMovementInput
  extends Omit<StockMovement, "id" | "orgId" | "createdAt"> {}

export type NFeImportStatus = "pending" | "processed" | "error";

export interface NFePurchaseImport {
  id: Id;
  orgId: Id;
  fileName: string;
  accessKey: string;
  status: NFeImportStatus;
  supplierCnpj?: string;
  supplierName?: string;
  totalCents: number;
  itemsCount: number;
  importedAt: string;
  errorMessage?: string;
  createdAt: string;
}

export interface NFePurchaseImportInput
  extends Omit<NFePurchaseImport, "id" | "orgId" | "createdAt"> {}

export interface NFePurchaseItemImport {
  id: Id;
  orgId: Id;
  importId: Id;
  code: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  ncm?: string;
  cfop?: string;
  createdAt: string;
}

export interface NFePurchaseItemImportInput
  extends Omit<NFePurchaseItemImport, "id" | "orgId" | "importId" | "createdAt"> {}

export interface PartRequest {
  id: Id;
  orgId: Id;
  orderId: Id;
  description: string;
  quantity: number;
  supplier: string;
  expectedAt: string;
  status: PartStatus;
  createdAt: string;
}

export interface PartRequestInput
  extends Omit<PartRequest, "id" | "orgId" | "orderId" | "status" | "createdAt"> {}

export type ChecklistResult = "ok" | "attention" | "fail";

export interface ChecklistAnswer {
  id: Id;
  orgId: Id;
  orderId: Id;
  template: string;
  item: string;
  result: ChecklistResult;
  notes: string;
  createdAt: string;
}

export interface ChecklistAnswerInput
  extends Omit<ChecklistAnswer, "id" | "orgId" | "orderId" | "createdAt"> {}

export interface Photo {
  id: Id;
  orgId: Id;
  orderId: Id;
  title: string;
  caption: string;
  dataUrl: string;
  createdAt: string;
}

export interface PhotoInput {
  title: string;
  caption: string;
  dataUrl: string;
}

export interface OrderAnalysis {
  orderId: Id;
  entryAt: string;
  forecastAt: string;
  closedAt: string | null;
  elapsedMinutes: number;
  itemCount: number;
  pendingCount: number;
  totalCents: number;
  approvedCents: number;
  responsible: string;
  situation: string;
}

export type CatalogKind = "service" | "product";

export interface CatalogItem {
  id: Id;
  orgId: Id;
  kind: CatalogKind;
  code: string;
  barcode?: string;
  name: string;
  description: string;
  /** Preço de venda (serviços e produtos). */
  priceCents: number;
  active: boolean;
  createdAt: string;
  /** Campos de produto: custo de aquisição, estoque atual e estoque mínimo. */
  costCents?: number;
  stockQty?: number;
  minStockQty?: number;
}

export interface CatalogInput
  extends Omit<CatalogItem, "id" | "orgId" | "createdAt"> {}

export type SendChannel = "email" | "whatsapp" | "link";

export interface OrderSend {
  id: Id;
  orgId: Id;
  orderId: Id;
  channel: SendChannel;
  recipient: string;
  sentAt: string;
  status: "sent" | "failed";
}

export interface SendInput {
  channel: SendChannel;
  recipient: string;
}

export interface Payment {
  id: Id;
  orgId: Id;
  orderId: Id;
  totalCents: number;
  discountPercent: number;
  interestPercent: number;
  installments: number;
  method: string;
  status: "pending" | "paid";
  createdAt: string;
}

export interface PaymentInput {
  totalCents: number;
  discountPercent: number;
  interestPercent: number;
  installments: number;
  method: string;
}

export type NPSScore = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface NPS {
  id: Id;
  orgId: Id;
  clientId: Id;
  score: NPSScore;
  comment?: string;
  createdAt: string;
}

export interface NPSInput {
  clientId: Id;
  score: NPSScore;
  comment?: string;
}

export type NFeStatus = "autorizada" | "cancelada" | "rejeitada" | "pendente";

export type NFeType = "nfe" | "nfse" | "nfce";

export interface NFe {
  id: Id;
  orgId: Id;
  orderId: Id | null;
  type: NFeType;
  status: NFeStatus;
  number: string;
  series: string;
  accessKey: string;
  emissionDate: string;
  totalCents: number;
  xmlContent: string | null;
  createdAt: string;
}

export interface NFeInput {
  orderId: Id | null;
  type: NFeType;
  description: string;
  totalCents: number;
}


export interface Summary {
  openOrders: number;
  awaitingParts: number;
  deliveredThisWeek: number;
  budgetPendingCents: number;
  clients: number;
  vehicles: number;
}

export interface OnboardingInput {
  name: string;
  ownerName: string;
  email: string;
  phone: string;
  document: string;
  /** Usado somente pelo backend real; o modo demo ignora. */
  password?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface OrganizationInput {
  name: string;
  email: string;
  phone: string;
  document: string;
  website: string;
  address: Address;
  logo: string;
  plan?: PlanType;
  planStatus?: "active" | "past_due" | "canceled" | "trial";
}

export interface MemberInput {
  name: string;
  email: string;
  role: Role;
  password: string;
}

export interface MemberUpdateInput {
  name?: string;
  email?: string;
  role?: Role;
  active?: boolean;
  password?: string;
  moduleAccess?: Record<string, boolean>;
}

export interface MemberPasswordResetResult {
  temporaryPassword: string;
}

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface PasswordResetRequestInput {
  email: string;
}

export interface PasswordResetInput {
  password: string;
  confirmPassword: string;
}

export interface ClientInput extends Omit<Client, "id" | "orgId" | "createdAt"> {}

export interface VehicleInput extends Omit<Vehicle, "id" | "orgId" | "createdAt"> {}

export interface ServiceOrderInput extends Omit<ServiceOrder, "id" | "orgId" | "number" | "status" | "createdAt"> {}

export interface BudgetItemInput extends Omit<BudgetItem, "id" | "orgId" | "orderId" | "approval" | "createdAt"> {}

export interface DataStore {
  getSession(): Promise<Session | null>;
  onboarding(input: OnboardingInput): Promise<Session>;
  login(input: LoginInput): Promise<Session>;
  changePassword(input: PasswordChangeInput): Promise<Session>;
  requestPasswordReset(input: PasswordResetRequestInput): Promise<{ sent: boolean }>;
  resetPassword(input: PasswordResetInput): Promise<{ reset: boolean }>;
  logout(): Promise<void>;

  listOptions(domain: OptionDomain): Promise<SettingOption[]>;
  listTeam(): Promise<Member[]>;
  listTeamAll(): Promise<Member[]>;
  updateOrganization(input: OrganizationInput): Promise<Organization>;
  listOrganizations(): Promise<Organization[]>;
  createOrganization(input: OrganizationInput): Promise<Organization>;
  updateOrganizationStatus(id: Id, status: OrganizationStatus): Promise<Organization>;
  setOrganizationPlan(id: Id, plan: PlanType, planStatus: "active" | "past_due" | "canceled" | "trial"): Promise<Organization>;
  deleteOrganization(id: Id): Promise<void>;
  addMember(input: MemberInput): Promise<Member>;
  updateMember(id: Id, input: MemberUpdateInput): Promise<Member>;
  resetMemberPassword(id: Id): Promise<MemberPasswordResetResult>;
  setMemberRole(id: Id, role: Role): Promise<Member>;
  setMemberActive(id: Id, active: boolean): Promise<Member>;
  removeMember(id: Id): Promise<void>;
  setMemberModuleAccess(id: Id, access: Record<string, boolean>): Promise<Member>;

  listClients(query?: string): Promise<Client[]>;
  getClient(id: Id): Promise<Client | null>;
  createClient(input: ClientInput): Promise<Client>;
  updateClient(id: Id, input: ClientInput): Promise<Client>;

  listVehicles(query?: string): Promise<Vehicle[]>;
  getVehicle(id: Id): Promise<Vehicle | null>;
  createVehicle(input: VehicleInput): Promise<Vehicle>;

  listServiceOrders(query?: string): Promise<ServiceOrder[]>;
  getServiceOrder(id: Id): Promise<ServiceOrder | null>;
  createServiceOrder(input: ServiceOrderInput): Promise<ServiceOrder>;
  updateServiceOrder(id: Id, input: ServiceOrderInput): Promise<ServiceOrder>;

  listBudgetItems(orderId: Id): Promise<BudgetItem[]>;
  addBudgetItem(orderId: Id, input: BudgetItemInput): Promise<BudgetItem>;
  updateBudgetItem(orderId: Id, itemId: Id, input: BudgetItemInput): Promise<BudgetItem>;
  removeBudgetItem(orderId: Id, itemId: Id): Promise<void>;
  setItemApproval(orderId: Id, itemId: Id, approval: Approval): Promise<BudgetItem>;
  setOrderStatus(orderId: Id, status: OrderStatus): Promise<ServiceOrder>;

  listPartRequests(orderId: Id): Promise<PartRequest[]>;
  addPartRequest(orderId: Id, input: PartRequestInput): Promise<PartRequest>;
  setPartRequestStatus(orderId: Id, requestId: Id, status: PartStatus): Promise<PartRequest>;

  listChecklistAnswers(orderId: Id): Promise<ChecklistAnswer[]>;
  saveChecklistAnswers(orderId: Id, inputs: ChecklistAnswerInput[]): Promise<ChecklistAnswer[]>;

  listPhotos(orderId: Id): Promise<Photo[]>;
  addPhoto(orderId: Id, input: PhotoInput): Promise<Photo>;
  removePhoto(orderId: Id, photoId: Id): Promise<void>;

  getOrderAnalysis(orderId: Id): Promise<OrderAnalysis | null>;

  listOrderSends(orderId: Id): Promise<OrderSend[]>;
  sendOrder(orderId: Id, input: SendInput): Promise<OrderSend>;

  getPayment(orderId: Id): Promise<Payment | null>;
  savePayment(orderId: Id, input: PaymentInput): Promise<Payment>;

  listCatalog(kind: CatalogKind): Promise<CatalogItem[]>;
  createCatalogItem(input: CatalogInput): Promise<CatalogItem>;
  updateCatalogItem(id: Id, input: CatalogInput): Promise<CatalogItem>;
  setCatalogActive(id: Id, active: boolean): Promise<CatalogItem>;
  deleteCatalogItem(kind: CatalogKind, id: Id): Promise<void>;

  listSuppliers(): Promise<Supplier[]>;
  createSupplier(input: SupplierInput): Promise<Supplier>;
  updateSupplier(id: Id, input: SupplierInput): Promise<Supplier>;
  setSupplierActive(id: Id, active: boolean): Promise<Supplier>;

  listPurchaseOrders(): Promise<PurchaseOrder[]>;
  createPurchaseOrder(input: PurchaseOrderInput): Promise<PurchaseOrder>;
  updatePurchaseOrderStatus(id: Id, status: PurchaseOrderStatus): Promise<PurchaseOrder>;

  listPurchaseOrderItems(purchaseOrderId: Id): Promise<PurchaseOrderItem[]>;
  addPurchaseOrderItem(purchaseOrderId: Id, input: PurchaseOrderItemInput): Promise<PurchaseOrderItem>;
  receivePurchaseOrderItem(itemId: Id, receivedQuantity: number): Promise<PurchaseOrderItem>;

  listStockMovements(catalogItemId?: Id): Promise<StockMovement[]>;
  stockAdjustment(input: StockMovementInput): Promise<StockMovement>;

  listNFePurchaseImports(): Promise<NFePurchaseImport[]>;
  importNFePurchase(input: { fileName: string; xmlContent: string }): Promise<NFePurchaseImport>;

  listBudgets(): Promise<Budget[]>;
  getBudget(id: Id): Promise<Budget | null>;
  createBudget(input: BudgetInput): Promise<Budget>;
  updateBudget(id: Id, input: BudgetInput): Promise<Budget>;
  listNFePurchaseImportItems(importId: Id): Promise<NFePurchaseItemImport[]>;
  confirmNFePurchaseImport(importId: Id): Promise<NFePurchaseImport>;

  listAppointments(): Promise<Appointment[]>;
  listAccounts(): Promise<FinancialAccount[]>;
  createAccount(input: Omit<FinancialAccount, "id" | "orgId">): Promise<FinancialAccount>;
  setAccountStatus(id: Id, status: FinancialAccount["status"]): Promise<FinancialAccount>;

  getCashRegister(): Promise<CashRegister | null>;
  openCashRegister(input: { openingAmountCents: number; notes: string }): Promise<CashRegister>;
  closeCashRegister(input: { closingAmountCents: number; notes: string }): Promise<CashRegister>;
  listCashMovements(): Promise<CashMovement[]>;
  addCashMovement(input: CashMovementInput): Promise<CashMovement>;

  listSales(): Promise<Sale[]>;
  createSale(input: SaleInput): Promise<SaleResult>;

  listNFe(): Promise<NFe[]>;
  createNFe(input: NFeInput): Promise<NFe>;
  cancelNFe(id: Id): Promise<NFe>;

  listNPS(): Promise<NPS[]>;
  saveNPS(input: NPSInput): Promise<NPS>;

  createOption(domain: OptionDomain, name: string): Promise<SettingOption>;
  setOptionActive(id: Id, active: boolean): Promise<SettingOption>;
  getSummary(): Promise<Summary>;
}
