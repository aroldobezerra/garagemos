import {
  DEMO_ORG_ID,
  emptyAddress,
  seedAccounts,
  seedAppointments,
  seedBudgetItems,
  seedCatalog,
  seedChecklistAnswers,
  seedClients,
  seedMembers,
  seedOptions,
  seedOrderSends,
  seedOrders,
  seedOrg,
  seedPartRequests,
  seedPayments,
  seedPhotos,
  seedVehicles,
} from "./seed";
import { checkDemoAdminPassword, DEMO_ADMIN_EMAIL } from "./demo-admin";
import { DEMO_LOGIN_EMAIL } from "./demo-account";
import type {
  Approval,
  Appointment,
  BudgetItem,
  BudgetItemInput,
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
  OnboardingInput,
  OptionDomain,
  OrganizationInput,
  OrderAnalysis,
  OrderSend,
  Organization,
  PartRequest,
  PartRequestInput,
  PartStatus,
  Payment,
  PaymentInput,
  Photo,
  Role,
  PhotoInput,
  SendInput,
  ServiceOrder,
  ServiceOrderInput,
  Session,
  SettingOption,
  Summary,
  Vehicle,
  VehicleInput,
} from "./types";

const STORAGE_KEY = "gestao-oficina:store:v1";

interface PersistedState {
  orgs: Organization[];
  members: Member[];
  clients: Client[];
  vehicles: Vehicle[];
  orders: ServiceOrder[];
  items: BudgetItem[];
  options: SettingOption[];
  appointments: Appointment[];
  accounts: FinancialAccount[];
  partRequests: PartRequest[];
  checklists: ChecklistAnswer[];
  photos: Photo[];
  sends: OrderSend[];
  payments: Payment[];
  catalog: CatalogItem[];
  sessionOrgId?: Id;
  sessionMemberId?: Id;
}

function newId(prefix: string): string {
  const uuid = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}_${uuid}`;
}

function freshState(): PersistedState {
  return {
    orgs: [{ ...seedOrg, address: { ...emptyAddress, ...seedOrg.address } }],
    members: seedMembers.map((m) => ({ ...m })),
    clients: seedClients.map((c) => ({ ...c, phones: [...c.phones], address: { ...c.address } })),
    vehicles: seedVehicles.map((v) => ({ ...v })),
    orders: seedOrders.map((o) => ({ ...o })),
    items: seedBudgetItems.map((i) => ({ ...i })),
    options: seedOptions.map((o) => ({ ...o })),
    appointments: seedAppointments.map((a) => ({ ...a })),
    accounts: seedAccounts.map((a) => ({ ...a })),
    partRequests: seedPartRequests.map((p) => ({ ...p })),
    checklists: seedChecklistAnswers.map((c) => ({ ...c })),
    photos: seedPhotos.map((p) => ({ ...p })),
    sends: seedOrderSends.map((s) => ({ ...s })),
    payments: seedPayments.map((p) => ({ ...p })),
    catalog: seedCatalog.map((item) => ({ ...item })),
  };
}

function optionsFor(orgId: Id, template: SettingOption[]): SettingOption[] {
  return template.map((option) => ({
    ...option,
    id: newId("opt"),
    orgId,
  }));
}

function titleFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "usuário";
  return local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Usuário";
}

/** Implementação temporária com as mesmas assinaturas da camada de backend. */
export class FakeDataStore implements DataStore {
  private read(): PersistedState {
    if (typeof window === "undefined") return freshState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const state = freshState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        return state;
      }
      const parsed = JSON.parse(raw) as PersistedState;
      if (!parsed.orgs?.length) return freshState();
      const base = freshState();
      parsed.partRequests ??= base.partRequests;
      parsed.checklists ??= base.checklists;
      parsed.photos ??= base.photos;
      parsed.sends ??= base.sends;
      parsed.payments ??= base.payments;
      parsed.catalog ??= base.catalog;
      return parsed;
    } catch {
      return freshState();
    }
  }

  private write(state: PersistedState): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      throw new Error("Não foi possível salvar: o armazenamento local está cheio. Use imagens menores.");
    }
  }

  private current(state: PersistedState): { org: Organization; member: Member } | null {
    if (!state.sessionOrgId || !state.sessionMemberId) return null;
    const org = state.orgs.find((o) => o.id === state.sessionOrgId);
    const member = state.members.find((m) => m.id === state.sessionMemberId && m.orgId === org?.id && m.active);
    return org && member ? { org, member } : null;
  }

  async getSession(): Promise<Session | null> {
    return this.current(this.read());
  }

  async onboarding(input: OnboardingInput): Promise<Session> {
    const state = this.read();
    const org: Organization = {
      id: newId("org"),
      name: input.name,
      email: input.email,
      phone: input.phone,
      document: input.document,
      website: "",
      address: { ...emptyAddress },
      logo: "",
      createdAt: new Date().toISOString(),
    };
    const member: Member = {
      id: newId("mem"),
      orgId: org.id,
      name: titleFromEmail(input.email),
      email: input.email,
      role: "owner",
      active: true,
    };
    state.orgs.push(org);
    state.members.push(member);
    state.options.push(...optionsFor(org.id, seedOptions.filter((o) => o.orgId === DEMO_ORG_ID)));
    state.sessionOrgId = org.id;
    state.sessionMemberId = member.id;
    this.write(state);
    return { org, member };
  }

  async login(input: LoginInput): Promise<Session> {
    const email = input.email.trim().toLowerCase();
    if (email !== DEMO_ADMIN_EMAIL.toLowerCase() && input.password.length < 6) {
      throw new Error("Use uma senha com pelo menos 6 caracteres.");
    }
    if (!(await checkDemoAdminPassword(input.email, input.password))) {
      throw new Error("Senha incorreta para esta conta.");
    }
    const state = this.read();
    const isDemoOwner = email === DEMO_LOGIN_EMAIL;
    let member = state.members.find((m) => m.email.toLowerCase() === email && m.active);
    if (!member) {
      member = {
        id: newId("mem"),
        orgId: DEMO_ORG_ID,
        name: titleFromEmail(input.email),
        email: input.email,
        role: isDemoOwner ? "owner" : "technician",
        active: true,
      };
      state.members.push(member);
    } else if (isDemoOwner && member.role !== "owner") {
      // Estado antigo pode ter criado a conta demo como técnica; normaliza no login.
      member.role = "owner";
    }
    const org = state.orgs.find((o) => o.id === member!.orgId) ?? state.orgs[0]!;
    state.sessionOrgId = org.id;
    state.sessionMemberId = member.id;
    this.write(state);
    return { org, member };
  }

  async logout(): Promise<void> {
    const state = this.read();
    delete state.sessionOrgId;
    delete state.sessionMemberId;
    this.write(state);
  }

  async listOptions(domain: OptionDomain): Promise<SettingOption[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.options.filter((o) => o.orgId === orgId && o.domain === domain && o.active);
  }

  async listTeam(): Promise<Member[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.members.filter((m) => m.orgId === orgId && m.active);
  }

  async listTeamAll(): Promise<Member[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.members.filter((m) => m.orgId === orgId);
  }

  async updateOrganization(input: OrganizationInput): Promise<Organization> {
    const state = this.read();
    const current = this.current(state);
    if (!current) throw new Error("Entre na sua conta para continuar.");
    if (!input.name.trim()) throw new Error("Informe o nome da oficina.");
    const org: Organization = {
      ...current.org,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      document: input.document.trim(),
      website: input.website.trim(),
      address: { ...input.address },
      logo: input.logo,
    };
    state.orgs = state.orgs.map((item) => (item.id === org.id ? org : item));
    this.write(state);
    return org;
  }

  async addMember(input: MemberInput): Promise<Member> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const email = input.email.trim().toLowerCase();
    if (!input.name.trim() || !email || !email.includes("@")) {
      throw new Error("Informe nome e e-mail válidos.");
    }
    if (state.members.some((m) => m.orgId === orgId && m.email.toLowerCase() === email)) {
      throw new Error("Este e-mail já pertence à equipe.");
    }
    const member: Member = {
      id: newId("mem"),
      orgId,
      name: input.name.trim(),
      email,
      role: input.role,
      active: true,
    };
    state.members.push(member);
    this.write(state);
    return member;
  }

  async setMemberRole(id: Id, role: Role): Promise<Member> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const member = state.members.find((m) => m.id === id && m.orgId === orgId);
    if (!member) throw new Error("Membro não encontrado.");
    if (member.role === "owner" && role !== "owner") {
      throw new Error("O dono da oficina mantém o acesso de administrador.");
    }
    member.role = role;
    this.write(state);
    return { ...member };
  }

  async setMemberActive(id: Id, active: boolean): Promise<Member> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const member = state.members.find((m) => m.id === id && m.orgId === orgId);
    if (!member) throw new Error("Membro não encontrado.");
    if (!active && member.role === "owner") throw new Error("O dono da oficina não pode ser desativado.");
    member.active = active;
    this.write(state);
    return { ...member };
  }

  async listClients(query = ""): Promise<Client[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return state.clients
      .filter((c) => c.orgId === orgId)
      .filter((c) => {
        if (!q) return true;
        const plate = state.vehicles.find((v) => v.clientId === c.id)?.plate ?? "";
        return [c.name, c.tradeName, c.document, c.address.street, c.address.city, plate]
          .join(" ")
          .toLocaleLowerCase("pt-BR")
          .includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  async getClient(id: Id): Promise<Client | null> {
    const state = this.read();
    return state.clients.find((c) => c.id === id) ?? null;
  }

  async createClient(input: ClientInput): Promise<Client> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const client: Client = {
      ...input,
      phones: [...input.phones],
      address: { ...input.address },
      id: newId("cli"),
      orgId,
      createdAt: new Date().toISOString(),
    };
    state.clients.unshift(client);
    this.write(state);
    return client;
  }

  async updateClient(id: Id, input: ClientInput): Promise<Client> {
    const state = this.read();
    const index = state.clients.findIndex((c) => c.id === id);
    if (index < 0) throw new Error("Cliente não encontrado.");
    const current = state.clients[index]!;
    const updated: Client = {
      ...current,
      ...input,
      phones: [...input.phones],
      address: { ...input.address },
      id: current.id,
      orgId: current.orgId,
      createdAt: current.createdAt,
    };
    state.clients[index] = updated;
    this.write(state);
    return { ...updated };
  }

  async listVehicles(query = ""): Promise<Vehicle[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return state.vehicles
      .filter((v) => v.orgId === orgId)
      .filter((v) => {
        if (!q) return true;
        const client = state.clients.find((c) => c.id === v.clientId)?.name ?? "";
        return [v.plate, v.brand, v.model, v.fleet, client].join(" ").toLocaleLowerCase("pt-BR").includes(q);
      })
      .sort((a, b) => a.plate.localeCompare(b.plate, "pt-BR"));
  }

  async getVehicle(id: Id): Promise<Vehicle | null> {
    const state = this.read();
    return state.vehicles.find((v) => v.id === id) ?? null;
  }

  async createVehicle(input: VehicleInput): Promise<Vehicle> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const vehicle: Vehicle = { ...input, id: newId("veh"), orgId, createdAt: new Date().toISOString() };
    state.vehicles.unshift(vehicle);
    this.write(state);
    return vehicle;
  }

  async listServiceOrders(query = ""): Promise<ServiceOrder[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return state.orders
      .filter((o) => o.orgId === orgId)
      .filter((o) => {
        if (!q) return true;
        const client = state.clients.find((c) => c.id === o.clientId)?.name ?? "";
        const plate = state.vehicles.find((v) => v.id === o.vehicleId)?.plate ?? "";
        return [o.number, client, plate, o.situation].join(" ").toLocaleLowerCase("pt-BR").includes(q);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getServiceOrder(id: Id): Promise<ServiceOrder | null> {
    const state = this.read();
    return state.orders.find((o) => o.id === id) ?? null;
  }

  async createServiceOrder(input: ServiceOrderInput): Promise<ServiceOrder> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const highest = state.orders
      .filter((o) => o.orgId === orgId)
      .reduce((max, o) => Math.max(max, Number(o.number.replace(/\D/g, "")) || 0), 0);
    const order: ServiceOrder = {
      ...input,
      id: newId("os"),
      orgId,
      number: `OS-${String(highest + 1).padStart(4, "0")}`,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    state.orders.unshift(order);
    this.write(state);
    return order;
  }

  async updateServiceOrder(id: Id, input: ServiceOrderInput): Promise<ServiceOrder> {
    const state = this.read();
    const index = state.orders.findIndex((o) => o.id === id);
    if (index < 0) throw new Error("Ordem de serviço não encontrada.");
    const current = state.orders[index]!;
    const updated: ServiceOrder = {
      ...current,
      ...input,
      id: current.id,
      orgId: current.orgId,
      number: current.number,
      status: current.status,
      createdAt: current.createdAt,
    };
    state.orders[index] = updated;
    this.write(state);
    return { ...updated };
  }

  async listBudgetItems(orderId: Id): Promise<BudgetItem[]> {
    const state = this.read();
    return state.items
      .filter((i) => i.orderId === orderId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async addBudgetItem(orderId: Id, input: BudgetItemInput): Promise<BudgetItem> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const item: BudgetItem = {
      ...input,
      id: newId("item"),
      orgId,
      orderId,
      approval: "pending",
      createdAt: new Date().toISOString(),
    };
    state.items.push(item);
    this.write(state);
    return item;
  }

  async updateBudgetItem(orderId: Id, itemId: Id, input: BudgetItemInput): Promise<BudgetItem> {
    const state = this.read();
    const index = state.items.findIndex((i) => i.id === itemId && i.orderId === orderId);
    if (index < 0) throw new Error("Item não encontrado.");
    const item: BudgetItem = { ...state.items[index]!, ...input };
    state.items[index] = item;
    this.write(state);
    return item;
  }

  async removeBudgetItem(orderId: Id, itemId: Id): Promise<void> {
    const state = this.read();
    state.items = state.items.filter((i) => !(i.id === itemId && i.orderId === orderId));
    this.write(state);
  }

  async setItemApproval(orderId: Id, itemId: Id, approval: Approval): Promise<BudgetItem> {
    const state = this.read();
    const item = state.items.find((i) => i.id === itemId && i.orderId === orderId);
    if (!item) throw new Error("Item não encontrado.");
    item.approval = approval;
    this.write(state);
    return { ...item };
  }

  async setOrderStatus(orderId: Id, status: ServiceOrder["status"]): Promise<ServiceOrder> {
    const state = this.read();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error("Ordem não encontrada.");
    order.status = status;
    this.write(state);
    return { ...order };
  }

  async listPartRequests(orderId: Id): Promise<PartRequest[]> {
    const state = this.read();
    return state.partRequests
      .filter((part) => part.orderId === orderId)
      .sort((a, b) => a.expectedAt.localeCompare(b.expectedAt));
  }

  async addPartRequest(orderId: Id, input: PartRequestInput): Promise<PartRequest> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const request: PartRequest = {
      ...input,
      id: newId("part"),
      orgId,
      orderId,
      status: "requested",
      createdAt: new Date().toISOString(),
    };
    state.partRequests.unshift(request);
    this.write(state);
    return request;
  }

  async setPartRequestStatus(orderId: Id, requestId: Id, status: PartStatus): Promise<PartRequest> {
    const state = this.read();
    const request = state.partRequests.find((p) => p.id === requestId && p.orderId === orderId);
    if (!request) throw new Error("Solicitação não encontrada.");
    request.status = status;
    this.write(state);
    return { ...request };
  }

  async listChecklistAnswers(orderId: Id): Promise<ChecklistAnswer[]> {
    const state = this.read();
    return state.checklists.filter((answer) => answer.orderId === orderId);
  }

  async saveChecklistAnswers(orderId: Id, inputs: ChecklistAnswerInput[]): Promise<ChecklistAnswer[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    state.checklists = state.checklists.filter((answer) => answer.orderId !== orderId);
    const saved = inputs.map((input) => ({
      ...input,
      id: newId("chk"),
      orgId,
      orderId,
      createdAt: new Date().toISOString(),
    }));
    state.checklists.push(...saved);
    this.write(state);
    return saved;
  }

  async listPhotos(orderId: Id): Promise<Photo[]> {
    const state = this.read();
    return state.photos.filter((photo) => photo.orderId === orderId);
  }

  async addPhoto(orderId: Id, input: PhotoInput): Promise<Photo> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const photo: Photo = {
      ...input,
      id: newId("photo"),
      orgId,
      orderId,
      createdAt: new Date().toISOString(),
    };
    state.photos.unshift(photo);
    this.write(state);
    return photo;
  }

  async removePhoto(orderId: Id, photoId: Id): Promise<void> {
    const state = this.read();
    state.photos = state.photos.filter((photo) => !(photo.id === photoId && photo.orderId === orderId));
    this.write(state);
  }

  async getOrderAnalysis(orderId: Id): Promise<OrderAnalysis | null> {
    const state = this.read();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    const items = state.items.filter((item) => item.orderId === orderId);
    const closedAt = order.status === "delivered" ? order.forecastAt : null;
    const end = closedAt ?? new Date().toISOString();
    const elapsedMinutes = Math.max(
      0,
      Math.round((new Date(end).getTime() - new Date(order.entryAt).getTime()) / 60000),
    );
    const team = state.members.find((member) => member.id === order.responsibleId);
    return {
      orderId,
      entryAt: order.entryAt,
      forecastAt: order.forecastAt,
      closedAt,
      elapsedMinutes,
      itemCount: items.length,
      pendingCount: items.filter((item) => item.approval === "pending").length,
      totalCents: items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0),
      approvedCents: items
        .filter((item) => item.approval === "approved")
        .reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0),
      responsible: team?.name ?? "—",
      situation: order.situation,
    };
  }

  async listOrderSends(orderId: Id): Promise<OrderSend[]> {
    const state = this.read();
    return state.sends
      .filter((send) => send.orderId === orderId)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  }

  async sendOrder(orderId: Id, input: SendInput): Promise<OrderSend> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const send: OrderSend = {
      ...input,
      id: newId("send"),
      orgId,
      orderId,
      sentAt: new Date().toISOString(),
      status: "sent",
    };
    state.sends.unshift(send);
    this.write(state);
    return send;
  }

  async getPayment(orderId: Id): Promise<Payment | null> {
    const state = this.read();
    return state.payments.find((payment) => payment.orderId === orderId) ?? null;
  }

  async savePayment(orderId: Id, input: PaymentInput): Promise<Payment> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const existing = state.payments.find((payment) => payment.orderId === orderId);
    if (existing) {
      Object.assign(existing, input);
      this.write(state);
      return { ...existing };
    }
    const payment: Payment = {
      ...input,
      id: newId("pay"),
      orgId,
      orderId,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    state.payments.unshift(payment);
    this.write(state);
    return payment;
  }

  async listCatalog(kind: CatalogKind): Promise<CatalogItem[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.catalog
      .filter((item) => item.orgId === orgId && item.kind === kind)
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }

  async createCatalogItem(input: CatalogInput): Promise<CatalogItem> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const item: CatalogItem = {
      ...input,
      id: newId("cat"),
      orgId,
      createdAt: new Date().toISOString(),
    };
    state.catalog.unshift(item);
    this.write(state);
    return item;
  }

  async setCatalogActive(id: Id, active: boolean): Promise<CatalogItem> {
    const state = this.read();
    const item = state.catalog.find((entry) => entry.id === id);
    if (!item) throw new Error("Item não encontrado.");
    item.active = active;
    this.write(state);
    return { ...item };
  }

  async listAppointments(): Promise<Appointment[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.appointments.filter((a) => a.orgId === orgId).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }

  async listAccounts(): Promise<FinancialAccount[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.accounts.filter((a) => a.orgId === orgId);
  }

  async createAccount(input: Omit<FinancialAccount, "id" | "orgId">): Promise<FinancialAccount> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const account: FinancialAccount = { ...input, id: newId("acc"), orgId };
    state.accounts.unshift(account);
    this.write(state);
    return account;
  }

  async setAccountStatus(id: Id, status: FinancialAccount["status"]): Promise<FinancialAccount> {
    const state = this.read();
    const account = state.accounts.find((item) => item.id === id);
    if (!account) throw new Error("Conta não encontrada.");
    account.status = status;
    this.write(state);
    return { ...account };
  }

  async createOption(domain: OptionDomain, name: string): Promise<SettingOption> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const option: SettingOption = { id: newId("opt"), orgId, domain, name, active: true };
    state.options.push(option);
    this.write(state);
    return option;
  }

  async setOptionActive(id: Id, active: boolean): Promise<SettingOption> {
    const state = this.read();
    const option = state.options.find((item) => item.id === id);
    if (!option) throw new Error("Opção não encontrada.");
    option.active = active;
    this.write(state);
    return { ...option };
  }

  async getSummary(): Promise<Summary> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const orders = state.orders.filter((o) => o.orgId === orgId);
    const clients = state.clients.filter((c) => c.orgId === orgId);
    const vehicles = state.vehicles.filter((v) => v.orgId === orgId);
    const orderIds = new Set(orders.map((o) => o.id));
    const pendingItems = state.items.filter((i) => i.orderId && orderIds.has(i.orderId) && i.approval === "pending");
    return {
      openOrders: orders.filter((o) => o.status === "open").length,
      awaitingParts: orders.filter((o) => o.situation === "Aguardando peças" && o.status !== "delivered").length,
      deliveredThisWeek: orders.filter((o) => o.status === "delivered").length,
      budgetPendingCents: pendingItems.reduce(
        (sum, item) => sum + item.quantity * item.unitPriceCents,
        0,
      ),
      clients: clients.length,
      vehicles: vehicles.length,
    };
  }
}

export const dataStore = new FakeDataStore();
