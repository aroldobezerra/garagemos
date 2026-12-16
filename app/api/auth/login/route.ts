import { NextResponse } from "next/server";
import { z } from "zod";
import { ok, parseBody, problem } from "@/lib/http";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { getSupabaseServer } from "@/lib/supabase/server";
import { ensureOrganization } from "@/lib/api/onboarding";
import { requireAllowedOrigin } from "@/lib/api/origin";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(request: Request) {
  try {
    requireAllowedOrigin(request);
    rateLimit(clientKey(request, "login"), 12, 60_000);
    const input = await parseBody(request, schema);
    const supabase = await getSupabaseServer();
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });
    if (error) {
      console.error("[auth/login] signInWithPassword:", {
        message: error.message,
        status: error.status,
        code: (error as { code?: string }).code,
      });
      const message =
        process.env.NODE_ENV === "development"
          ? `Não foi possível entrar: ${error.message}`
          : "E-mail ou senha incorretos.";
      return NextResponse.json({ error: message }, { status: 401 });
    }

    // Se o usuário não tem organização vinculada, cria automaticamente
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (user) {
      try {
        const { data: existing } = await supabase
          .from("organization_members")
          .select("org_id")
          .eq("user_id", user.id)
          .eq("active", true)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (!existing) {
          const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
          const onboarding = metadata.onboarding as Record<string, unknown> | undefined;
          const orgName = typeof onboarding?.name === "string" ? onboarding.name : (typeof metadata.full_name === "string" ? metadata.full_name : input.email.split("@")[0]);
          const ownerName = typeof onboarding?.ownerName === "string"
            ? onboarding.ownerName
            : (typeof metadata.full_name === "string" ? metadata.full_name : orgName);
          await ensureOrganization(user, {
            name: orgName,
            ownerName,
            email: user.email ?? input.email,
            phone: typeof onboarding?.phone === "string" ? onboarding.phone : "",
            document: typeof onboarding?.document === "string" ? onboarding.document : "",
          });
        }
      } catch (orgError) {
        console.error("[auth/login] ensureOrganization:", orgError);
        // Se falhar ao criar organização, continua o login sem bloquear
      }
    }

    return ok({ authenticated: true });
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_credentials") {
      return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
    }
    return problem(error);
  }
}
