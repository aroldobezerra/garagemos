import { requireCron } from "@/lib/api/cron";
import { HttpError, ok, problem } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    requireCron(request);
    const admin = getSupabaseAdmin();
    const now = new Date().toISOString();
    const { data: appointments } = await admin
      .from("appointments")
      .select("id, org_id, email, phone, alert_channel, starts_at, short_description, alert_at, status")
      .eq("status", "scheduled")
      .not("alert_at", "is", null)
      .lte("alert_at", now)
      .limit(100);

    let queued = 0;
    for (const appointment of appointments ?? []) {
      const channel = appointment.alert_channel;
      if (channel !== "email") continue;
      const recipient = appointment.email;
      if (!recipient) continue;
      const scheduledFor = new Date(appointment.starts_at as string).toISOString();
      const idempotencyKey = `${appointment.id}|${channel}|${scheduledFor}`;
      const startsAt = new Date(appointment.starts_at as string);
      const startsInMinutes = (startsAt.getTime() - Date.now()) / 60_000;
      if (startsInMinutes < 0 || startsInMinutes > 48 * 60) {
        await admin.from("appointments").update({ alert_at: null }).eq("id", appointment.id);
        continue;
      }
      const { error } = await admin.from("notifications").insert({
        org_id: appointment.org_id,
        appointment_id: appointment.id,
        channel,
        recipient,
        subject: `Lembrete: ${appointment.short_description}`,
        body: `Você tem um atendimento agendado às ${startsAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}.`,
        status: "queued",
        scheduled_for: now,
        idempotency_key: idempotencyKey,
      });
      if (!error) queued += 1;
      await admin.from("appointments").update({ alert_at: null }).eq("id", appointment.id);
    }
    return ok({ avaliados: (appointments ?? []).length, enfileirados: queued });
  } catch (error) {
    return problem(error instanceof HttpError ? error : error);
  }
}
