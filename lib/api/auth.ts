import type { User } from "@supabase/supabase-js";
import { assertAllowed, HttpError } from "@/lib/http";
import { getSupabaseServer } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof getSupabaseServer>>;

export type DbRole = "owner" | "manager" | "employee";

export interface AuthContext {
  user: User;
  orgId: string;
  memberId: string;
  role: DbRole;
  supabase: ServerClient;
}

export async function requireMember(): Promise<AuthContext> {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new HttpError(401, "Entre na sua conta para continuar.");

  const { data: membership } = await supabase
    .from("organization_members")
    .select("id, org_id, role")
    .eq("user_id", data.user.id)
    .eq("active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) throw new HttpError(403, "Sua conta ainda não pertence a uma oficina.");

  return {
    user: data.user,
    orgId: membership.org_id as string,
    memberId: membership.id as string,
    role: membership.role as DbRole,
    supabase,
  };
}

const rank: Record<DbRole, number> = { employee: 0, manager: 1, owner: 2 };

/** Único ponto de decisão de permissão: chamado em toda leitura e escrita. */
export function can(ctx: AuthContext, action: "read" | "write" | "manage" | "owner"): boolean {
  const needed = action === "read" || action === "write" ? 0 : action === "manage" ? 1 : 2;
  return rank[ctx.role] >= needed;
}

export function requireRole(ctx: AuthContext, action: "manage" | "owner"): void {
  assertAllowed(can(ctx, action), "Esta ação exige permissão de gestão.");
}
