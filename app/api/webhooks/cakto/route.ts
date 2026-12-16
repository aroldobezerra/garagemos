import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { caktoWebhookSecret } from "@/lib/env";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Mapeamento dos Product IDs da Cakto para planos internos
const PLAN_MAP: Record<string, "essential" | "growth"> = {
  "deaf5934-aca2-46cc-af13-d8b7346a01aa": "essential",  // GaragemOS Essential Mensal
  "f8a496e2-35da-4a36-871c-e30fa6ece804": "growth",     // GaragemOS Growth Mensal
  "49026d5a-e966-4068-804b-c1045e0eb958": "essential",  // GaragemOS Essential Anual
  "305d885b-f74b-4330-8550-7f0c35f1daef": "growth",     // GaragemOS Growth Anual
  // Adicionar IDs dos planos anuais quando criados:
  // "uuid-do-essential-anual": "essential",
  // "uuid-do-growth-anual": "growth",
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get("x-cakto-signature") || request.headers.get("x-cakto-signature-256");

    // Verificar assinatura
    const secret = caktoWebhookSecret();
    if (!secret) {
      console.error("CAKTO_WEBHOOK_SECRET not configured");
      return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
    }

    const expectedSignature = createHmac("sha256", secret)
      .update(body)
      .digest("hex");

    const receivedSignature = signature?.replace("sha256=", "") || "";
    
    // Verificar se as assinaturas têm o mesmo comprimento antes de comparar
    if (expectedSignature.length !== receivedSignature.length || 
        !timingSafeEqual(Buffer.from(expectedSignature, "hex"), Buffer.from(receivedSignature, "hex"))) {
      console.error("Invalid webhook signature", { expectedLen: expectedSignature.length, receivedLen: receivedSignature.length });
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const payload = JSON.parse(body);

    // Processar evento
    if (payload.event === "purchase_approved") {
      await handlePurchaseApproved(payload.data);
    } else if (payload.event === "purchase_refunded" || payload.event === "purchase_canceled") {
      await handleRefundOrCancellation(payload.data);
    } else if (payload.event === "subscription_cancelled" || payload.event === "subscription_payment_failed") {
      await handleSubscriptionIssue(payload.data);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Cakto webhook error:", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}

// Tipos baseados no payload real da Cakto
interface CaktoWebhookPayload {
  event: string;
  data: {
    id: string;                    // order ID
    status: string;                // "paid", "refunded", "cancelled"
    product: {
      id: string;                  // Cakto product ID
      name: string;
      short_id: string;            // short ID like "AckhQ75"
    };
    customer: {
      name: string;
      email: string;
      phone: string;
      docType: string;
      docNumber: string;           // CPF
      birthDate: string | null;
    };
    subscription?: {
      id: string;
      status: string;
      product: string;
      current_period: number;
      next_payment_date: string;
    };
    paymentMethod: string;
    paymentMethodName: string;
    amount: number;                // valor em centavos
    currency: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
  };
  secret: string;
}

async function handlePurchaseApproved(data: any) {
  // 1. Mapear product_id da Cakto para plano interno
  const productId = data.product?.id;
  const planId = PLAN_MAP[productId];

  if (!planId) {
    console.error("Product ID não mapeado:", productId);
    return;
  }

  // 2. Buscar usuário pelo email
  const { data: users } = await supabase.auth.admin.listUsers();
  const user = users.users.find(u => u.email === data.customer.email);
  
  if (!user) {
    console.error("Usuário não encontrado:", data.customer.email);
    return;
  }

  // 2. Determinar periodicidade (monthly/annual) - baseado no nome do produto
  const period = data.product?.name?.toLowerCase().includes("anual") ? "annual" : "monthly";

  // 3. Atualizar/criar assinatura
  const subscriptionData = {
    user_id: user.id,
    plan: planId, // "essential" ou "growth"
    status: "active",
    cakto_subscription_id: data.subscription?.id,
    billing_period: "monthly", // TODO: determinar baseado no plano
    current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    cakto_customer_email: data.customer.email,
    cakto_customer_name: data.customer.name,
    cakto_customer_document: data.customer.docNumber,
  };

  await supabase.from("subscriptions").upsert(subscriptionData, {
    onConflict: "user_id",
  });

  // 4. Criar/atualizar organização se não existir
  const { data: existingOrg } = await supabase
    .from("organizations")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  if (!existingOrg) {
    await supabase.from("organizations").insert({
      owner_id: user.id,
      name: `${data.customer.name}'s Oficina`,
      plan: planId, // "essential" ou "growth"
      subscription_status: "active",
    });
  }
}

async function handleRefundOrCancellation(data: any) {
  const { data: users } = await supabase.auth.admin.listUsers();
  const user = users.users.find(u => u.email === data.customer?.email);
  if (user) {
    await supabase.from("subscriptions").update({
      status: "cancelled",
      canceled_at: new Date().toISOString(),
    }).eq("user_id", user.id);
  }
}

async function handleSubscriptionIssue(data: any) {
  // Tratar falha de pagamento / cancelamento de assinatura
  const { data: users } = await supabase.auth.admin.listUsers();
  const user = users.users.find(u => u.email === data.customer?.email);
  if (user) {
    await supabase.from("subscriptions").update({
      status: "past_due", // ou "cancelled"
    }).eq("user_id", user.id);
  }
}