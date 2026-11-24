import { NextResponse } from "next/server";
import { z } from "zod";
import { ok, parseBody, problem } from "@/lib/http";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { getSupabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "login"), 12, 60_000);
    const input = await parseBody(request, schema);
    const supabase = await getSupabaseServer();
    const { error } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });
    if (error) throw new Error("invalid_credentials");
    return ok({ authenticated: true });
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_credentials") {
      return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
    }
    return problem(error);
  }
}
