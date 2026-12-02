import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { canAccessModule, type ModuleId } from "@/lib/modules";
import { fromDbRole } from "@/lib/roles";
import { assertAllowed, HttpError } from "@/lib/http";
import { getSupabaseServer } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof getSupabaseServer>>;

export type DbRole = "owner" | "manager" | "attendant" | "employee";

export interface AuthContext {
  user: User;
  orgId: string;
  memberId: string;
  role: DbRole;
  moduleAccess: Record<string, boolean>;
  mustChangePassword: boolean;
  supabase: ServerClient;
}

type CachedMember = Omit<AuthContext, "supabase"> & { expiresAt: number };
const memberCache = new Map<string, CachedMember>();
const MEMBER_CACHE_TTL_MS = 30_000;

async function authCacheKey(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.getAll().find((c) => c.name.includes("-auth-token"))?.value;
    if (!token) return null;
    // Usa um trecho estável do token para evitar chave enorme; suficiente para diferenciar sessões.
    return token.length > 80 ? `${token.slice(0, 40)}:${token.slice(-40)}` : token;
  } catch {
    return null;
  }
}

function pruneMemberCache(now: number) {
  if (memberCache.size < 200) return;
  for (const [key, value] of memberCache) {
    if (value.expiresAt <= now) memberCache.delete(key);
  }
}

export async function requireMember(): Promise<AuthContext> {
  const started = performance.now();
  const supabase = await getSupabaseServer();
  const key = await authCacheKey();
  const now = Date.now();
  const cached = key ? memberCache.get(key) : undefined;
  if (cached && cached.expiresAt > now) {
    console.log(`[api/auth] cache=hit total=${Math.round(performance.now() - started)}ms`);
    return { ...cached, supabase };
  }

  const userStarted = performance.now();
  const { data, error } = await supabase.auth.getUser();
  const userMs = Math.round(performance.now() - userStarted);
  if (error || !data.user) throw new HttpError(401, "Entre na sua conta para continuar.");

  const memberStarted = performance.now();
  const { data: membership } = await supabase
    .from("organization_members")
    .select("id, org_id, role, module_access, must_change_password")
    .eq("user_id", data.user.id)
    .eq("active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  const memberMs = Math.round(performance.now() - memberStarted);

  if (!membership) throw new HttpError(403, "Sua conta ainda não pertence a uma oficina.");

  const ctx: AuthContext = {
    user: data.user,
    orgId: membership.org_id as string,
    memberId: membership.id as string,
    role: membership.role as DbRole,
    moduleAccess: (membership.module_access as Record<string, boolean> | null) ?? {},
    mustChangePassword: membership.must_change_password === true,
    supabase,
  };
  if (key) {
    pruneMemberCache(now);
    memberCache.set(key, { ...ctx, expiresAt: now + MEMBER_CACHE_TTL_MS });
  }
  console.log(`[api/auth] cache=miss total=${Math.round(performance.now() - started)}ms getUser=${userMs}ms membership=${memberMs}ms`);
  return ctx;
}

const rank: Record<DbRole, number> = { employee: 0, attendant: 0, manager: 1, owner: 2 };

/** Único ponto de decisão de permissão: chamado em toda leitura e escrita. */
export function can(ctx: AuthContext, action: "read" | "write" | "manage" | "owner"): boolean {
  const needed = action === "read" || action === "write" ? 0 : action === "manage" ? 1 : 2;
  return rank[ctx.role] >= needed;
}

export function requireRole(ctx: AuthContext, action: "manage" | "owner"): void {
  assertAllowed(can(ctx, action), "Esta ação exige permissão de gestão.");
}

/** A matriz do papel vale sempre; moduleAccess só pode restringir. */
export function requireModule(ctx: AuthContext, module: ModuleId): void {
  assertAllowed(
    canAccessModule(fromDbRole(ctx.role), ctx.moduleAccess, module),
    "Este perfil não tem acesso a este módulo.",
  );
}

export function isTechnician(ctx: AuthContext): boolean {
  return fromDbRole(ctx.role) === "technician";
}
