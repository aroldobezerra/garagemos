import { ok, problem } from "@/lib/http";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requireAllowedOrigin } from "@/lib/api/origin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    requireAllowedOrigin(request);
    const supabase = await getSupabaseServer();
    await supabase.auth.signOut();
    return ok({ signedOut: true });
  } catch (error) {
    return problem(error);
  }
}
