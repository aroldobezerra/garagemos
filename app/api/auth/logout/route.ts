import { ok, problem } from "@/lib/http";
import { getSupabaseServer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const supabase = await getSupabaseServer();
    await supabase.auth.signOut();
    return ok({ signedOut: true });
  } catch (error) {
    return problem(error);
  }
}
