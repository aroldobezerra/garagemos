import Stripe from "stripe";
import { z } from "zod";
import { requireMember, requireRole } from "@/lib/api/auth";
import { requireEnv } from "@/lib/env";
import { HttpError, ok, parseBody, problem } from "@/lib/http";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAllowedOrigin } from "@/lib/api/origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({ plan: z.enum(["basic", "pro"]) });

export async function POST(request: Request) {
  try {
    requireAllowedOrigin(request);
    const ctx = await requireMember();
    requireRole(ctx, "owner");
    const input = await parseBody(request, schema);
    const admin = getSupabaseAdmin();
    const { data: org } = await admin.from("organizations").select("*").eq("id", ctx.orgId).single();
    if (!org) throw new HttpError(404, "Oficina não encontrada.");

    const stripe = new Stripe(requireEnv("STRIPE_SECRET_KEY"));
    let customerId = org.stripe_customer_id as string | null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        name: org.name,
        email: org.email,
        metadata: { org_id: ctx.orgId },
      });
      customerId = customer.id;
      await admin.from("organizations").update({ stripe_customer_id: customerId }).eq("id", ctx.orgId);
    }

    const price = requireEnv(input.plan === "pro" ? "STRIPE_PRICE_PRO" : "STRIPE_PRICE_BASIC");
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price, quantity: 1 }],
      client_reference_id: ctx.orgId,
      metadata: { org_id: ctx.orgId, plan: input.plan },
      subscription_data: { metadata: { org_id: ctx.orgId, plan: input.plan } },
      success_url: requireEnv("STRIPE_SUCCESS_URL"),
      cancel_url: requireEnv("STRIPE_CANCEL_URL"),
    });
    return ok({ url: session.url });
  } catch (error) {
    return problem(error);
  }
}
