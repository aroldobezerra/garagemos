import { requireCron } from "@/lib/api/cron";
import { sendTransactional } from "@/lib/api/email";
import { HttpError, ok, problem } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    requireCron(request);
    const admin = getSupabaseAdmin();
    const { data: pending } = await admin
      .from("notifications")
      .select("*")
      .eq("status", "queued")
      .lte("scheduled_for", new Date().toISOString())
      .order("scheduled_for")
      .limit(50);

    let sent = 0;
    let failed = 0;
    for (const notification of pending ?? []) {
      if (notification.channel !== "email") {
        // Não fingimos entrega de canais sem provedor configurado.
        await admin
          .from("notifications")
          .update({ status: "failed", error: "Canal não configurado.", attempts: Number(notification.attempts ?? 0) + 1 })
          .eq("id", notification.id);
        failed += 1;
        continue;
      }
      try {
        const providerId = await sendTransactional({
          to: notification.recipient,
          subject: notification.subject ?? "Atualização da oficina",
          html: `<p>${String(notification.body).replace(/[<>&]/g, "")}</p>`,
        });
        await admin
          .from("notifications")
          .update({ status: "sent", sent_at: new Date().toISOString(), provider_message_id: providerId, attempts: Number(notification.attempts ?? 0) + 1 })
          .eq("id", notification.id);
        sent += 1;
      } catch {
        await admin
          .from("notifications")
          .update({ status: "failed", error: "Falha na entrega.", attempts: Number(notification.attempts ?? 0) + 1 })
          .eq("id", notification.id);
        failed += 1;
      }
    }
    return ok({ processed: (pending ?? []).length, sent, failed });
  } catch (error) {
    return problem(error instanceof HttpError ? error : error);
  }
}
