import type { User } from "@supabase/supabase-js";
import { HttpError } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { OnboardingInput, Session } from "@/lib/types";
import { toMember, toOrganization } from "./mappers";

const seedOptions: Array<{ domain: string; name: string; position: number }> = [
  { domain: "situation", name: "Aguardando peças", position: 1 },
  { domain: "situation", name: "Em execução", position: 2 },
  { domain: "situation", name: "Pronto para entrega", position: 3 },
  { domain: "location", name: "Bancada 1", position: 1 },
  { domain: "location", name: "Bancada 2", position: 2 },
  { domain: "sector", name: "Mecânica", position: 1 },
  { domain: "sector", name: "Elétrica", position: 2 },
  { domain: "payment_method", name: "PIX", position: 1 },
  { domain: "payment_method", name: "Cartão", position: 2 },
];

function slugify(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "oficina"}-${crypto.randomUUID().slice(0, 8)}`;
}

async function sessionFromMembership(admin: ReturnType<typeof getSupabaseAdmin>, userId: string, orgId: string): Promise<Session> {
  const [{ data: org }, { data: membership }] = await Promise.all([
    admin.from("organizations").select("*").eq("id", orgId).single(),
    admin
      .from("organization_members")
      .select("*, profiles(full_name, email)")
      .eq("org_id", orgId)
      .eq("user_id", userId)
      .single(),
  ]);
  if (!org || !membership) throw new HttpError(500, "Não foi possível carregar a oficina.");
  const profile = Array.isArray(membership.profiles) ? membership.profiles[0] : membership.profiles;
  return { org: toOrganization(org), member: toMember(membership, profile) };
}

/** Cria oficina + owner + configuração inicial numa única transação lógica com service_role. */
export async function ensureOrganization(user: User, input: OnboardingInput): Promise<Session> {
  const admin = getSupabaseAdmin();
  const { data: existing } = await admin
    .from("organization_members")
    .select("org_id")
    .eq("user_id", user.id)
    .eq("active", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) return sessionFromMembership(admin, user.id, existing.org_id as string);

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({
      name: input.name,
      email: input.email,
      phone: input.phone,
      document: input.document,
      slug: slugify(input.name),
      plan: "trial",
      trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
    })
    .select()
    .single();
  if (orgError || !org) throw new HttpError(500, "Não foi possível criar a oficina.");

  const { error: profileError } = await admin
    .from("profiles")
    .upsert({ id: user.id, full_name: input.name, locale: "pt-BR" }, { onConflict: "id" });
  if (profileError) throw new HttpError(500, "Não foi possível criar o perfil.");

  const { error: memberError } = await admin
    .from("organization_members")
    .insert({ org_id: org.id, user_id: user.id, role: "owner" });
  if (memberError) throw new HttpError(500, "Não foi possível vincular o proprietário.");

  const { error: optionsError } = await admin.from("setting_options").insert(
    seedOptions.map((option) => ({ ...option, org_id: org.id })),
  );
  if (optionsError) throw new HttpError(500, "Não foi possível criar as listas iniciais.");

  await admin.auth.admin.updateUserById(user.id, { user_metadata: { onboarding_done: true } });
  return sessionFromMembership(admin, user.id, org.id as string);
}
