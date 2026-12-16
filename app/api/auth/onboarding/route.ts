import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureOrganization } from "@/lib/api/onboarding";
import { ok, parseBody, problem } from "@/lib/http";
import { passwordSchema } from "@/lib/password";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requireAllowedOrigin } from "@/lib/api/origin";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(3),
  ownerName: z.string().min(3),
  email: z.string().email(),
  phone: z.string().min(8),
  document: z.string().min(11),
  password: passwordSchema,
});

export async function POST(request: Request) {
  try {
    requireAllowedOrigin(request);
    rateLimit(clientKey(request, "onboarding"), 5, 3_600_000);
    const input = await parseBody(request, schema);
    const supabase = await getSupabaseServer();
    const onboarding = {
      name: input.name,
      ownerName: input.ownerName,
      email: input.email,
      phone: input.phone,
      document: input.document,
    };
    const { error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: { data: { onboarding, full_name: input.ownerName } },
    });
    if (error) {
      console.error("[auth/onboarding] signUp:", {
        message: error.message,
        status: error.status,
        code: (error as { code?: string }).code,
      });
      const message = /already registered|já cadastrado|já registrado/i.test(error.message)
        ? "Este e-mail já possui uma conta. Entre para continuar."
        : process.env.NODE_ENV === "development"
          ? `Não foi possível criar a conta: ${error.message}`
          : "Não foi possível criar a conta. Confira os dados informados.";
      return NextResponse.json({ error: message }, { status: 409 });
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return ok({ needsConfirmation: true });

    // Cria oficina e vínculo de owner. O e-mail ainda pode precisar de confirmação,
    // mas a oficina já fica pronta para quando a sessão for restabelecida.
    await ensureOrganization(userData.user, onboarding);
    return ok({ needsConfirmation: false });
  } catch (error) {
    return problem(error);
  }
}

