import Stripe from "stripe";
import { requireEnv } from "@/lib/env";
import { HttpError, problem, ok } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function reference(value: unknown): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : (value as { id?: string }).id ?? null;
}

export async function POST(request: Request) {
  try {
    const signature = request.headers.get("stripe-signature");
    if (!signature) throw new Error("assinatura ausente");
    const body = await request.text();
    const stripe = new Stripe(requireEnv("STRIPE_SECRET_KEY"));
    const event = stripe.webhooks.constructEvent(body, signature, requireEnv("STRIPE_WEBHOOK_SECRET"));
    const admin = getSupabaseAdmin();

    const { error: duplicate } = await admin
      .from("webhook_events")
      .insert({ provider: "stripe", event_id: event.id, payload: { type: event.type } })
      .select("id")
      .maybeSingle();
    if (duplicate) return ok({ received: true, duplicate: true });

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const orgId = session.metadata?.org_id ?? session.client_reference_id;
      const plan = session.metadata?.plan;
      if (orgId && (plan === "basic" || plan === "pro")) {
        await admin
          .from("organizations")
          .update({
            plan,
            subscription_status: "active",
            stripe_customer_id: reference(session.customer),
            stripe_subscription_id: reference(session.subscription),
            trial_ends_at: null,
          })
          .eq("id", orgId);
      }
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      const orgId =
        subscription.metadata?.org_id ??
        (await admin
          .from("organizations")
          .select("id")
          .eq("stripe_subscription_id", subscription.id)
          .maybeSingle()).data?.id;
      if (orgId) {
        const active = subscription.status === "active" || subscription.status === "trialing";
        await admin
          .from("organizations")
          .update({
            plan: active ? (subscription.metadata?.plan === "pro" ? "pro" : "basic") : "trial",
            subscription_status: active ? "active" : "canceled",
          })
          .eq("id", orgId);
      }
    }

    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = reference(invoice.customer);
      if (customerId) {
        await admin
          .from("organizations")
          .update({ subscription_status: "past_due" })
          .eq("stripe_customer_id", customerId);
      }
    }

    await admin.from("webhook_events").update({ processed_at: new Date().toISOString() }).eq("provider", "stripe").eq("event_id", event.id);
    return ok({ received: true });
  } catch {
    return problem(new HttpError(400, "Assinatura do webhook inválida."));
  }
}
