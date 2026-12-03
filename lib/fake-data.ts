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
import { resolveModuleAccess } from "./modules";
import { hashPassword, passwordSchema, verifyPassword, type PasswordDigest } from "./password";
import { normalizeRole } from "./roles";
import type {
  Approval,
  Appointment,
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
  SaleItem,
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
  MemberUpdateInput,
  MemberPasswordResetResult,
  NFe,
  NFeInput,
  NPS,
  NPSInput,
  Organization,
  OrganizationStatus,
  PlanType,
  OnboardingInput,
  OptionDomain,
  OrganizationInput,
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
  NFePurchaseImport,
  NFePurchaseImportInput,
  NFePurchaseItemImport,
  NFePurchaseItemImportInput,
  NFeImportStatus,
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
  cashRegisters: CashRegister[];
  cashMovements: CashMovement[];
  sales: Sale[];
  nFeList: NFe[];
  npsList: NPS[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  purchaseOrderItems: PurchaseOrderItem[];
  stockMovements: StockMovement[];
  nFePurchaseImports: NFePurchaseImport[];
  nFePurchaseImportItems: NFePurchaseItemImport[];
  budgets: Budget[];
  sessionOrgId?: Id;
  sessionMemberId?: Id;
  credentials?: Record<Id, { current: PasswordDigest }>;
  passwordResetEmail?: string;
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
    cashRegisters: [],
    cashMovements: [],
    sales: [],
    nFeList: [],
    npsList: [],
    suppliers: [],
    purchaseOrders: [],
    purchaseOrderItems: [],
    stockMovements: [],
    nFePurchaseImports: [],
    nFePurchaseImportItems: [],
    budgets: [],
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
    // SSR: retorna estado vazio (mesma estrutura) para evitar hydration mismatch.
    // O uso real só acontece no client via useEffect no DataProvider.
    if (typeof window === "undefined") {
      return {
        orgs: [],
        members: [],
        clients: [],
        vehicles: [],
        orders: [],
        items: [],
        options: [],
        appointments: [],
        accounts: [],
        partRequests: [],
        checklists: [],
        photos: [],
        sends: [],
        payments: [],
        catalog: [],
        cashRegisters: [],
        cashMovements: [],
        sales: [],
        nFeList: [],
        npsList: [],
        suppliers: [],
        purchaseOrders: [],
        purchaseOrderItems: [],
        stockMovements: [],
        nFePurchaseImports: [],
        nFePurchaseImportItems: [],
        budgets: [],
      };
    }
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
      parsed.members = (parsed.members ?? base.members).map((member) => {
        const isAdmin = member.email.trim().toLowerCase() === DEMO_ADMIN_EMAIL.toLowerCase();
        return {
          ...member,
          role: normalizeRole(member.role),
          platformAdmin: isAdmin ? true : member.platformAdmin,
        };
      });
      parsed.partRequests ??= base.partRequests;
      parsed.checklists ??= base.checklists;
      parsed.photos ??= base.photos;
      parsed.sends ??= base.sends;
      parsed.payments ??= base.payments;
      parsed.catalog ??= base.catalog;
      parsed.cashRegisters ??= base.cashRegisters;
      parsed.cashMovements ??= base.cashMovements;
      parsed.sales ??= base.sales;
      parsed.nFeList ??= base.nFeList;
      parsed.budgets ??= base.budgets;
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
      status: "active",
      plan: "starter",
      planStatus: "trial",
      createdAt: new Date().toISOString(),
    };
    const member: Member = {
      id: newId("mem"),
      orgId: org.id,
      name: input.ownerName?.trim() || titleFromEmail(input.email),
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
    const state = this.read();
    const isDemoOwner = email === DEMO_LOGIN_EMAIL;
    const isPlatformAdmin = email === DEMO_ADMIN_EMAIL.toLowerCase();
    let member = state.members.find((m) => m.email.toLowerCase() === email);
    if (member && !member.active) {
      throw new Error("Esta conta está desativada. Peça ao dono da oficina para reativá-la.");
    }
    if (!member) {
      member = {
        id: newId("mem"),
        orgId: DEMO_ORG_ID,
        name: titleFromEmail(input.email),
        email: input.email,
        role: isDemoOwner || isPlatformAdmin ? "owner" : "technician",
        active: true,
      };
      state.members.push(member);
    } else if ((isDemoOwner || isPlatformAdmin) && member.role !== "owner") {
      // Estado antigo pode ter criado a conta demo como técnica; normaliza no login.
      member.role = "owner";
    }
    member.platformAdmin = isPlatformAdmin;

    const credential = state.credentials?.[member.id];
    if (credential) {
      if (!(await verifyPassword(input.password, credential.current))) {
        throw new Error("Senha incorreta para esta conta.");
      }
    } else {
      if (!isPlatformAdmin && input.password.length < 6) {
        throw new Error("Use uma senha com pelo menos 6 caracteres.");
      }
      if (!(await checkDemoAdminPassword(input.email, input.password))) {
        throw new Error("Senha incorreta para esta conta.");
      }
      // Conta legada: a primeira senha usada passa a ser o hash local desta conta.
      const digest = await hashPassword(input.password);
      state.credentials = { ...state.credentials, [member.id]: { current: digest } };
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

  async changePassword(input: PasswordChangeInput): Promise<Session> {
    const parsed = passwordSchema.safeParse(input.newPassword);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Senha inválida.");
    if (input.newPassword !== input.confirmPassword) throw new Error("As senhas não coincidem.");

    const state = this.read();
    const current = this.current(state); // exige membro ativo e vínculo com a oficina
    if (!current) throw new Error("Entre na sua conta para alterar a senha.");
    const credential = state.credentials?.[current.member.id];
    if (!credential) throw new Error("Entre novamente para validar sua senha atual.");
    if (!(await verifyPassword(input.currentPassword, credential.current))) {
      throw new Error("Senha atual incorreta.");
    }
    if (await verifyPassword(parsed.data, credential.current)) {
      throw new Error("A nova senha não pode ser igual à senha atual.");
    }

    credential.current = await hashPassword(parsed.data);
    current.member.mustChangePassword = false;
    this.write(state);
    return { org: current.org, member: current.member };
  }

  async requestPasswordReset(input: PasswordResetRequestInput): Promise<{ sent: boolean }> {
    const email = input.email.trim().toLowerCase();
    const state = this.read();
    const member = state.members.find((m) => m.email.toLowerCase() === email && m.active);
    if (member) {
      state.passwordResetEmail = email;
      this.write(state);
    }
    // Mantém a mesma resposta para e-mails cadastrados e não cadastrados.
    return { sent: true };
  }

  async resetPassword(input: PasswordResetInput): Promise<{ reset: boolean }> {
    const parsed = passwordSchema.safeParse(input.password);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Senha inválida.");
    if (input.password !== input.confirmPassword) throw new Error("As senhas não coincidem.");

    const state = this.read();
    const email = state.passwordResetEmail;
    if (!email) throw new Error("Solicite a recuperação de senha novamente.");

    const member = state.members.find((m) => m.email.toLowerCase() === email && m.active);
    if (!member) throw new Error("Não encontramos uma conta ativa para este e-mail.");

    const credential = state.credentials?.[member.id];
    if (credential && (await verifyPassword(parsed.data, credential.current))) {
      throw new Error("A nova senha não pode ser igual à senha atual.");
    }

    state.credentials = {
      ...state.credentials,
      [member.id]: { current: await hashPassword(parsed.data) },
    };
    member.mustChangePassword = false;
    delete state.passwordResetEmail;
    delete state.sessionOrgId;
    delete state.sessionMemberId;
    this.write(state);
    return { reset: true };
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

  async listOrganizations(): Promise<Organization[]> {
    const state = this.read();
    return state.orgs;
  }

  async createOrganization(input: OrganizationInput): Promise<Organization> {
    const state = this.read();
    if (!input.name.trim()) throw new Error("Informe o nome da oficina.");
    const orgId = newId("org");
    const org: Organization = {
      id: orgId,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      document: input.document.trim(),
      website: input.website.trim(),
      address: { ...input.address },
      logo: input.logo,
      status: input.planStatus === "trial" ? "trial" : "active",
      plan: input.plan ?? "starter",
      planStatus: input.planStatus ?? "active",
      createdAt: new Date().toISOString(),
    };
    state.orgs = state.orgs ?? [];
    state.orgs.push(org);
    this.write(state);
    return org;
  }

  async deleteOrganization(id: Id): Promise<void> {
    const state = this.read();
    const exists = state.orgs.some((org) => org.id === id);
    if (!exists) throw new Error("Organização não encontrada.");
    state.orgs = state.orgs.filter((org) => org.id !== id);
    state.members = state.members.filter((member) => member.orgId !== id);
    if (state.sessionOrgId === id) {
      delete state.sessionOrgId;
      delete state.sessionMemberId;
    }
    this.write(state);
  }

  async updateOrganizationStatus(id: Id, status: OrganizationStatus): Promise<Organization> {
    const state = this.read();
    const org = state.orgs.find((o) => o.id === id);
    if (!org) throw new Error("Organização não encontrada.");
    org.status = status;
    this.write(state);
    return org;
  }

  async setOrganizationPlan(
    id: Id,
    plan: PlanType,
    planStatus: "active" | "past_due" | "canceled" | "trial",
  ): Promise<Organization> {
    const state = this.read();
    const org = state.orgs.find((o) => o.id === id);
    if (!org) throw new Error("Organização não encontrada.");
    org.plan = plan;
    org.planStatus = planStatus;
    if (planStatus === "trial") org.status = "trial";
    else if (planStatus === "canceled") org.status = "suspended";
    else org.status = "active";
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
    const parsed = passwordSchema.safeParse(input.password);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Senha inválida.");
    if (state.members.some((m) => m.orgId === orgId && m.email.toLowerCase() === email)) {
      throw new Error("Este e-mail já pertence à equipe.");
    }
    const member: Member = {
      id: newId("mem"),
      orgId,
      name: input.name.trim(),
      email,
      role: normalizeRole(input.role),
      active: true,
      mustChangePassword: true,
    };
    if (member.role === "owner") {
      throw new Error("Somente o dono da oficina possui o perfil de administrador.");
    }
    const digest = await hashPassword(parsed.data);
    state.members.push(member);
    state.credentials = { ...state.credentials, [member.id]: { current: digest } };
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
    const nextRole = normalizeRole(role);
    if (nextRole === "owner" && role !== "owner") {
      throw new Error("Somente o dono da oficina possui o perfil de administrador.");
    }
    member.role = nextRole;
    member.moduleAccess = resolveModuleAccess(nextRole, member.moduleAccess);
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

  async removeMember(id: Id): Promise<void> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const index = state.members.findIndex((m) => m.id === id && m.orgId === orgId);
    if (index < 0) throw new Error("Membro não encontrado.");
    if (state.members[index].role === "owner") throw new Error("O dono da oficina não pode ser removido.");
    state.members.splice(index, 1);
    if (state.credentials) delete state.credentials[id];
    this.write(state);
  }

  async updateMember(id: Id, input: MemberUpdateInput): Promise<Member> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const member = state.members.find((m) => m.id === id && m.orgId === orgId);
    if (!member) throw new Error("Membro não encontrado.");
    if (input.name) member.name = input.name.trim();
    if (input.email) member.email = input.email.trim().toLowerCase();
    if (input.role) member.role = normalizeRole(input.role);
    if (input.password) {
      const parsed = passwordSchema.safeParse(input.password);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Senha inválida.");
      state.credentials = {
        ...state.credentials,
        [member.id]: { current: await hashPassword(parsed.data) },
      };
    }
    this.write(state);
    return { ...member };
  }

  async resetMemberPassword(memberId: Id): Promise<MemberPasswordResetResult> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const member = state.members.find((m) => m.id === memberId && m.orgId === orgId);
    if (!member) throw new Error("Membro não encontrado.");
    if (member.role === "owner") throw new Error("O dono da oficina não pode ter a senha redefinida.");
    const tempPassword = Math.random().toString(36).slice(2, 10).toUpperCase();
    const digest = await hashPassword(tempPassword);
    state.credentials = {
      ...state.credentials,
      [memberId]: { current: digest },
    };
    member.mustChangePassword = true;
    this.write(state);
    return { temporaryPassword: tempPassword };
  }

  async setMemberModuleAccess(id: Id, access: Record<string, boolean>): Promise<Member> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const member = state.members.find((m) => m.id === id && m.orgId === orgId);
    if (!member) throw new Error("Membro não encontrado.");
    if (member.role === "owner") throw new Error("O dono da oficina mantém acesso a todos os módulos.");
    member.moduleAccess = resolveModuleAccess(member.role, access);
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
    const current = this.current(state);
    const orgId = current?.org.id ?? DEMO_ORG_ID;
    const isTechnician = current?.member.role === "technician";
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return state.orders
      .filter((o) => o.orgId === orgId)
      .filter((o) => !isTechnician || o.responsibleId === current?.member.id)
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
    const current = this.current(state);
    const order = state.orders.find((o) => o.id === id) ?? null;
    if (!order) return null;
    if (current?.member.role === "technician" && order.responsibleId !== current.member.id) {
      throw new Error("Esta ordem não está atribuída a você.");
    }
    return order;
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
    const barcode = input.barcode?.trim() || undefined;
    if (barcode && state.catalog.some((entry) => entry.orgId === orgId && entry.kind === input.kind && entry.barcode === barcode)) {
      throw new Error("Já existe um produto com este código de barras.");
    }
    const item: CatalogItem = {
      ...input,
      barcode,
      id: newId("cat"),
      orgId,
      createdAt: new Date().toISOString(),
    };
    state.catalog.unshift(item);
    this.write(state);
    return item;
  }

  async updateCatalogItem(id: Id, input: CatalogInput): Promise<CatalogItem> {
    const state = this.read();
    const index = state.catalog.findIndex((entry) => entry.id === id);
    if (index < 0) throw new Error("Item não encontrado.");
    const existing = state.catalog[index];
    const barcode = input.barcode?.trim() || undefined;
    if (barcode && state.catalog.some((entry) => entry.id !== id && entry.orgId === existing.orgId && entry.kind === existing.kind && entry.barcode === barcode)) {
      throw new Error("Já existe um produto com este código de barras.");
    }
    const updated: CatalogItem = {
      ...existing,
      ...input,
      barcode,
      id: existing.id,
      orgId: existing.orgId,
      createdAt: existing.createdAt,
    };
    state.catalog[index] = updated;
    this.write(state);
    return { ...updated };
  }

  async setCatalogActive(id: Id, active: boolean): Promise<CatalogItem> {
    const state = this.read();
    const item = state.catalog.find((entry) => entry.id === id);
    if (!item) throw new Error("Item não encontrado.");
    item.active = active;
    this.write(state);
    return { ...item };
  }

  async deleteCatalogItem(kind: CatalogKind, id: Id): Promise<void> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const index = state.catalog.findIndex((entry) => entry.id === id && entry.kind === kind && entry.orgId === orgId);
    if (index < 0) throw new Error("Item não encontrado.");
    state.catalog.splice(index, 1);
    this.write(state);
  }

  async listBudgets(): Promise<Budget[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.budgets
      .filter((b) => b.orgId === orgId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt, "pt-BR"));
  }

  async createBudget(input: BudgetInput): Promise<Budget> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const budget: Budget = {
      id: newId("budget"),
      orgId,
      number: `ORC-${String(state.budgets.length + 1).padStart(4, "0")}`,
      clientId: input.clientId,
      vehicleId: input.vehicleId,
      description: input.description,
      validUntil: input.validUntil,
      totalCents: input.totalCents,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    state.budgets.unshift(budget);
    this.write(state);
    return { ...budget };
  }

  async getBudget(id: Id): Promise<Budget | null> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return state.budgets.find((b) => b.id === id && b.orgId === orgId) ?? null;
  }

  async updateBudget(id: Id, input: BudgetInput): Promise<Budget> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const index = state.budgets.findIndex((b) => b.id === id && b.orgId === orgId);
    if (index < 0) throw new Error("Orçamento não encontrado.");
    state.budgets[index] = { ...state.budgets[index], ...input };
    this.write(state);
    return { ...state.budgets[index] };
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

  async getCashRegister(): Promise<CashRegister | null> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const registers = (state.cashRegisters ?? []).filter((r) => r.orgId === orgId);
    return registers.find((r) => r.status === "open") ?? registers[registers.length - 1] ?? null;
  }

  async openCashRegister(input: { openingAmountCents: number; notes: string }): Promise<CashRegister> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const existing = state.cashRegisters?.find((r) => r.orgId === orgId);
    if (existing && existing.status === "open") {
      throw new Error("Já existe um caixa aberto.");
    }
    const register: CashRegister = {
      id: newId("cash"),
      orgId,
      status: "open",
      openingAmountCents: input.openingAmountCents,
      closingAmountCents: null,
      openedAt: new Date().toISOString(),
      closedAt: null,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    };
    state.cashRegisters = state.cashRegisters?.filter((r) => r.id !== register.id) ?? [];
    state.cashRegisters = [...(state.cashRegisters ?? []), register];
    state.cashMovements = state.cashMovements ?? [];
    state.cashMovements.push({
      id: newId("mov"),
      orgId,
      registerId: register.id,
      type: "opening",
      description: "Abertura do caixa",
      amountCents: input.openingAmountCents,
      paymentMethod: "Dinheiro",
      reference: null,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    });
    this.write(state);
    return register;
  }

  async closeCashRegister(input: { closingAmountCents: number; notes: string }): Promise<CashRegister> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const register = state.cashRegisters?.find((r) => r.orgId === orgId && r.status === "open");
    if (!register) {
      throw new Error("Nenhum caixa aberto para fechar.");
    }
    register.status = "closed";
    register.closingAmountCents = input.closingAmountCents;
    register.closedAt = new Date().toISOString();
    register.notes = input.notes;
    state.cashMovements = state.cashMovements ?? [];
    state.cashMovements.push({
      id: newId("mov"),
      orgId,
      registerId: register.id,
      type: "closing",
      description: "Fechamento do caixa",
      amountCents: input.closingAmountCents,
      paymentMethod: "Dinheiro",
      reference: null,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    });
    this.write(state);
    return register;
  }

  async listCashMovements(): Promise<CashMovement[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.cashMovements ?? []).filter((m) => m.orgId === orgId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async addCashMovement(input: CashMovementInput): Promise<CashMovement> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const register = state.cashRegisters?.find((r) => r.orgId === orgId && r.status === "open");
    if (!register && input.type !== "opening") {
      throw new Error("Nenhum caixa aberto. Abra o caixa antes de registrar movimentações.");
    }
    const movement: CashMovement = {
      id: newId("mov"),
      orgId,
      registerId: register?.id ?? "",
      type: input.type,
      description: input.description,
      amountCents: input.amountCents,
      paymentMethod: input.paymentMethod ?? null,
      reference: input.reference ?? null,
      notes: input.notes ?? null,
      clientId: input.clientId ?? null,
      serviceOrderId: input.serviceOrderId ?? null,
      saleId: input.saleId ?? null,
      createdAt: new Date().toISOString(),
    };
    state.cashMovements = state.cashMovements ?? [];
    state.cashMovements.push(movement);
    this.write(state);
    return movement;
  }

  async listSales(): Promise<Sale[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.sales ?? [])
      .filter((sale) => sale.orgId === orgId)
      .sort((a, b) => b.soldAt.localeCompare(a.soldAt));
  }

  async createSale(input: SaleInput): Promise<SaleResult> {
    const state = this.read();
    const current = this.current(state);
    const orgId = current?.org.id ?? DEMO_ORG_ID;
    const register = (state.cashRegisters ?? []).find((r) => r.orgId === orgId && r.status === "open");
    if (!register) throw new Error("Nenhum caixa aberto. Abra o caixa antes de registrar vendas.");
    if (!input.clientId) throw new Error("Selecione o cliente da venda.");
    if (input.totalCents <= 0) throw new Error("Informe um valor maior que zero.");
    if (input.payments.reduce((sum, p) => sum + p.amountCents, 0) !== input.totalCents) {
      throw new Error("A soma das formas de pagamento deve ser igual ao valor da venda.");
    }

    const now = new Date().toISOString();
    const saleId = newId("sale");
    const items: SaleItem[] = input.items.map((item) => ({
      id: newId("item"),
      orgId,
      saleId,
      kind: item.kind,
      catalogId: item.catalogId ?? null,
      description: item.description,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      totalCents: item.totalCents,
      createdAt: now,
    }));
    const sale: Sale = {
      id: saleId,
      orgId,
      number: `V-${Date.now().toString().slice(-6)}`,
      clientId: input.clientId,
      serviceOrderId: input.serviceOrderId ?? null,
      cashMovementId: null,
      operatorId: current?.member.id ?? null,
      payments: input.payments,
      totalCents: input.totalCents,
      status: "completed",
      soldAt: now,
      createdAt: now,
      items,
    };
    const movement: CashMovement = {
      id: newId("mov"),
      orgId,
      registerId: register.id,
      type: "receita",
      description: input.description,
      amountCents: input.totalCents,
      paymentMethod: input.paymentMethod,
      reference: input.reference ?? null,
      notes: input.notes ?? null,
      clientId: input.clientId,
      serviceOrderId: input.serviceOrderId ?? null,
      saleId,
      createdAt: now,
    };
    sale.cashMovementId = movement.id;

    state.sales = state.sales ?? [];
    state.cashMovements = state.cashMovements ?? [];
    state.sales.push(sale);
    state.cashMovements.push(movement);
    this.write(state);
    return { sale, movement };
  }

  async listNFe(): Promise<NFe[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.nFeList ?? []).filter((n) => n.orgId === orgId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createNFe(input: NFeInput): Promise<NFe> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const nfe: NFe = {
      id: newId("nfe"),
      orgId,
      orderId: input.orderId,
      type: input.type,
      status: "autorizada",
      number: `N${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`,
      series: "1",
      accessKey: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
      emissionDate: new Date().toISOString(),
      totalCents: input.totalCents,
      xmlContent: null,
      createdAt: new Date().toISOString(),
    };
    state.nFeList = state.nFeList ?? [];
    state.nFeList.push(nfe);
    this.write(state);
    return nfe;
  }

  async cancelNFe(id: Id): Promise<NFe> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const nfe = state.nFeList?.find((n) => n.id === id && n.orgId === orgId);
    if (!nfe) throw new Error("Nota fiscal não encontrada.");
    if (nfe.status === "cancelada") throw new Error("Nota já cancelada.");
    nfe.status = "cancelada";
    this.write(state);
    return nfe;
  }

  async listNPS(): Promise<NPS[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.npsList ?? []).filter((n) => n.orgId === orgId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async saveNPS(input: NPSInput): Promise<NPS> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const client = state.clients.find((c) => c.id === input.clientId && c.orgId === orgId);
    if (!client) throw new Error("Cliente não encontrado.");
    const nps: NPS = {
      id: newId("nps"),
      orgId,
      clientId: input.clientId,
      score: input.score,
      comment: input.comment ?? undefined,
      createdAt: new Date().toISOString(),
    };
    state.npsList = state.npsList ?? [];
    state.npsList.push(nps);
    this.write(state);
    return nps;
  }

  async listSuppliers(): Promise<Supplier[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.suppliers ?? []).filter((s) => s.orgId === orgId).sort((a, b) => a.name.localeCompare(b.name));
  }

  async createSupplier(input: SupplierInput): Promise<Supplier> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    if (!input.name.trim()) throw new Error("Informe o nome do fornecedor.");
    const supplier: Supplier = {
      id: newId("sup"),
      orgId,
      name: input.name.trim(),
      tradeName: input.tradeName ?? "",
      document: input.document.trim(),
      email: input.email ?? "",
      phone: input.phone ?? "",
      address: input.address ?? { ...emptyAddress },
      contactPerson: input.contactPerson ?? "",
      notes: input.notes ?? "",
      active: input.active ?? true,
      createdAt: new Date().toISOString(),
    };
    state.suppliers = state.suppliers ?? [];
    state.suppliers.push(supplier);
    this.write(state);
    return supplier;
  }

  async updateSupplier(id: Id, input: SupplierInput): Promise<Supplier> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const supplier = state.suppliers?.find((s) => s.id === id && s.orgId === orgId);
    if (!supplier) throw new Error("Fornecedor não encontrado.");
    supplier.name = input.name.trim() ?? supplier.name;
    supplier.tradeName = input.tradeName ?? "";
    supplier.document = input.document.trim() ?? supplier.document;
    supplier.email = input.email ?? "";
    supplier.phone = input.phone ?? "";
    supplier.address = input.address ?? supplier.address;
    supplier.contactPerson = input.contactPerson ?? "";
    supplier.notes = input.notes ?? "";
    supplier.active = input.active ?? true;
    this.write(state);
    return supplier;
  }

  async setSupplierActive(id: Id, active: boolean): Promise<Supplier> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const supplier = state.suppliers?.find((s) => s.id === id && s.orgId === orgId);
    if (!supplier) throw new Error("Fornecedor não encontrado.");
    supplier.active = active;
    this.write(state);
    return supplier;
  }

  async listPurchaseOrders(): Promise<PurchaseOrder[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.purchaseOrders ?? []).filter((po) => po.orgId === orgId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createPurchaseOrder(input: PurchaseOrderInput): Promise<PurchaseOrder> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const supplier = state.suppliers?.find((s) => s.id === input.supplierId && s.orgId === orgId);
    if (!supplier) throw new Error("Fornecedor não encontrado.");
    const number = `PO-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`;
    const po: PurchaseOrder = {
      id: newId("po"),
      orgId,
      supplierId: input.supplierId,
      number,
      status: "open",
      description: input.description ?? "",
      totalCents: 0,
      expectedAt: input.expectedAt ?? undefined,
      receivedAt: undefined,
      notes: input.notes ?? "",
      createdAt: new Date().toISOString(),
    };
    state.purchaseOrders = state.purchaseOrders ?? [];
    state.purchaseOrders.push(po);
    this.write(state);
    return po;
  }

  async updatePurchaseOrderStatus(id: Id, status: PurchaseOrderStatus): Promise<PurchaseOrder> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const po = state.purchaseOrders?.find((po) => po.id === id && po.orgId === orgId);
    if (!po) throw new Error("Pedido de compra não encontrado.");
    po.status = status;
    if (status === "received") po.receivedAt = new Date().toISOString();
    this.write(state);
    return po;
  }

  async listPurchaseOrderItems(purchaseOrderId: Id): Promise<PurchaseOrderItem[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.purchaseOrderItems ?? []).filter((i) => i.purchaseOrderId === purchaseOrderId && i.orgId === orgId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async addPurchaseOrderItem(purchaseOrderId: Id, input: PurchaseOrderItemInput): Promise<PurchaseOrderItem> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const po = state.purchaseOrders?.find((po) => po.id === purchaseOrderId && po.orgId === orgId);
    if (!po) throw new Error("Pedido de compra não encontrado.");
    const totalCents = input.quantity * input.unitPriceCents;
    const item: PurchaseOrderItem = {
      id: newId("poi"),
      orgId,
      purchaseOrderId,
      catalogItemId: input.catalogItemId ?? undefined,
      description: input.description.trim(),
      quantity: input.quantity,
      unitPriceCents: input.unitPriceCents,
      totalCents,
      receivedQuantity: 0,
      createdAt: new Date().toISOString(),
    };
    state.purchaseOrderItems = state.purchaseOrderItems ?? [];
    state.purchaseOrderItems.push(item);
    po.totalCents = (state.purchaseOrderItems ?? []).filter((i) => i.purchaseOrderId === purchaseOrderId).reduce((sum, i) => sum + i.totalCents, 0);
    this.write(state);
    return item;
  }

  async receivePurchaseOrderItem(itemId: Id, receivedQuantity: number): Promise<PurchaseOrderItem> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const item = state.purchaseOrderItems?.find((i) => i.id === itemId && i.orgId === orgId);
    if (!item) throw new Error("Item do pedido não encontrado.");
    if (receivedQuantity < 0 || receivedQuantity > item.quantity) throw new Error("Quantidade recebida inválida.");
    item.receivedQuantity = receivedQuantity;
    this.write(state);
    return item;
  }

  async listStockMovements(catalogItemId?: Id): Promise<StockMovement[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.stockMovements ?? [])
      .filter((m) => m.orgId === orgId && (catalogItemId ? m.catalogItemId === catalogItemId : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async stockAdjustment(input: StockMovementInput): Promise<StockMovement> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const item = state.catalog?.find((c) => c.id === input.catalogItemId && c.orgId === orgId);
    if (!item) throw new Error("Produto não encontrado.");
    const totalCents = input.unitCostCents ? input.quantity * input.unitCostCents : undefined;
    const movement: StockMovement = {
      id: newId("stk"),
      orgId,
      catalogItemId: input.catalogItemId,
      type: input.type,
      quantity: input.quantity,
      unitCostCents: input.unitCostCents ?? undefined,
      totalCents: totalCents ?? undefined,
      reason: input.reason ?? undefined,
      referenceId: input.referenceId ?? undefined,
      referenceType: input.referenceType ?? undefined,
      createdAt: new Date().toISOString(),
    };
    state.stockMovements = state.stockMovements ?? [];
    state.stockMovements.push(movement);

    if (input.type === "entry") {
      item.stockQty = (item.stockQty || 0) + input.quantity;
    } else if (input.type === "exit") {
      item.stockQty = Math.max(0, (item.stockQty || 0) - input.quantity);
    } else if (input.type === "adjustment") {
      item.stockQty = input.quantity;
    }
    this.write(state);
    return movement;
  }

  async listNFePurchaseImports(): Promise<NFePurchaseImport[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.nFePurchaseImports ?? []).filter((i) => i.orgId === orgId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async importNFePurchase(input: { fileName: string; xmlContent: string }): Promise<NFePurchaseImport> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    // Parse XML content to extract items (simplified for demo)
    const xml = input.xmlContent || "";
    const importId = newId("nfe_imp");
    const accessKey = `NFE${Math.floor(Math.random() * 999999999).toString().padStart(9, "0")}`;

    // Extract product items from XML (simple regex-based extraction for demo)
    const items: NFePurchaseItemImport[] = [];
    let totalCents = 0;

    // Try to find <prod> elements with description, quantity and value
    const prodMatches = xml.match(/<prod[^>]*>[\s\S]*?<\/prod>/gi) || [];
    if (prodMatches.length > 0) {
      for (const prod of prodMatches) {
        const codeMatch = prod.match(/<cProd>([^<]+)<\/cProd>/i);
        const descMatch = prod.match(/<xProd>([^<]+)<\/xProd>/i);
        const qtyMatch = prod.match(/<qCom>([^<]+)<\/qCom>/i);
        const valMatch = prod.match(/<vUnCom>([^<]+)<\/vUnCom>/i);

        const code = codeMatch?.[1]?.trim() || `PROD-${items.length + 1}`;
        const description = descMatch?.[1]?.trim() || "Produto importado";
        const quantity = qtyMatch?.[1] ? Number(qtyMatch[1].replace(",", ".")) : 1;
        const unitPrice = valMatch?.[1] ? Number(valMatch[1].replace(",", ".")) * 100 : 0;
        const itemTotal = Math.round(quantity * unitPrice);

        items.push({
          id: newId("nfe_item"),
          orgId,
          importId,
          code,
          description,
          quantity: Math.max(1, Math.floor(quantity)),
          unitPriceCents: Math.max(0, Math.floor(unitPrice)),
          totalCents: itemTotal,
          createdAt: new Date().toISOString(),
        });
        totalCents += itemTotal;
      }
    } else {
      // If no <prod> elements found, create a demo item so the flow can continue
      items.push({
        id: newId("nfe_item"),
        orgId,
        importId,
        code: "PROD-001",
        description: "Produto importado via NF-e",
        quantity: 1,
        unitPriceCents: 0,
        totalCents: 0,
        createdAt: new Date().toISOString(),
      });
    }

    const importRecord: NFePurchaseImport = {
      id: importId,
      orgId,
      fileName: input.fileName,
      accessKey,
      status: "pending",
      supplierCnpj: undefined,
      supplierName: undefined,
      totalCents,
      itemsCount: items.length,
      importedAt: new Date().toISOString(),
      errorMessage: undefined,
      createdAt: new Date().toISOString(),
    };

    state.nFePurchaseImports = state.nFePurchaseImports ?? [];
    state.nFePurchaseImports.push(importRecord);
    state.nFePurchaseImportItems = state.nFePurchaseImportItems ?? [];
    state.nFePurchaseImportItems.push(...items);
    this.write(state);
    return importRecord;
  }

  async listNFePurchaseImportItems(importId: Id): Promise<NFePurchaseItemImport[]> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    return (state.nFePurchaseImportItems ?? []).filter((i) => i.importId === importId && i.orgId === orgId);
  }

  async confirmNFePurchaseImport(importId: Id): Promise<NFePurchaseImport> {
    const state = this.read();
    const orgId = this.current(state)?.org.id ?? DEMO_ORG_ID;
    const imp = state.nFePurchaseImports?.find((i) => i.id === importId && i.orgId === orgId);
    if (!imp) throw new Error("Importação não encontrada.");
    if (imp.status !== "pending") throw new Error("Importação já processada.");
    const items = state.nFePurchaseImportItems?.filter((i) => i.importId === importId && i.orgId === orgId) ?? [];
    if (items.length === 0) throw new Error("Não há itens para confirmar.");
    // Create purchase order from import
    const poNumber = `PO-${String(Math.floor(Math.random() * 999999)).padStart(6, "0")}`;
    const totalCents = items.reduce((sum, i) => sum + i.totalCents, 0);
    const po: PurchaseOrder = {
      id: newId("po"),
      orgId,
      supplierId: imp.supplierCnpj ? `sup_${imp.supplierCnpj}` : newId("sup"),
      number: poNumber,
      status: "open",
      description: `Importado de NF-e: ${imp.fileName}`,
      totalCents,
      expectedAt: undefined,
      receivedAt: undefined,
      notes: `Chave de acesso: ${imp.accessKey}`,
      createdAt: new Date().toISOString(),
    };
    state.purchaseOrders = state.purchaseOrders ?? [];
    state.purchaseOrders.push(po);
    // Create catalog items for products that don't exist yet
    for (const item of items) {
      let catalogItemId: Id;
      const existing = state.catalog?.find((c) => c.code === item.code && c.orgId === orgId);
      if (!existing) {
        const created = await this.createCatalogItem({
          kind: "product",
          code: item.code,
          name: item.description,
          description: `Importado de NF-e ${imp.fileName}`,
          priceCents: Math.round(item.unitPriceCents * 1.3), // 30% markup
          costCents: item.unitPriceCents,
          stockQty: item.quantity,
          minStockQty: Math.ceil(item.quantity * 0.2),
          active: true,
        });
        catalogItemId = created.id;
      } else {
        catalogItemId = existing.id;
      }
      // Add stock movement entry
      await this.stockAdjustment({
        catalogItemId,
        type: "entry",
        quantity: item.quantity,
        unitCostCents: item.unitPriceCents,
        reason: `Entrada via NF-e ${imp.fileName}`,
        referenceId: po.id,
        referenceType: "purchase_order",
      });
    }
    imp.status = "processed";
    this.write(state);
    return imp;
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
