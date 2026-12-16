import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_NAME } from "./demo-admin";
import type {
  Address,
  Appointment,
  BudgetItem,
  CatalogItem,
  ChecklistAnswer,
  Client,
  FinancialAccount,
  Member,
  OrderSend,
  Organization,
  PartRequest,
  Payment,
  Photo,
  ServiceOrder,
  SettingOption,
  Vehicle,
} from "./types";

export const DEMO_ORG_ID = "org_demo";

export const emptyAddress: Address = {
  cep: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
  ibge: "",
};

export const seedOrg: Organization = {
  id: DEMO_ORG_ID,
  name: "Oficina Horizonte",
  email: "contato@oficinahorizonte.example",
  phone: "(11) 4000-2000",
  document: "12.345.678/0001-90",
  website: "",
  address: {
    cep: "01310-100",
    street: "Avenida Paulista",
    number: "1000",
    complement: "",
    district: "Bela Vista",
    city: "São Paulo",
    state: "SP",
    ibge: "3550308",
  },
  logo: "",
  status: "active",
  plan: "professional",
  planStatus: "active",
  createdAt: "2026-01-10T09:00:00-03:00",
};

export const seedMembers: Member[] = [
  {
    id: "mem_owner",
    orgId: DEMO_ORG_ID,
    name: DEMO_ADMIN_NAME,
    email: DEMO_ADMIN_EMAIL,
    role: "owner",
    active: true,
    platformAdmin: true,
  },
  { id: "mem_ana", orgId: DEMO_ORG_ID, name: "Ana Souza", email: "ana@example.com", role: "manager", active: true },
  { id: "mem_bia", orgId: DEMO_ORG_ID, name: "Beatriz Lima", email: "bia@example.com", role: "attendant", active: true },
  { id: "mem_joao", orgId: DEMO_ORG_ID, name: "João Ribeiro", email: "joao@example.com", role: "technician", active: true },
  { id: "mem_lia", orgId: DEMO_ORG_ID, name: "Lia Martins", email: "lia@example.com", role: "technician", active: true },
];

export const seedClients: Client[] = [
  {
    id: "cli_1",
    orgId: DEMO_ORG_ID,
    personType: "pf",
    name: "Marina Costa",
    tradeName: "",
    document: "123.456.789-00",
    rg: "12.345.678-9",
    stateRegistration: "",
    municipalRegistration: "",
    status: "active",
    icms: "Não contribuinte",
    phones: ["(11) 98888-1001", "(11) 3333-1001", "", "", "", ""],
    email: "marina@example.com",
    website: "",
    social: "@marina",
    address: {
      cep: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "Apto 42",
      district: "Bela Vista",
      city: "São Paulo",
      state: "SP",
      ibge: "3550308",
    },
    notes: "Prefere contato por mensagem.",
    createdAt: "2026-02-04T10:00:00-03:00",
  },
  {
    id: "cli_2",
    orgId: DEMO_ORG_ID,
    personType: "pj",
    name: "Transportes Rio Claro Ltda.",
    tradeName: "Rio Claro",
    document: "98.765.432/0001-10",
    rg: "",
    stateRegistration: "111.222.333-4",
    municipalRegistration: "55443",
    status: "active",
    icms: "Contribuinte",
    phones: ["(19) 98888-2002", "(19) 3533-2002", "", "", "", ""],
    email: "frota@rioclaro.example",
    website: "https://rioclaro.example",
    social: "",
    address: {
      cep: "13500-000",
      street: "Rua das Indústrias",
      number: "250",
      complement: "Galpão 3",
      district: "Distrito Industrial",
      city: "Rio Claro",
      state: "SP",
      ibge: "3543402",
    },
    notes: "Frota com 12 veículos. Fechar pedido com Ana.",
    createdAt: "2026-03-11T14:30:00-03:00",
  },
  {
    id: "cli_3",
    orgId: DEMO_ORG_ID,
    personType: "pf",
    name: "Carlos Nogueira",
    tradeName: "",
    document: "222.333.444-55",
    rg: "22.333.444-5",
    stateRegistration: "",
    municipalRegistration: "",
    status: "active",
    icms: "Não contribuinte",
    phones: ["(11) 97777-3003", "", "", "", "", ""],
    email: "carlos@example.com",
    website: "",
    social: "",
    address: {
      cep: "04001-001",
      street: "Rua Vergueiro",
      number: "500",
      complement: "",
      district: "Liberdade",
      city: "São Paulo",
      state: "SP",
      ibge: "3550308",
    },
    notes: "",
    createdAt: "2026-05-20T08:15:00-03:00",
  },
];

export const seedVehicles: Vehicle[] = [
  {
    id: "veh_1",
    orgId: DEMO_ORG_ID,
    clientId: "cli_1",
    plate: "ABC1D23",
    brand: "Toyota",
    model: "Corolla XEi",
    yearFactory: "2021",
    yearModel: "2022",
    version: "2.0 Flex",
    fleet: "",
    fuel: "Flex",
    color: "Prata",
    chassis: "9BRBD42E0M0123456",
    notes: "Pneu reserva em bom estado.",
    createdAt: "2026-02-04T10:05:00-03:00",
  },
  {
    id: "veh_2",
    orgId: DEMO_ORG_ID,
    clientId: "cli_2",
    plate: "RIO2C24",
    brand: "Mercedes-Benz",
    model: "Sprinter 415",
    yearFactory: "2020",
    yearModel: "2021",
    version: "Chassi longo",
    fleet: "Frota 04",
    fuel: "Diesel",
    color: "Branco",
    chassis: "WDB9066331S123456",
    notes: "Troca de óleo a cada 8.000 km.",
    createdAt: "2026-03-11T14:35:00-03:00",
  },
  {
    id: "veh_3",
    orgId: DEMO_ORG_ID,
    clientId: "cli_3",
    plate: "XYZ9A10",
    brand: "Honda",
    model: "Civic EX",
    yearFactory: "2018",
    yearModel: "2019",
    version: "1.8 Flex",
    fleet: "",
    fuel: "Flex",
    color: "Preto",
    chassis: "93RFC5660JZ123456",
    notes: "",
    createdAt: "2026-05-20T08:20:00-03:00",
  },
];

export const seedOrders: ServiceOrder[] = [
  {
    id: "os_402",
    orgId: DEMO_ORG_ID,
    number: "OS-0402",
    clientId: "cli_1",
    vehicleId: "veh_1",
    responsibleId: "mem_joao",
    situation: "Aguardando peças",
    location: "Bancada 2",
    km: "48.200",
    entryAt: "2026-11-23T08:30:00-03:00",
    forecastAt: "2026-11-25T17:00:00-03:00",
    tow: false,
    reservice: false,
    internalNotes: "Peça chega amanhã. Avisar Marina se atrasar.",
    customerDescription: "Revisão completa e troca de filtros.",
    status: "open",
    createdAt: "2026-11-23T08:35:00-03:00",
  },
  {
    id: "os_401",
    orgId: DEMO_ORG_ID,
    number: "OS-0401",
    clientId: "cli_2",
    vehicleId: "veh_2",
    responsibleId: "mem_lia",
    situation: "Em execução",
    location: "Elevador 1",
    km: "132.400",
    entryAt: "2026-11-22T13:10:00-03:00",
    forecastAt: "2026-11-24T12:00:00-03:00",
    tow: true,
    reservice: false,
    internalNotes: "Reboque contratado pelo cliente.",
    customerDescription: "Diagnóstico do sistema de freios.",
    status: "approved",
    createdAt: "2026-11-22T13:20:00-03:00",
  },
  {
    id: "os_400",
    orgId: DEMO_ORG_ID,
    number: "OS-0400",
    clientId: "cli_3",
    vehicleId: "veh_3",
    responsibleId: "mem_ana",
    situation: "Entregue",
    location: "Entrega",
    km: "91.800",
    entryAt: "2026-11-20T09:00:00-03:00",
    forecastAt: "2026-11-20T16:00:00-03:00",
    tow: false,
    reservice: true,
    internalNotes: "Reserviço da suspensão anterior.",
    customerDescription: "Alinhamento e balanceamento.",
    status: "delivered",
    createdAt: "2026-11-20T09:05:00-03:00",
  },
];

export const seedBudgetItems: BudgetItem[] = [
  { id: "item_1", orgId: DEMO_ORG_ID, orderId: "os_402", quantity: 2, description: "Buchas da bandeja", responsible: "João Ribeiro", sector: "Mecânica", unitPriceCents: 3800, approval: "approved", createdAt: "2026-11-23T09:00:00-03:00" },
  { id: "item_2", orgId: DEMO_ORG_ID, orderId: "os_402", quantity: 1, description: "Alinhamento e balanceamento", responsible: "João Ribeiro", sector: "Mecânica", unitPriceCents: 12000, approval: "pending", createdAt: "2026-11-23T09:05:00-03:00" },
  { id: "item_3", orgId: DEMO_ORG_ID, orderId: "os_401", quantity: 1, description: "Pastilhas de freio dianteiras", responsible: "Lia Martins", sector: "Mecânica", unitPriceCents: 24800, approval: "approved", createdAt: "2026-11-22T14:00:00-03:00" },
  { id: "item_4", orgId: DEMO_ORG_ID, orderId: "os_400", quantity: 4, description: "Amortecedor dianteiro", responsible: "Ana Souza", sector: "Suspensão", unitPriceCents: 35900, approval: "approved", createdAt: "2026-11-20T10:00:00-03:00" },
];

export const seedOptions: SettingOption[] = [
  ...["Recepção", "Aguardando peças", "Em execução", "Finalizado", "Entregue"].map((name, i) => ({ id: `opt_sit_${i}`, orgId: DEMO_ORG_ID, domain: "situation" as const, name, active: true })),
  ...["Bancada 1", "Bancada 2", "Elevador 1", "Entrega"].map((name, i) => ({ id: `opt_loc_${i}`, orgId: DEMO_ORG_ID, domain: "location" as const, name, active: true })),
  ...["Mecânica", "Elétrica", "Ar-condicionado", "Diversos"].map((name, i) => ({ id: `opt_sec_${i}`, orgId: DEMO_ORG_ID, domain: "sector" as const, name, active: true })),
  ...["Pix", "Dinheiro", "Cartão", "Boleto"].map((name, i) => ({ id: `opt_pay_${i}`, orgId: DEMO_ORG_ID, domain: "payment_method" as const, name, active: true })),
];

export const seedAppointments: Appointment[] = [
  { id: "apt_1", orgId: DEMO_ORG_ID, title: "Revisão — Marina", startsAt: "2026-11-24T09:30:00-03:00", endsAt: "2026-11-24T10:30:00-03:00", responsible: "João Ribeiro", plate: "ABC1D23", channel: "sms", notes: "Confirmar peça antes do horário." },
  { id: "apt_2", orgId: DEMO_ORG_ID, title: "Freios — Rio Claro", startsAt: "2026-11-24T14:00:00-03:00", endsAt: "2026-11-24T15:00:00-03:00", responsible: "Lia Martins", plate: "RIO2C24", channel: "email", notes: "Trazer nota de compra." },
  { id: "apt_3", orgId: DEMO_ORG_ID, title: "Retorno — Carlos", startsAt: "2026-11-25T11:00:00-03:00", endsAt: "2026-11-25T11:40:00-03:00", responsible: "Ana Souza", plate: "XYZ9A10", channel: "none", notes: "" },
];

export const seedAccounts: FinancialAccount[] = [
  { id: "acc_1", orgId: DEMO_ORG_ID, kind: "receivable", description: "OS-0401 — Rio Claro", amountCents: 24800, dueAt: "2026-11-28T00:00:00-03:00", status: "open" },
  { id: "acc_2", orgId: DEMO_ORG_ID, kind: "receivable", description: "OS-0400 — Carlos", amountCents: 143600, dueAt: "2026-11-21T00:00:00-03:00", status: "paid" },
  { id: "acc_3", orgId: DEMO_ORG_ID, kind: "payable", description: "Fornecedor de peças", amountCents: 7600, dueAt: "2026-11-27T00:00:00-03:00", status: "open" },
];

export const seedPartRequests: PartRequest[] = [
  { id: "part_1", orgId: DEMO_ORG_ID, orderId: "os_402", description: "Filtro de óleo", quantity: 1, supplier: "Autopeças Horizonte", expectedAt: "2026-11-25T12:00:00-03:00", status: "requested", createdAt: "2026-11-23T09:30:00-03:00" },
  { id: "part_2", orgId: DEMO_ORG_ID, orderId: "os_401", description: "Sensor de ABS", quantity: 2, supplier: "Distribuidora Sul", expectedAt: "2026-11-24T10:00:00-03:00", status: "received", createdAt: "2026-11-22T15:00:00-03:00" },
];

export const seedChecklistAnswers: ChecklistAnswer[] = [
  { id: "chk_1", orgId: DEMO_ORG_ID, orderId: "os_401", template: "Freios", item: "Pastilhas com espessura acima do limite", result: "ok", notes: "", createdAt: "2026-11-22T14:30:00-03:00" },
  { id: "chk_2", orgId: DEMO_ORG_ID, orderId: "os_401", template: "Freios", item: "Nível do líquido verificado", result: "attention", notes: "Nível abaixo da marca, completar.", createdAt: "2026-11-22T14:35:00-03:00" },
];

export const seedCatalog: CatalogItem[] = [
  { id: "cat_s1", orgId: DEMO_ORG_ID, kind: "service", code: "SERV-001", name: "Revisão completa", description: "Checagem de níveis, filtros e freios.", priceCents: 25900, active: true, createdAt: "2026-01-12T10:00:00-03:00" },
  { id: "cat_s2", orgId: DEMO_ORG_ID, kind: "service", code: "SERV-002", name: "Alinhamento e balanceamento", description: "Geometria de direção e balanceamento de rodas.", priceCents: 12000, active: true, createdAt: "2026-01-12T10:05:00-03:00" },
  { id: "cat_s3", orgId: DEMO_ORG_ID, kind: "service", code: "SERV-003", name: "Diagnóstico eletrônico", description: "Leitura de códigos e interpretação de sensores.", priceCents: 8900, active: true, createdAt: "2026-02-02T09:00:00-03:00" },
  { id: "cat_p1", orgId: DEMO_ORG_ID, kind: "product", code: "PROD-001", barcode: "7891234567890", name: "Filtro de óleo", description: "Compatível com linha 2.0 flex.", priceCents: 3800, costCents: 1900, stockQty: 12, minStockQty: 4, active: true, createdAt: "2026-01-15T11:00:00-03:00" },
  { id: "cat_p2", orgId: DEMO_ORG_ID, kind: "product", code: "PROD-002", barcode: "7891234567891", name: "Pastilha de freio dianteira", description: "Jogo com 2 peças.", priceCents: 24800, costCents: 14300, stockQty: 5, minStockQty: 2, active: true, createdAt: "2026-01-15T11:05:00-03:00" },
  { id: "cat_p3", orgId: DEMO_ORG_ID, kind: "product", code: "PROD-003", barcode: "7891234567892", name: "Líquido de freio", description: "Frasco 500 ml.", priceCents: 5400, costCents: 2200, stockQty: 0, minStockQty: 3, active: false, createdAt: "2026-03-01T08:00:00-03:00" },
];

/** Sem imagem real: o download de fotos assinadas entra com o backend. */
export const seedPhotos: Photo[] = [];

export const seedOrderSends: OrderSend[] = [
  { id: "send_1", orgId: DEMO_ORG_ID, orderId: "os_402", channel: "email", recipient: "marina@example.com", sentAt: "2026-11-23T10:00:00-03:00", status: "sent" },
];

export const seedPayments: Payment[] = [
  { id: "pay_1", orgId: DEMO_ORG_ID, orderId: "os_400", totalCents: 143600, discountPercent: 0, interestPercent: 0, installments: 1, method: "Pix", status: "paid", createdAt: "2026-11-20T16:00:00-03:00" },
];
