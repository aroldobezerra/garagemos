import { z } from "zod";
import { siteUrl } from "@/lib/env";
import { ok, parseBody, problem } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requireAllowedOrigin } from "@/lib/api/origin";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export async function POST(request: Request) {
  try {
    requireAllowedOrigin(request);
    rateLimit(clientKey(request, "forgot-password"), 5, 3_600_000);
    const input = await parseBody(request, schema);
    const baseUrl = siteUrl().replace(/\/$/, "");
    const redirectTo = `${baseUrl}/auth/confirm?next=/redefinir-senha&type=recovery`;

    const supabase = await getSupabaseServer();
    const { error } = await supabase.auth.resetPasswordForEmail(input.email, { redirectTo });
    if (error) {
      console.error("[auth/forgot-password]", {
        message: error.message,
        status: error.status,
        code: (error as { code?: string }).code,
      });
    }

    // A mesma resposta evita confirmar se o e-mail existe.
    return ok({ sent: true });
  } catch (error) {
    return problem(error);
  }
}
