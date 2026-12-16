import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";
import { HttpError, ok, parseBody, problem } from "@/lib/http";
import { passwordSchema } from "@/lib/password";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requireAllowedOrigin } from "@/lib/api/origin";

export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(6),
  newPassword: passwordSchema,
  confirmPassword: z.string().min(1, "Confirme a nova senha."),
});

export async function POST(request: Request) {
  try {
    requireAllowedOrigin(request);
    rateLimit(clientKey(request, "change-password"), 8, 60_000);
    const input = await parseBody(request, schema);
    if (input.newPassword !== input.confirmPassword) {
      throw new HttpError(400, "As senhas não coincidem.");
    }

    const supabase = await getSupabaseServer();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new HttpError(401, "Entre na sua conta para continuar.");

    // Cliente sem sessão: valida a senha atual e bloqueia a repetição da senha inicial.
    const probe = createClient(supabaseUrl(), supabaseAnonKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const email = data.user.email ?? "";
    const current = await probe.auth.signInWithPassword({ email, password: input.currentPassword });
    if (current.error) throw new HttpError(400, "Senha atual incorreta.");
    const same = await probe.auth.signInWithPassword({ email, password: input.newPassword });
    if (!same.error) throw new HttpError(400, "A nova senha não pode ser igual à senha atual.");

    const admin = getSupabaseAdmin();
    const { data: membership } = await admin
      .from("organization_members")
      .select("id")
      .eq("user_id", data.user.id)
      .eq("active", true)
      .maybeSingle();
    if (!membership) throw new HttpError(403, "Sua conta não está ativa na oficina.");

    const { error: updateError } = await supabase.auth.updateUser({ password: input.newPassword });
    if (updateError) throw new HttpError(400, updateError.message);

    const { error: flagError } = await admin
      .from("organization_members")
      .update({ must_change_password: false })
      .eq("id", membership.id);
    if (flagError) throw new HttpError(500, "Não foi possível concluir a troca de senha.");

    return ok({ changed: true });
  } catch (error) {
    return problem(error);
  }
}
