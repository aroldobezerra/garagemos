import { HttpError, ok, problem } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { verifyOrderToken } from "@/lib/api/links";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { token } = await context.params;
    const payload = verifyOrderToken(token);
    const admin = getSupabaseAdmin();

    const { data: order } = await admin
      .from("service_orders")
      .select("*")
      .eq("org_id", payload.org)
      .eq("id", payload.order)
      .maybeSingle();
    if (!order) throw new HttpError(404, "Atendimento não encontrado.");

    const clientId = order.client_id as string;
    const [{ data: client }, { data: items }, { data: option }] = await Promise.all([
      admin.from("clients").select("name, trade_name").eq("org_id", payload.org).eq("id", clientId).maybeSingle(),
      admin
        .from("budget_items")
        .select("description, quantity, total_cents")
        .eq("org_id", payload.org)
        .eq("service_order_id", payload.order)
        .eq("approval", "approved")
        .order("position"),
      order.situation_id
        ? admin.from("setting_options").select("name").eq("org_id", payload.org).eq("id", order.situation_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    return ok({
      order: `OS-${String(order.number).padStart(4, "0")}`,
      customerName: client?.trade_name || client?.name || "Cliente",
      situation: option?.name ?? "",
      status: order.status,
      forecastAt: order.forecast_at,
      items: (items ?? []).map((item) => ({
        description: item.description,
        quantity: Number(item.quantity),
        totalCents: Number(item.total_cents),
      })),
      totalCents: (items ?? []).reduce((sum, item) => sum + Number(item.total_cents), 0),
    });
  } catch (error) {
    return problem(error);
  }
}
