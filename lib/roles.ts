import type { Role } from "./types";

/** Papéis da oficina. O administrador da plataforma fica fora desta lista. */
export const ORG_ROLES = [
  { value: "owner", label: "Dono" },
  { value: "manager", label: "Gerente" },
  { value: "attendant", label: "Atendente" },
  { value: "technician", label: "Mecânico" },
] as const;

export const ASSIGNABLE_ROLES = ORG_ROLES.filter((role) => role.value !== "owner");

/** Normaliza papéis vindos do banco, do localStorage ou de estado antigo. */
export function normalizeRole(value: unknown): Role {
  if (value === "owner" || value === "manager" || value === "attendant" || value === "technician") {
    return value;
  }
  if (value === "platform_admin") return "owner";
  if (value === "employee") return "technician";
  return "technician";
}

/** Converte o papel da interface para o valor guardado no banco. */
export function toDbRole(role: Role | "employee"): "owner" | "manager" | "attendant" | "employee" {
  if (role === "technician" || role === "platform_admin" || role === "employee") return "employee";
  return role;
}

export function fromDbRole(role: string): Role {
  return normalizeRole(role);
}

export function roleLabel(role: Role | undefined): string {
  return ORG_ROLES.find((item) => item.value === role)?.label ?? "Membro";
}
