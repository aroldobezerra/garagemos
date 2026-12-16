import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { z } from "zod";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";
import { HttpError, ok, parseBody, problem } from "@/lib/http";
import { passwordSchema } from "@/lib/password";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { recoveryCookie, verifyRecoveryToken } from "@/lib/recovery";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requireAllowedOrigin } from "@/lib/api/origin";

export const dynamic = "force-dynamic";

const invalidLinkMessage = "Link expirado ou inválido. Solicite uma nova recuperação.";

const schema = z.object({
  password: passwordSchema,
  confirmPassword: z.string().min(1, "Confirme a nova senha."),
});

export async function POST(request: Request) {
  try {
    requireAllowedOrigin(request);
    rateLimit(clientKey(request, "reset-password"), 8, 60_000);
    const input = await parseBody(request, schema);
    if (input.password !== input.confirmPassword) {
      throw new HttpError(400, "As senhas não coincidem.");
    }

    const supabase = await getSupabaseServer();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw new HttpError(401, invalidLinkMessage);

    const cookieStore = await cookies();
    if (!verifyRecoveryToken(cookieStore.get(recoveryCookie.name)?.value, data.user.id)) {
      throw new HttpError(401, invalidLinkMessage);
    }

    const email = data.user.email;
    if (email) {
      const probe = createClient(supabaseUrl(), supabaseAnonKey(), {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const same = await probe.auth.signInWithPassword({ email, password: input.password });
      if (!same.error) throw new HttpError(400, "A nova senha não pode ser igual à atual.");
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: input.password });
    if (updateError) throw new HttpError(400, updateError.message);

    const admin = getSupabaseAdmin();
    const { error: flagError } = await admin
      .from("organization_members")
      .update({ must_change_password: false })
      .eq("user_id", data.user.id)
      .eq("active", true);
    if (flagError) {
      console.error("[auth/reset-password] clear must_change_password:", flagError.message);
    }

    await supabase.auth.signOut();
    cookieStore.delete(recoveryCookie.name);
    return ok({ reset: true });
  } catch (error) {
    return problem(error);
  }
}
