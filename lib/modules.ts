import type { Role } from "./types";

/** Módulos usados no controle de acesso por membro. */
export const ACCESS_MODULES = [
  { id: "dashboard", label: "Painel" },
  { id: "operacao", label: "Operação e agenda" },
  { id: "atendimento", label: "Atendimento e ordens" },
  { id: "cadastros", label: "Clientes e veículos" },
  { id: "catalogo", label: "Serviços e produtos" },
  { id: "caixa", label: "Caixa/PDV" },
  { id: "financeiro", label: "Financeiro e compras" },
  { id: "relatorios", label: "Relatórios" },
  { id: "configuracoes", label: "Configurações e equipe" },
] as const;

export type ModuleId = (typeof ACCESS_MODULES)[number]["id"];
export type OrgRole = Exclude<Role, "platform_admin">;

/** Matriz base. moduleAccess pode apenas restringir o que o papel já permite. */
const DEFAULT_ACCESS: Record<OrgRole, Record<ModuleId, boolean>> = {
  owner: {
    dashboard: true,
    operacao: true,
    atendimento: true,
    cadastros: true,
    catalogo: true,
    caixa: true,
    financeiro: true,
    relatorios: true,
    configuracoes: true,
  },
  manager: {
    dashboard: true,
    operacao: true,
    atendimento: true,
    cadastros: true,
    catalogo: true,
    caixa: true,
    financeiro: true,
    relatorios: true,
    configuracoes: false,
  },
  attendant: {
    dashboard: true,
    operacao: true,
    atendimento: true,
    cadastros: true,
    catalogo: true,
    caixa: true,
    financeiro: false,
    relatorios: false,
    configuracoes: false,
  },
  technician: {
    dashboard: true,
    operacao: true,
    atendimento: true,
    cadastros: false,
    catalogo: true,
    caixa: false,
    financeiro: false,
    relatorios: false,
    configuracoes: false,
  },
};

/** Estados antigos não tinham caixa/catalogo; herdam os toggles anteriores. */
const LEGACY_MODULE: Partial<Record<ModuleId, ModuleId>> = {
  catalogo: "cadastros",
  caixa: "financeiro",
};

export function roleAllowsModule(role: Role, module: ModuleId): boolean {
  if (role === "owner") return true;
  if (role === "platform_admin") return false;
  return DEFAULT_ACCESS[role][module];
}

export function resolveModuleAccess(
  role: Role,
  saved?: Record<string, boolean>,
): Record<ModuleId, boolean> {
  return Object.fromEntries(
    ACCESS_MODULES.map(({ id }) => {
      const legacy = LEGACY_MODULE[id];
      const savedValue = saved?.[id] ?? (legacy ? saved?.[legacy] : undefined);
      return [id, roleAllowsModule(role, id) && savedValue !== false];
    }),
  ) as Record<ModuleId, boolean>;
}

export function canAccessModule(
  role: Role | undefined,
  saved: Record<string, boolean> | undefined,
  module: ModuleId,
): boolean {
  if (!role) return false;
  return resolveModuleAccess(role, saved)[module];
}

/** Usado pelo shell para bloquear navegação direta a uma URL não liberada. */
export function moduleForPath(pathname: string): ModuleId {
  if (pathname.startsWith("/dashboard")) return "dashboard";
  if (pathname.startsWith("/financeiro/caixa") || pathname.startsWith("/financeiro/balcao")) return "caixa";
  if (pathname.startsWith("/financeiro") || pathname.startsWith("/compras")) return "financeiro";
  if (pathname.startsWith("/configuracoes") || pathname.startsWith("/admin")) return "configuracoes";
  if (pathname.startsWith("/relatorios")) return "relatorios";
  if (pathname.startsWith("/catalogo") || pathname.startsWith("/estoque")) return "catalogo";
  if (
    ["/clientes", "/veiculos", "/fornecedores", "/relacionamento"].some((prefix) =>
      pathname.startsWith(prefix),
    )
  ) {
    return "cadastros";
  }
  if (pathname.startsWith("/agenda") || pathname.startsWith("/kanban")) return "operacao";
  return "atendimento";
}

export function allModulesEnabled(): Record<string, boolean> {
  return Object.fromEntries(ACCESS_MODULES.map((module) => [module.id, true]));
}
