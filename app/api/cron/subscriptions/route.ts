import { requireCron } from "@/lib/api/cron";
import { HttpError, ok, problem } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    requireCron(request);
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("organizations")
      .update({ subscription_status: "past_due" })
      .eq("plan", "trial")
      .lt("trial_ends_at", new Date().toISOString())
      .neq("subscription_status", "past_due")
      .select("id");
    if (error) throw new HttpError(500, "Não foi possível atualizar as assinaturas.");
    return ok({ atualizadas: data?.length ?? 0 });
  } catch (error) {
    return problem(error);
  }
}
