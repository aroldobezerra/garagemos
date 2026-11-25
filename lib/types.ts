export type Id = string;

export type Role = "owner" | "manager" | "technician";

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
  createdAt: string;
}

export interface Member {
  id: Id;
  orgId: Id;
  name: string;
  email: string;
  role: Role;
  active: boolean;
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

export type PartStatus = "requested" | "received" | "cancelled";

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
}

export interface MemberInput {
  name: string;
  email: string;
  role: Role;
}

export interface ClientInput extends Omit<Client, "id" | "orgId" | "createdAt"> {}

export interface VehicleInput extends Omit<Vehicle, "id" | "orgId" | "createdAt"> {}

export interface ServiceOrderInput extends Omit<ServiceOrder, "id" | "orgId" | "number" | "status" | "createdAt"> {}

export interface BudgetItemInput extends Omit<BudgetItem, "id" | "orgId" | "orderId" | "approval" | "createdAt"> {}

export interface DataStore {
  getSession(): Promise<Session | null>;
  onboarding(input: OnboardingInput): Promise<Session>;
  login(input: LoginInput): Promise<Session>;
  logout(): Promise<void>;

  listOptions(domain: OptionDomain): Promise<SettingOption[]>;
  listTeam(): Promise<Member[]>;
  listTeamAll(): Promise<Member[]>;
  updateOrganization(input: OrganizationInput): Promise<Organization>;
  addMember(input: MemberInput): Promise<Member>;
  setMemberRole(id: Id, role: Role): Promise<Member>;
  setMemberActive(id: Id, active: boolean): Promise<Member>;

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
  setCatalogActive(id: Id, active: boolean): Promise<CatalogItem>;

  listAppointments(): Promise<Appointment[]>;
  listAccounts(): Promise<FinancialAccount[]>;
  createAccount(input: Omit<FinancialAccount, "id" | "orgId">): Promise<FinancialAccount>;
  setAccountStatus(id: Id, status: FinancialAccount["status"]): Promise<FinancialAccount>;
  createOption(domain: OptionDomain, name: string): Promise<SettingOption>;
  setOptionActive(id: Id, active: boolean): Promise<SettingOption>;
  getSummary(): Promise<Summary>;
}
