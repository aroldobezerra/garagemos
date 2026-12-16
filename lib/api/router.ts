import { z } from "zod";
import { can, isTechnician, requireMember, requireModule, requireRole, type AuthContext } from "@/lib/api/auth";
import { sendTransactional, orderEmailHtml } from "@/lib/api/email";
import { createOrderLink } from "@/lib/api/links";
import { ensureOrganization } from "@/lib/api/onboarding";
import {
  accountToRow,
  appointmentToRow,
  budgetItemToRow,
  budgetToRow,
  budgetTotalItemRow,
  cashMovementToRow,
  catalogToRow,
  clientContactsFromInput,
  clientToRow,
  partRequestToRow,
  saleItemToRow,
  saleToRow,
  serviceOrderToRow,
  supplierToRow,
  toAccount,
  toAppointment,
  toBudget,
  toBudgetItem,
  toCashMovement,
  toCashRegister,
  toCatalogItem,
  toChecklistAnswer,
  toClient,
  toNPS,
  toOption,
  toPartRequest,
  toPayment,
  toPhoto,
  toPurchaseOrder,
  toPurchaseOrderItem,
  toSale,
  toSend,
  toServiceOrder,
  toOrganization,
  toSupplier,
  toVehicle,
  vehicleToRow,
} from "@/lib/api/mappers";
import { isCashInflow } from "@/lib/cash-movements";
import { resolveModuleAccess } from "@/lib/modules";
import { passwordSchema, generateInitialPassword } from "@/lib/password";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { fromDbRole, toDbRole } from "@/lib/roles";
import { assertAllowed, assertFound, HttpError, noContent, ok, parseBody, parseQuery, problem } from "@/lib/http";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { Approval, CashMovementType, CatalogKind, OrderStatus, PartStatus } from "@/lib/types";

type SupabaseServer = Awaited<ReturnType<typeof getSupabaseServer>>;
type Row = Record<string, any>;

const idSchema = z.string().uuid("Identificador inválido.");

/** Auditoria das mutações de equipe. Nunca registrar senha, token ou link. */
async function auditTeamAction(
  ctx: AuthContext,
  action: string,
  memberId: string,
  fields: string[] = [],
) {
  const admin = getSupabaseAdmin();
  await admin.from("audit_logs").insert({
    org_id: ctx.orgId,
    actor_id: ctx.user.id,
    entity: "organization_members",
    entity_id: memberId,
    action,
    metadata: { fields },
  });
}

const budgetBodySchema = z.object({
  clientId: z.string().uuid("Selecione o cliente."),
  vehicleId: z.string().uuid("Selecione o veículo."),
  description: z.string().min(2, "Descreva o orçamento."),
  validUntil: z.string().min(1, "Informe a validade."),
  totalCents: z.coerce.number().min(0, "Informe um valor válido."),
});

const saleBodySchema = z.object({
  clientId: z.string().uuid("Selecione o cliente."),
  serviceOrderId: z.string().uuid().nullable().optional(),
  description: z.string().min(2, "Descreva a venda."),
  totalCents: z.coerce.number().int().positive("Informe um valor maior que zero."),
  paymentMethod: z.string().min(1),
  reference: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  payments: z.array(z.object({
    method: z.string().min(1),
    amountCents: z.coerce.number().int().nonnegative(),
  })).min(1, "Informe ao menos uma forma de pagamento."),
  items: z.array(z.object({
    kind: z.enum(["product", "service", "manual"]),
    catalogId: z.string().uuid().nullable().optional(),
    description: z.string().min(1),
    quantity: z.coerce.number().positive(),
    unitPriceCents: z.coerce.number().int().nonnegative(),
    totalCents: z.coerce.number().int().nonnegative(),
  })),
});

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));

async function optionsFor(ctx: AuthContext): Promise<Row[]> {
  const { data } = await ctx.supabase
    .from("setting_options")
    .select("id, org_id, domain, name, active, position")
    .eq("org_id", ctx.orgId);
  return data ?? [];
}

async function membersFor(ctx: AuthContext): Promise<Row[]> {
  const { data } = await ctx.supabase
    .from("organization_members")
    .select("id, org_id, user_id, role, active, module_access, must_change_password, profiles(full_name, email)")
    .eq("org_id", ctx.orgId);
  const rows = (data ?? []) as Row[];
  const userIds = rows.map((row) => row.user_id).filter(Boolean);
  if (userIds.length === 0) return rows;
  const admin = getSupabaseAdmin();
  const { data: profiles } = await admin.from("profiles").select("id, full_name, email").in("id", userIds);
  const byId = new Map(((profiles ?? []) as Row[]).map((profile) => [profile.id, profile]));
  return rows.map((row) => ({ ...row, profiles: byId.get(row.user_id) ?? row.profiles }));
}

async function orderFor(ctx: AuthContext, orderId: string): Promise<Row> {
  const { data } = await ctx.supabase
    .from("service_orders")
    .select("*")
    .eq("org_id", ctx.orgId)
    .eq("id", orderId)
    .maybeSingle();
  const row = assertFound(data, "Ordem de serviço não encontrada.");
  if (isTechnician(ctx) && row.responsible_id !== ctx.memberId) {
    throw new HttpError(403, "Esta ordem não está atribuída a você.");
  }
  return row;
}

function profileName(row: Row): string {
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return text(profile?.full_name);
}

async function clientsMap(ctx: AuthContext): Promise<Map<string, string>> {
  const { data } = await ctx.supabase.from("clients").select("id, name").eq("org_id", ctx.orgId);
  return new Map((data ?? []).map((row) => [row.id as string, row.name as string]));
}

async function vehiclesMap(ctx: AuthContext): Promise<Map<string, string>> {
  const { data } = await ctx.supabase.from("vehicles").select("id, plate").eq("org_id", ctx.orgId);
  return new Map((data ?? []).map((row) => [row.id as string, row.plate as string]));
}

async function optionIdFor(ctx: AuthContext, domain: string, name: string): Promise<string | null> {
  if (!name) return null;
  const { data } = await ctx.supabase
    .from("setting_options")
    .select("id")
    .eq("org_id", ctx.orgId)
    .eq("domain", domain)
    .eq("name", name)
    .maybeSingle();
  return data?.id ?? null;
}

async function memberIdForName(ctx: AuthContext, name: string): Promise<string | null> {
  if (!name) return null;
  const members = await membersFor(ctx);
  return members.find((member) => profileName(member) === name)?.id ?? null;
}

async function handleMe(request: Request) {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new HttpError(401, "Entre na sua conta para continuar.");

  const { data: membership } = await supabase
    .from("organization_members")
    .select("id, org_id")
    .eq("user_id", data.user.id)
    .eq("active", true)
    .maybeSingle();

  if (!membership) {
    const metadata = (data.user.user_metadata ?? {}) as Row;
    const onboarding = metadata.onboarding as Row | undefined;
    if (!onboarding?.name || !onboarding?.email) throw new HttpError(403, "Sua conta ainda não pertence a uma oficina.");
    try {
      const session = await ensureOrganization(data.user, {
        name: text(onboarding.name),
        ownerName: text(onboarding.ownerName) || text(metadata.full_name) || text(onboarding.name),
        email: text(onboarding.email),
        phone: text(onboarding.phone),
        document: text(onboarding.document),
      });
      return ok(session);
    } catch (error) {
      console.error("[api/me] ensureOrganization:", error);
      throw error;
    }
  }

  const { data: org } = await supabase.from("organizations").select("*").eq("id", membership.org_id).single();
  const { data: member } = await supabase
    .from("organization_members")
    .select("*, profiles(full_name, email)")
    .eq("id", membership.id)
    .single();
  const profile = Array.isArray(member?.profiles) ? member?.profiles[0] : member?.profiles;
  return ok({
    org: toOrganization(org),
    member: {
      id: member.id,
      orgId: member.org_id,
      name: profile?.full_name ?? "",
      email: profile?.email ?? data.user.email ?? "",
      role: fromDbRole(member.role),
      active: member.active,
      moduleAccess: (member.module_access as Record<string, boolean> | null) ?? undefined,
      mustChangePassword: member.must_change_password === true,
      platformAdmin: isPlatformAdminEmail(data.user.email),
    },
  });
}

async function handleOptions(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ domain: z.string().optional() }));
      let builder = ctx.supabase.from("setting_options").select("*").eq("org_id", ctx.orgId);
      if (query.domain) builder = builder.eq("domain", query.domain);
      const { data } = await builder.order("position");
      return ok((data ?? []).map(toOption));
    }
    if (request.method === "POST") {
      requireRole(ctx, "manage");
      const input = await parseBody(request, z.object({ domain: idSchema.optional(), name: z.string().min(1), domainName: z.string().optional() }));
      const domain = input.domainName ?? input.domain;
      if (!domain || !["situation", "location", "sector", "payment_method"].includes(domain)) {
        throw new HttpError(400, "Domínio inválido.");
      }
      const { data, error } = await ctx.supabase
        .from("setting_options")
        .insert({ org_id: ctx.orgId, domain, name: input.name, position: 99 })
        .select()
        .single();
      if (error) throw new HttpError(409, "Essa opção já existe.");
      return ok(toOption(data), 201);
    }
  }
  if (rest.length === 1 && request.method === "PATCH") {
    requireRole(ctx, "manage");
    const id = idSchema.parse(rest[0]);
    const input = await parseBody(request, z.object({ active: z.boolean() }));
    const { data } = await ctx.supabase
      .from("setting_options")
      .update({ active: input.active })
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .select()
      .single();
    return ok(toOption(assertFound(data)));
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handleClients(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ q: z.string().optional() }));
      let builder = ctx.supabase.from("clients").select("*").eq("org_id", ctx.orgId);
      if (query.q) {
        const pattern = `%${query.q}%`;
        builder = builder.or(`name.ilike.${pattern},cpf.ilike.${pattern},cnpj.ilike.${pattern}`);
      }
      const { data } = await builder.order("name").limit(200);
      const ids = (data ?? []).map((row) => row.id as string);
      const { data: contacts } = ids.length
        ? await ctx.supabase.from("client_contacts").select("*").in("client_id", ids)
        : { data: [] };
      return ok((data ?? []).map((row) =>
        toClient(row, (contacts ?? []).filter((contact) => contact.client_id === row.id)),
      ));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.record(z.unknown()));
      const { data: created, error } = await ctx.supabase
        .from("clients")
        .insert({ org_id: ctx.orgId, ...clientToRow(input) })
        .select()
        .single();
      if (error || !created) throw new HttpError(409, "Não foi possível salvar o cliente. Verifique o documento.");
      const contacts = clientContactsFromInput(input).map((contact) => ({
        ...contact,
        org_id: ctx.orgId,
        client_id: created.id,
      }));
      if (contacts.length) {
        const { error: contactsError } = await ctx.supabase.from("client_contacts").insert(contacts);
        if (contactsError) await ctx.supabase.from("clients").delete().eq("id", created.id);
      }
      return ok(toClient(created, clientContactsFromInput(input) as Row[]), 201);
    }
  }
  if (rest.length === 1) {
    const id = idSchema.parse(rest[0]);
    if (request.method === "GET") {
      const { data } = await ctx.supabase.from("clients").select("*").eq("org_id", ctx.orgId).eq("id", id).maybeSingle();
      if (!data) return ok(null);
      const { data: contacts } = await ctx.supabase.from("client_contacts").select("*").eq("client_id", id);
      return ok(toClient(data, contacts ?? []));
    }
    if (request.method === "PATCH") {
      const input = await parseBody(request, z.record(z.unknown()));
      const { data, error } = await ctx.supabase
        .from("clients")
        .update(clientToRow(input))
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error || !data) throw new HttpError(409, "Não foi possível salvar o cliente. Verifique o documento.");
      const contacts = clientContactsFromInput(input).map((contact) => ({
        ...contact,
        org_id: ctx.orgId,
        client_id: id,
      }));
      const { error: deleteError } = await ctx.supabase
        .from("client_contacts")
        .delete()
        .eq("org_id", ctx.orgId)
        .eq("client_id", id);
      if (deleteError) throw new HttpError(409, "Não foi possível atualizar os contatos do cliente.");
      if (contacts.length) {
        const { error: contactsError } = await ctx.supabase.from("client_contacts").insert(contacts);
        if (contactsError) throw new HttpError(409, "Não foi possível atualizar os contatos do cliente.");
      }
      return ok(toClient(data, contacts as Row[]));
    }
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handleSuppliers(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ q: z.string().optional() }));
      let builder = ctx.supabase.from("suppliers").select("*").eq("org_id", ctx.orgId);
      if (query.q) {
        const pattern = `%${query.q}%`;
        builder = builder.or(`name.ilike.${pattern},document.ilike.${pattern},trade_name.ilike.${pattern}`);
      }
      const { data, error } = await builder.order("name").limit(300);
      if (error) throw new HttpError(500, "Não foi possível carregar fornecedores.");
      return ok((data ?? []).map(toSupplier));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.record(z.unknown()));
      const name = text(input.name).trim();
      if (!name) throw new HttpError(400, "Informe o nome do fornecedor.");
      const { data, error } = await ctx.supabase
        .from("suppliers")
        .insert(supplierToRow(input, ctx.orgId, true))
        .select()
        .single();
      if (error || !data) throw new HttpError(409, "Não foi possível salvar o fornecedor.");
      return ok(toSupplier(data), 201);
    }
  }

  if (rest.length === 1) {
    const id = idSchema.parse(rest[0]);
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("suppliers")
        .select("*")
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .maybeSingle();
      return ok(data ? toSupplier(data) : null);
    }
    if (request.method === "PATCH") {
      const input = await parseBody(request, z.record(z.unknown()));
      const { data, error } = await ctx.supabase
        .from("suppliers")
        .update(supplierToRow(input, ctx.orgId, false))
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error || !data) throw new HttpError(409, "Não foi possível salvar o fornecedor.");
      return ok(toSupplier(data));
    }
  }

  if (rest.length === 2 && rest[1] === "active" && request.method === "PATCH") {
    const id = idSchema.parse(rest[0]);
    const input = await parseBody(request, z.object({ active: z.boolean() }));
    const { data, error } = await ctx.supabase
      .from("suppliers")
      .update({ active: input.active })
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error || !data) throw new HttpError(409, "Não foi possível atualizar o fornecedor.");
    return ok(toSupplier(data));
  }

  throw new HttpError(405, "Método não permitido.");
}

async function handleNPS(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const { data, error } = await ctx.supabase
        .from("nps")
        .select("*")
        .eq("org_id", ctx.orgId)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw new HttpError(500, "Não foi possível carregar avaliações NPS.");
      return ok((data ?? []).map(toNPS));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.object({
        clientId: z.string().uuid(),
        score: z.number().int().min(0).max(10),
        comment: z.string().optional(),
      }));
      const { data: client } = await ctx.supabase
        .from("clients")
        .select("id")
        .eq("org_id", ctx.orgId)
        .eq("id", input.clientId)
        .maybeSingle();
      if (!client) throw new HttpError(404, "Cliente não encontrado.");
      const { data, error } = await ctx.supabase
        .from("nps")
        .insert({
          org_id: ctx.orgId,
          client_id: input.clientId,
          score: input.score,
          comment: input.comment ?? null,
        })
        .select()
        .single();
      if (error || !data) throw new HttpError(409, "Não foi possível salvar a avaliação NPS.");
      return ok(toNPS(data), 201);
    }
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handlePurchaseOrders(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ q: z.string().optional() }));
      let builder = ctx.supabase
        .from("purchase_orders")
        .select("*")
        .eq("org_id", ctx.orgId);
      if (query.q) {
        const pattern = `%${query.q}%`;
        builder = builder.or(`number.ilike.${pattern},description.ilike.${pattern}`);
      }
      const { data } = await builder.order("created_at", { ascending: false }).limit(200);
      return ok((data ?? []).map(toPurchaseOrder));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.object({
        supplierId: z.string().uuid(),
        description: z.string().min(1),
        expectedAt: z.string().optional(),
        notes: z.string().optional(),
      }));
      const { data: supplier } = await ctx.supabase
        .from("suppliers")
        .select("id")
        .eq("org_id", ctx.orgId)
        .eq("id", input.supplierId)
        .maybeSingle();
      if (!supplier) throw new HttpError(404, "Fornecedor não encontrado.");
      const { data, error } = await ctx.supabase
        .from("purchase_orders")
        .insert({
          org_id: ctx.orgId,
          supplier_id: input.supplierId,
          description: input.description,
          expected_at: input.expectedAt ?? null,
          notes: input.notes ?? null,
          status: "open",
        })
        .select()
        .single();
      if (error || !data) throw new HttpError(409, "Não foi possível criar o pedido de compra.");
      return ok(toPurchaseOrder(data), 201);
    }
  }

  if (rest.length === 1) {
    const id = idSchema.parse(rest[0]);
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("purchase_orders")
        .select("*")
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .maybeSingle();
      return ok(data ? toPurchaseOrder(data) : null);
    }
    if (request.method === "PATCH" && rest[0] === "status") {
      const input = await parseBody(request, z.object({
        status: z.enum(["open", "received", "cancelled"]),
      }));
      const { data, error } = await ctx.supabase
        .from("purchase_orders")
        .update({ status: input.status })
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error || !data) throw new HttpError(409, "Não foi possível atualizar o status.");
      return ok(toPurchaseOrder(data));
    }
  }

  if (rest.length === 1 && rest[0] !== "status") {
    const purchaseOrderId = idSchema.parse(rest[0]);
    if (rest.length === 1 && request.method === "GET") {
      // /purchase-orders/:id/items
      if (request.method === "GET") {
        const { data } = await ctx.supabase
          .from("purchase_order_items")
          .select("*")
          .eq("org_id", ctx.orgId)
          .eq("purchase_order_id", purchaseOrderId)
          .order("created_at");
        return ok((data ?? []).map(toPurchaseOrderItem));
      }
    }
    if (request.method === "POST") {
      // /purchase-orders/:id/items
      const input = await parseBody(request, z.object({
        catalogItemId: z.string().uuid().optional(),
        description: z.string().min(1),
        quantity: z.number().int().positive(),
        unitPriceCents: z.number().int().nonnegative(),
        totalCents: z.number().int().nonnegative(),
        receivedQuantity: z.number().int().nonnegative().default(0),
      }));
      const { data: po } = await ctx.supabase
        .from("purchase_orders")
        .select("id")
        .eq("org_id", ctx.orgId)
        .eq("id", purchaseOrderId)
        .maybeSingle();
      if (!po) throw new HttpError(404, "Pedido de compra não encontrado.");
      const { data, error } = await ctx.supabase
        .from("purchase_order_items")
        .insert({
          org_id: ctx.orgId,
          purchase_order_id: purchaseOrderId,
          catalog_item_id: input.catalogItemId ?? null,
          description: input.description,
          quantity: input.quantity,
          unit_price_cents: input.unitPriceCents,
          total_cents: input.totalCents,
          received_quantity: input.receivedQuantity,
        })
        .select()
        .single();
      if (error || !data) throw new HttpError(409, "Não foi possível adicionar o item.");
      // Atualizar total do pedido
      await ctx.supabase.rpc("recalc_purchase_order_total", { po_id: purchaseOrderId });
      return ok(toPurchaseOrderItem(data), 201);
    }
  }

  if (rest.length === 2 && rest[1] === "receive" && request.method === "POST") {
    // /purchase-orders/items/:itemId/receive
    const itemId = idSchema.parse(rest[0]);
    const input = await parseBody(request, z.object({
      receivedQuantity: z.number().int().positive(),
    }));
    const { data, error } = await ctx.supabase
      .from("purchase_order_items")
      .update({ received_quantity: input.receivedQuantity })
      .eq("org_id", ctx.orgId)
      .eq("id", itemId)
      .select()
      .maybeSingle();
    if (error || !data) throw new HttpError(409, "Não foi possível receber o item.");
    // Atualizar total do pedido
    await ctx.supabase.rpc("recalc_purchase_order_total", { po_id: data.purchase_order_id });
    return ok(toPurchaseOrderItem(data));
  }

  throw new HttpError(405, "Método não permitido.");
}

async function handleVehicles(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ q: z.string().optional() }));
      let builder = ctx.supabase.from("vehicles").select("*").eq("org_id", ctx.orgId);
      if (query.q) {
        const pattern = `%${query.q}%`;
        builder = builder.or(`plate.ilike.${pattern},model.ilike.${pattern},brand.ilike.${pattern}`);
      }
      const { data } = await builder.order("plate").limit(200);
      return ok((data ?? []).map(toVehicle));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.record(z.unknown()));
      const { data, error } = await ctx.supabase
        .from("vehicles")
        .insert({ org_id: ctx.orgId, ...vehicleToRow(input) })
        .select()
        .single();
      if (error) throw new HttpError(409, "Não foi possível salvar o veículo. A placa já existe?");
      return ok(toVehicle(data), 201);
    }
  }
  if (rest.length === 1 && request.method === "GET") {
    const { data } = await ctx.supabase
      .from("vehicles")
      .select("*")
      .eq("org_id", ctx.orgId)
      .eq("id", idSchema.parse(rest[0]))
      .maybeSingle();
    return ok(data ? toVehicle(data) : null);
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handleOrders(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ q: z.string().optional() }));
      let ordersQuery = ctx.supabase
        .from("service_orders")
        .select("*")
        .eq("org_id", ctx.orgId);
      if (isTechnician(ctx)) ordersQuery = ordersQuery.eq("responsible_id", ctx.memberId);
      const [orders, clientNames, plateNames] = await Promise.all([
        ordersQuery.order("entry_at", { ascending: false }).limit(300),
        clientsMap(ctx),
        vehiclesMap(ctx),
      ]);
      const options = await optionsFor(ctx);
      const needle = (query.q ?? "").toLocaleLowerCase("pt-BR");
      const filtered = (orders.data ?? []).filter((order) => {
        if (!needle) return true;
        return [order.number, clientNames.get(order.client_id), plateNames.get(order.vehicle_id)]
          .some((value) => text(value).toLocaleLowerCase("pt-BR").includes(needle));
      });
      return ok(filtered.map((order) => toServiceOrder(order, options)));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.record(z.unknown()));
      const options = await optionsFor(ctx);
      const row = serviceOrderToRow(input, options, true, ctx.orgId);
      const { data: numberRow, error: numberError } = await ctx.supabase
        .rpc("next_service_order_number", { p_org_id: ctx.orgId });
      if (numberError || !numberRow) throw new HttpError(500, "Não foi possible numerar a ordem.");
      const { data, error } = await ctx.supabase
        .from("service_orders")
        .insert({ ...row, number: Number(numberRow) })
        .select()
        .single();
      if (error) throw new HttpError(400, "Não foi possível abrir a ordem. Confira cliente, veículo e datas.");
      return ok(toServiceOrder(data, options), 201);
    }
  }

  const [orderId, ...tail] = rest;
  if (!orderId) throw new HttpError(404, "Ordem não encontrada.");
  const parsedOrderId = idSchema.parse(orderId);

  if (tail.length === 0) {
    if (request.method === "GET") {
      const order = await orderFor(ctx, parsedOrderId);
      return ok(toServiceOrder(order, await optionsFor(ctx)));
    }
    if (request.method === "PATCH") {
      const input = await parseBody(request, z.record(z.unknown()));
      const options = await optionsFor(ctx);
      const current = await orderFor(ctx, parsedOrderId);
      const patch: Row = {};
      if (input.status !== undefined) {
        const status = z
          .enum(["open", "approved", "delivered", "cancelled"])
          .parse(input.status) as OrderStatus;
        const dbStatus = status === "open" ? "in_progress" : status;
        patch.status = dbStatus;
        if (dbStatus === "delivered") patch.delivered_at = new Date().toISOString();
      }
      const editable = [
        "clientId", "vehicleId", "responsibleId", "situation", "location", "km",
        "entryAt", "forecastAt", "tow", "reservice", "internalNotes", "customerDescription",
      ];
      if (editable.some((key) => key in input)) {
        const row = serviceOrderToRow(
          { ...input, status: input.status ?? current.status },
          options,
          false,
          ctx.orgId,
        );
        Object.assign(patch, row);
      }
      if (!Object.keys(patch).length) throw new HttpError(400, "Nada para atualizar na ordem.");
      const { data } = await ctx.supabase
        .from("service_orders")
        .update(patch)
        .eq("org_id", ctx.orgId)
        .eq("id", parsedOrderId)
        .select()
        .single();
      return ok(toServiceOrder(assertFound(data), options));
    }
  }

  if (tail[0] === "items") {
    await orderFor(ctx, parsedOrderId);
    if (tail.length === 1) {
      if (request.method === "GET") {
        const [items, members, sectors] = await Promise.all([
          ctx.supabase.from("budget_items").select("*").eq("service_order_id", parsedOrderId).eq("org_id", ctx.orgId).order("position"),
          membersFor(ctx),
          optionsFor(ctx),
        ]);
        return ok((items.data ?? []).map((item) =>
          toBudgetItem(item, members, sectors.filter((option) => option.domain === "sector")),
        ));
      }
      if (request.method === "POST") {
        const input = await parseBody(request, z.record(z.unknown()));
        const memberId = await memberIdForName(ctx, text(input.responsible));
        const sectorId = await optionIdFor(ctx, "sector", text(input.sector));
        const { count } = await ctx.supabase
          .from("budget_items")
          .select("id", { count: "exact", head: true })
          .eq("service_order_id", parsedOrderId);
        const { data, error } = await ctx.supabase
          .from("budget_items")
          .insert(budgetItemToRow(input, ctx.orgId, parsedOrderId, memberId, sectorId, (count ?? 0) + 1, true))
          .select()
          .single();
        if (error) throw new HttpError(400, "Não foi possível adicionar o item.");
        const [members, sectors] = await Promise.all([membersFor(ctx), optionsFor(ctx)]);
        return ok(toBudgetItem(data, members, sectors), 201);
      }
    }
    if (tail.length === 2 && (request.method === "PATCH" || request.method === "DELETE")) {
      const itemId = idSchema.parse(tail[1]);
      if (request.method === "DELETE") {
        const { error } = await ctx.supabase
          .from("budget_items")
          .delete()
          .eq("org_id", ctx.orgId)
          .eq("service_order_id", parsedOrderId)
          .eq("id", itemId);
        if (error) throw new HttpError(400, "Não foi possível remover o item.");
        return noContent();
      }
      const input = await parseBody(request, z.record(z.unknown()));
      const memberId = await memberIdForName(ctx, text(input.responsible));
      const sectorId = await optionIdFor(ctx, "sector", text(input.sector));
      const { data } = await ctx.supabase
        .from("budget_items")
        .update(budgetItemToRow(input, ctx.orgId, parsedOrderId, memberId, sectorId, 1, false))
        .eq("org_id", ctx.orgId)
        .eq("service_order_id", parsedOrderId)
        .eq("id", itemId)
        .select()
        .single();
      const [members, sectors] = await Promise.all([membersFor(ctx), optionsFor(ctx)]);
      return ok(toBudgetItem(assertFound(data), members, sectors));
    }
  }

  if (tail[0] === "approval" && request.method === "POST") {
    requireRole(ctx, "manage");
    await orderFor(ctx, parsedOrderId);
    const input = await parseBody(request, z.object({
      itemId: idSchema.optional(),
      decision: z.enum(["approved", "denied", "pending"]),
    }));
    const decision = input.decision as Approval;
    let builder = ctx.supabase.from("budget_items").update({ approval: decision }).eq("org_id", ctx.orgId).eq("service_order_id", parsedOrderId);
    if (input.itemId) builder = builder.eq("id", input.itemId);
    const { data, error } = await builder.select();
    if (error) throw new HttpError(400, "Não foi possível atualizar a aprovação.");
    if (!input.itemId && decision === "approved") {
      await ctx.supabase
        .from("service_orders")
        .update({ status: "approved" })
        .eq("org_id", ctx.orgId)
        .eq("id", parsedOrderId);
    }
    const [members, sectors] = await Promise.all([membersFor(ctx), optionsFor(ctx)]);
    if (input.itemId) {
      return ok(toBudgetItem(assertFound(data?.[0]), members, sectors));
    }
    return ok((data ?? []).map((item) => toBudgetItem(item, members, sectors)));
  }

  if (tail[0] === "part-requests") {
    await orderFor(ctx, parsedOrderId);
    if (tail.length === 1) {
      if (request.method === "GET") {
        const { data } = await ctx.supabase
          .from("part_requests")
          .select("*")
          .eq("org_id", ctx.orgId)
          .eq("service_order_id", parsedOrderId)
          .order("created_at");
        return ok((data ?? []).map(toPartRequest));
      }
      if (request.method === "POST") {
        const input = await parseBody(request, z.record(z.unknown()));
        const { data, error } = await ctx.supabase
          .from("part_requests")
          .insert(partRequestToRow(input, ctx.orgId, parsedOrderId, true))
          .select()
          .single();
        if (error) throw new HttpError(400, "Não foi possível registrar a peça.");
        return ok(toPartRequest(data), 201);
      }
    }
    if (tail.length === 2 && request.method === "PATCH") {
      const input = await parseBody(request, z.object({ status: z.enum(["requested", "received", "cancelled"]) }));
      const { data } = await ctx.supabase
        .from("part_requests")
        .update({ status: input.status as PartStatus })
        .eq("org_id", ctx.orgId)
        .eq("service_order_id", parsedOrderId)
        .eq("id", idSchema.parse(tail[1]))
        .select()
        .single();
      return ok(toPartRequest(assertFound(data)));
    }
  }

  if (tail[0] === "checklist") {
    await orderFor(ctx, parsedOrderId);
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("checklist_answers")
        .select(
          "*, checklist_runs!checklist_answers_run_id_fkey(template_title), checklist_items!checklist_answers_item_id_fkey(description)",
        )
        .eq("org_id", ctx.orgId)
        .eq("service_order_id", parsedOrderId);
      return ok((data ?? []).map((row) => {
        const run = Array.isArray(row.checklist_runs) ? row.checklist_runs[0] : row.checklist_runs;
        const item = Array.isArray(row.checklist_items) ? row.checklist_items[0] : row.checklist_items;
        return toChecklistAnswer({ ...row, template_title: run?.template_title, item_description: item?.description });
      }));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.object({
        answers: z.array(z.object({
          template: z.string(),
          item: z.string(),
          result: z.enum(["ok", "attention", "fail"]),
          notes: z.string(),
        })),
      }));
      const saved = [];
      for (const answer of input.answers) {
        const { data: ids, error: rpcError } = await ctx.supabase.rpc("ensure_quick_checklist", {
          p_org_id: ctx.orgId,
          p_order_id: parsedOrderId,
          p_template: answer.template,
          p_item: answer.item,
        });
        if (rpcError || !ids?.[0]) throw new HttpError(500, "Não foi possível registrar o checklist.");
        const { run_id, item_id } = ids[0] as Row;
        const { data, error } = await ctx.supabase
          .from("checklist_answers")
          .upsert({
            org_id: ctx.orgId,
            run_id,
            item_id,
            answer: { result: answer.result },
            notes: answer.notes || null,
          }, { onConflict: "run_id,item_id" })
          .select()
          .single();
        if (error) throw new HttpError(400, "Não foi possível salvar as respostas.");
        saved.push(toChecklistAnswer({ ...data, template_title: answer.template, item_description: answer.item }));
      }
      return ok(saved);
    }
  }

  if (tail[0] === "photos") {
    await orderFor(ctx, parsedOrderId);
    if (tail.length === 1 && request.method === "GET") {
      const { data } = await ctx.supabase
        .from("photos")
        .select("*")
        .eq("org_id", ctx.orgId)
        .eq("service_order_id", parsedOrderId)
        .order("created_at");
      const photos = [];
      for (const row of data ?? []) {
        const { data: signed } = await ctx.supabase.storage
          .from("atendimento")
          .createSignedUrl(row.storage_path, 600);
        photos.push(toPhoto(row, signed?.signedUrl ?? ""));
      }
      return ok(photos);
    }
    if (tail.length === 1 && request.method === "POST") {
      const input = await parseBody(request, z.object({
        title: z.string(),
        caption: z.string(),
        dataUrl: z.string().startsWith("data:image/"),
      }));
      const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(input.dataUrl);
      if (!match) throw new HttpError(400, "Use uma imagem JPEG, PNG ou WebP.");
      const buffer = Buffer.from(match[2], "base64");
      if (buffer.length > 10 * 1024 * 1024) throw new HttpError(413, "Imagem maior que 10 MB.");
      const path = `${ctx.orgId}/${parsedOrderId}/${crypto.randomUUID()}.${match[1] === "image/jpeg" ? "jpg" : match[1].split("/")[1]}`;
      const { error: uploadError } = await ctx.supabase.storage
        .from("atendimento")
        .upload(path, buffer, { contentType: match[1], upsert: false });
      if (uploadError) throw new HttpError(400, "Não foi possível enviar a imagem.");
      const { data, error } = await ctx.supabase
        .from("photos")
        .insert({
          org_id: ctx.orgId,
          service_order_id: parsedOrderId,
          storage_path: path,
          description: input.title,
          kind: "service_order",
        })
        .select()
        .single();
      if (error) throw new HttpError(400, "Não foi possível registrar a foto.");
      const { data: signed } = await ctx.supabase.storage.from("atendimento").createSignedUrl(path, 600);
      return ok(toPhoto(data, signed?.signedUrl ?? ""), 201);
    }
    if (tail.length === 2 && request.method === "DELETE") {
      const { data: photo } = await ctx.supabase
        .from("photos")
        .select("storage_path")
        .eq("org_id", ctx.orgId)
        .eq("service_order_id", parsedOrderId)
        .eq("id", idSchema.parse(tail[1]))
        .maybeSingle();
      if (!photo) throw new HttpError(404, "Foto não encontrada.");
      await ctx.supabase.storage.from("atendimento").remove([photo.storage_path]);
      await ctx.supabase.from("photos").delete().eq("id", idSchema.parse(tail[1]));
      return noContent();
    }
  }

  if (tail[0] === "analysis" && request.method === "GET") {
    const order = await orderFor(ctx, parsedOrderId);
    const [items, members] = await Promise.all([
      ctx.supabase.from("budget_items").select("*").eq("service_order_id", parsedOrderId),
      membersFor(ctx),
    ]);
    const { toAnalysis } = await import("@/lib/api/mappers");
    return ok(toAnalysis(order, items.data ?? [], await optionsFor(ctx), members));
  }

  if (tail[0] === "send") {
    const order = await orderFor(ctx, parsedOrderId);
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("notifications")
        .select("*")
        .eq("org_id", ctx.orgId)
        .eq("service_order_id", parsedOrderId)
        .order("created_at", { ascending: false });
      return ok((data ?? []).map(toSend));
    }
    if (request.method === "POST") {
      rateLimit(clientKey(request, `send:${ctx.orgId}`), 30, 60_000);
      const input = await parseBody(request, z.object({
        channel: z.enum(["email", "whatsapp", "link"]),
        recipient: z.string().min(3),
        message: z.string().optional(),
      }));
      const { count } = await ctx.supabase
        .from("budget_items")
        .select("id", { count: "exact", head: true })
        .eq("service_order_id", parsedOrderId)
        .neq("approval", "approved");
      if ((count ?? 0) > 0) throw new HttpError(409, "Aprove todos os itens antes de enviar ao cliente.");

      const link = createOrderLink(ctx.orgId, parsedOrderId);
      const body = input.message || `A ordem está em andamento. Acompanhe: ${link}`;
      const idempotencyKey = `${parsedOrderId}:${input.channel}:${input.recipient}:${Math.floor(Date.now() / 60_000)}`;
      const { data: previous } = await ctx.supabase
        .from("notifications")
        .select("*")
        .eq("org_id", ctx.orgId)
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();
      if (previous) return ok(toSend(previous));

      let providerId: string | null = null;
      let status = "sent";
      let errorText: string | null = null;
      if (input.channel === "email") {
        try {
          providerId = await sendTransactional({
            to: input.recipient,
            subject: `Atualização da ordem ${order.number}`,
            html: orderEmailHtml(link, order.number),
          });
        } catch {
          status = "failed";
          errorText = "Falha ao entregar o e-mail.";
        }
      }

      const { data, error } = await ctx.supabase
        .from("notifications")
        .insert({
          org_id: ctx.orgId,
          service_order_id: parsedOrderId,
          channel: input.channel,
          recipient: input.recipient,
          subject: `Ordem ${order.number}`,
          body,
          status,
          sent_at: status === "sent" ? new Date().toISOString() : null,
          provider_message_id: providerId,
          idempotency_key: idempotencyKey,
          error: errorText,
        })
        .select()
        .single();
      if (error) throw new HttpError(400, "Não foi possível registrar o envio.");
      return ok(toSend(data), 201);
    }
  }

  if (tail[0] === "negotiation") {
    await orderFor(ctx, parsedOrderId);
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("payment_negotiations")
        .select("*")
        .eq("org_id", ctx.orgId)
        .eq("service_order_id", parsedOrderId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!data) return ok(null);
      const methodName = data.payment_method_id
        ? (await optionsFor(ctx)).find((option) => option.id === data.payment_method_id)?.name ?? ""
        : "";
      return ok(toPayment(data, methodName));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.object({
        totalCents: z.number().int().nonnegative().optional(),
        discountPercent: z.number().min(0).max(100),
        interestPercent: z.number().min(0).max(100),
        installments: z.number().int().min(1).max(60),
        method: z.string().min(1),
      }));
      const { data: items } = await ctx.supabase
        .from("budget_items")
        .select("total_cents")
        .eq("service_order_id", parsedOrderId)
        .eq("org_id", ctx.orgId);
      const total = input.totalCents ?? (items ?? []).reduce((sum, item) => sum + Number(item.total_cents), 0);
      const due = Math.round(total * (1 - input.discountPercent / 100) * (1 + input.interestPercent / 100));
      const methodId = await optionIdFor(ctx, "payment_method", input.method);
      const { data: negotiation, error } = await ctx.supabase
        .from("payment_negotiations")
        .insert({
          org_id: ctx.orgId,
          service_order_id: parsedOrderId,
          payment_method_id: methodId,
          total_cents: total,
          discount_pct: input.discountPercent,
          amount_due_cents: due,
          interest_pct: input.interestPercent,
          installments: input.installments,
        })
        .select()
        .single();
      if (error) throw new HttpError(400, "Não foi possível salvar a negociação.");
      await ctx.supabase.from("payment_installments").insert(
        Array.from({ length: input.installments }, (_, index) => ({
          org_id: ctx.orgId,
          negotiation_id: negotiation.id,
          installment_number: index + 1,
          due_at: new Date(Date.now() + (index + 1) * 30 * 86400000).toISOString(),
          amount_cents: Math.round(due / input.installments),
        })),
      );
      return ok(toPayment(negotiation, input.method), 201);
    }
  }

  throw new HttpError(405, "Método não permitido.");
}

async function handleCatalog(ctx: AuthContext, request: Request, rest: string[]) {
  const requested = rest[0];
  const tail = rest.slice(1);
  if (requested === "all" && tail.length === 1 && request.method === "PATCH") {
    requireRole(ctx, "manage");
    const input = await parseBody(request, z.object({ active: z.boolean() }));
    const id = idSchema.parse(tail[0]);
    for (const table of ["service_catalog", "products"]) {
      const { data } = await ctx.supabase
        .from(table)
        .update({ active: input.active })
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (data) return ok(toCatalogItem(data, table === "service_catalog" ? "service" : "product"));
    }
    throw new HttpError(404, "Item não encontrado.");
  }

  const kind = requested as CatalogKind;
  if (kind !== "service" && kind !== "product") throw new HttpError(404, "Catálogo não encontrado.");
  const table = kind === "service" ? "service_catalog" : "products";

  if (tail.length === 0) {
    if (request.method === "GET") {
      const { data } = await ctx.supabase.from(table).select("*").eq("org_id", ctx.orgId).order("name");
      return ok((data ?? []).map((row) => toCatalogItem(row, kind)));
    }
    if (request.method === "POST") {
      requireRole(ctx, "manage");
      const input = await parseBody(request, z.record(z.unknown()));
      const barcode = typeof input.barcode === "string" ? input.barcode.trim() : "";
      if (kind === "product" && barcode) {
        const { data: duplicate } = await ctx.supabase
          .from(table)
          .select("name")
          .eq("org_id", ctx.orgId)
          .eq("barcode", barcode)
          .maybeSingle();
        if (duplicate) throw new HttpError(409, `Código de barras já usado por "${duplicate.name}".`);
      }
      const { data, error } = await ctx.supabase
        .from(table)
        .insert(catalogToRow(input, kind, ctx.orgId, true))
        .select()
        .single();
      if (error) throw new HttpError(409, "Não foi possível salvar o item do catálogo.");
      return ok(toCatalogItem(data, kind), 201);
    }
  }
  if (tail.length === 1 && request.method === "PATCH") {
    requireRole(ctx, "manage");
    const input = await parseBody(request, z.record(z.unknown()));
    const id = idSchema.parse(tail[0]);
    const barcode = typeof input.barcode === "string" ? input.barcode.trim() : "";
    if (kind === "product" && barcode) {
      const { data: duplicate } = await ctx.supabase
        .from(table)
        .select("name")
        .eq("org_id", ctx.orgId)
        .eq("barcode", barcode)
        .neq("id", id)
        .maybeSingle();
      if (duplicate) throw new HttpError(409, `Código de barras já usado por "${duplicate.name}".`);
    }
    const activeOnly = Object.keys(input).length === 1 && typeof input.active === "boolean" ? input.active : null;
    const patch = activeOnly === null ? catalogToRow(input, kind, ctx.orgId, false) : { active: activeOnly };
    const { data } = await ctx.supabase
      .from(table)
      .update(patch)
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .select()
      .single();
    return ok(toCatalogItem(assertFound(data), kind));
  }
  if (tail.length === 1 && request.method === "DELETE") {
    requireRole(ctx, "manage");
    const { error } = await ctx.supabase
      .from(table)
      .delete()
      .eq("org_id", ctx.orgId)
      .eq("id", idSchema.parse(tail[0]));
    if (error) {
      console.error("[api/catalog] delete:", error);
      throw new HttpError(500, "Não foi possível remover o item.");
    }
    return noContent();
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handleAppointments(ctx: AuthContext, request: Request) {
  if (request.method !== "GET") throw new HttpError(405, "Método não permitido.");
  const { data } = await ctx.supabase
    .from("appointments")
    .select("*")
    .eq("org_id", ctx.orgId)
    .gte("starts_at", new Date(Date.now() - 86400000).toISOString())
    .order("starts_at")
    .limit(300);
  const members = await membersFor(ctx);
  return ok((data ?? []).map((row) => toAppointment({ ...row, responsible_name: profileName(members.find((m) => m.id === row.responsible_id) ?? {}) })));
}

async function handleAccounts(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("financial_accounts")
        .select("*")
        .eq("org_id", ctx.orgId)
        .order("due_at")
        .limit(300);
      return ok((data ?? []).map(toAccount));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.record(z.unknown()));
      const { data, error } = await ctx.supabase
        .from("financial_accounts")
        .insert(accountToRow(input, ctx.orgId, true))
        .select()
        .single();
      if (error) throw new HttpError(400, "Não foi possível salvar a conta.");
      return ok(toAccount(data), 201);
    }
  }
  if (rest.length === 1 && request.method === "PATCH") {
    requireRole(ctx, "manage");
    const input = await parseBody(request, z.object({ status: z.enum(["open", "paid", "overdue"]) }));
    const { data } = await ctx.supabase
      .from("financial_accounts")
      .update({ status: input.status, paid_at: input.status === "paid" ? new Date().toISOString() : null })
      .eq("org_id", ctx.orgId)
      .eq("id", idSchema.parse(rest[0]))
      .select()
      .single();
    return ok(toAccount(assertFound(data)));
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handleSummary(ctx: AuthContext) {
  assertAllowed(can(ctx, "read"));
  const { data, error } = await ctx.supabase.rpc("summary_for_org", { p_org_id: ctx.orgId });
  if (error) throw new HttpError(500, "Não foi possível carregar o resumo.");
  const row = (data?.[0] ?? {}) as Row;
  return ok({
    openOrders: Number(row.open_orders ?? 0),
    awaitingParts: Number(row.awaiting_parts ?? 0),
    deliveredThisWeek: Number(row.delivered_this_week ?? 0),
    budgetPendingCents: Number(row.budget_pending_cents ?? 0),
    clients: Number(row.clients ?? 0),
    vehicles: Number(row.vehicles ?? 0),
  });
}

const roleSchema = z.enum(["manager", "attendant", "technician", "employee"]);

const organizationSchema = z.object({
  name: z.string().min(3, "Informe o nome da oficina."),
  email: z.string().email("Informe um e-mail válido."),
  phone: z.string(),
  document: z.string(),
  website: z.string(),
  logo: z.string().max(400_000, "Use uma imagem menor."),
  address: z.object({
    cep: z.string(),
    street: z.string(),
    number: z.string(),
    complement: z.string(),
    district: z.string(),
    city: z.string(),
    state: z.string(),
    ibge: z.string(),
  }),
});

function teamDto(rows: Row[], profiles: Row[]) {
  return rows.map((row) => {
    const profile = profiles.find((item) => item.id === row.user_id);
    const embedded = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      orgId: row.org_id,
      name: text(profile?.full_name) || text(embedded?.full_name),
      email: text(profile?.email) || text(embedded?.email),
      role: fromDbRole(row.role),
      active: row.active,
      moduleAccess: (row.module_access as Record<string, boolean> | null) ?? undefined,
      mustChangePassword: row.must_change_password === true,
    };
  });
}

async function teamRows(ctx: AuthContext, includeInactive: boolean): Promise<Row[]> {
  let builder = ctx.supabase
    .from("organization_members")
    .select("id, org_id, user_id, role, active, module_access, must_change_password, profiles(full_name, email)")
    .eq("org_id", ctx.orgId)
    .order("created_at");
  if (!includeInactive) builder = builder.eq("active", true);
  const { data } = await builder;
  return data ?? [];
}

async function handleTeamRoutes(ctx: AuthContext, request: Request, rest: string[]) {
  requireRole(ctx, "owner");
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ all: z.string().optional() }));
      const rows = await teamRows(ctx, query.all === "true");
      const userIds = rows.map((row) => row.user_id).filter(Boolean);
      const admin = getSupabaseAdmin();
      const { data: profiles } = userIds.length > 0
        ? await admin.from("profiles").select("id, full_name, email").in("id", userIds)
        : { data: [] as Row[] };
      return ok(teamDto(rows, (profiles ?? []) as Row[]));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, z.object({
        name: z.string().min(2, "Informe o nome do membro."),
        email: z.string().email("Informe um e-mail válido."),
        role: roleSchema,
        password: passwordSchema,
      }));
      const { data: existing } = await ctx.supabase
        .from("profiles")
        .select("id")
        .eq("email", input.email)
        .maybeSingle();
      if (existing) throw new HttpError(409, "Este e-mail já pertence à equipe.");
      const admin = getSupabaseAdmin();
      const { data: created, error } = await admin.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: input.name },
      });
      if (error || !created.user) {
        throw new HttpError(409, "Este e-mail já possui uma conta ou não pôde ser criado.");
      }
      const { error: profileError } = await admin
        .from("profiles")
        .upsert({ id: created.user.id, full_name: input.name, email: input.email });
      if (profileError) {
        console.error("[api/team] profile upsert:", profileError);
        throw new HttpError(500, "Não foi possível criar o perfil do membro.");
      }
      const { data: member, error: memberError } = await ctx.supabase
        .from("organization_members")
        .insert({
          org_id: ctx.orgId,
          user_id: created.user.id,
          role: toDbRole(input.role),
          must_change_password: true,
        })
        .select("id, org_id, user_id, role, active, module_access, must_change_password, profiles(full_name, email)")
        .single();
      if (memberError) {
        console.error("[api/team] member insert:", memberError);
        throw new HttpError(409, "Não foi possível vincular o membro à oficina.");
      }
      return ok(teamDto([member], [{ id: created.user.id, email: input.email, full_name: input.name } as Row])[0], 201);
    }
  }

  if (rest.length === 1 && request.method === "DELETE") {
    const id = idSchema.parse(rest[0]);
    const { data: foundMember } = await ctx.supabase
      .from("organization_members")
      .select("id, org_id, user_id, role")
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .maybeSingle();
    const member = assertFound(foundMember, "Membro não encontrado.");
    if (member.role === "owner") throw new HttpError(400, "O dono da oficina não pode ser removido.");
    const { error } = await ctx.supabase
      .from("organization_members")
      .delete()
      .eq("id", id)
      .eq("org_id", ctx.orgId);
    if (error) {
      console.error("[api/team] delete member:", error);
      throw new HttpError(500, "Não foi possível remover o membro.");
    }
    return noContent();
  }

  if (rest.length === 2 && rest[1] === "password" && request.method === "POST") {
    rateLimit(clientKey(request, "team-reset-password"), 8, 60_000);
    const id = idSchema.parse(rest[0]);
    const { data: foundMember } = await ctx.supabase
      .from("organization_members")
      .select("id, org_id, user_id, role")
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .maybeSingle();
    const member = assertFound(foundMember, "Membro não encontrado.");
    if (member.role === "owner") throw new HttpError(400, "Não é possível redefinir a senha do dono da oficina.");
    const admin = getSupabaseAdmin();
    const temporaryPassword = generateInitialPassword();
    const { error } = await admin.auth.admin.updateUserById(member.user_id, {
      password: temporaryPassword,
    });
    if (error) throw new HttpError(409, "Não foi possível redefinir a senha.");
    // A senha é global; exigir troca em todos os vínculos ativos do usuário.
    await admin
      .from("organization_members")
      .update({ must_change_password: true })
      .eq("user_id", member.user_id)
      .eq("active", true);
    await auditTeamAction(ctx, "member.password_reset", id);
    return ok({ temporaryPassword });
  }

  if (rest.length === 1 && request.method === "PATCH") {
    rateLimit(clientKey(request, "team-update"), 30, 60_000);
    const id = idSchema.parse(rest[0]);
    const input = await parseBody(request, z.object({
      name: z.string().min(2, "Informe o nome do membro.").optional(),
      email: z.string().email("Informe um e-mail válido.").optional(),
      role: roleSchema.optional(),
      active: z.boolean().optional(),
      moduleAccess: z.record(z.boolean()).optional(),
    }));
    const changedFields: string[] = [];
    const { data: foundMember } = await ctx.supabase
      .from("organization_members")
      .select("id, org_id, user_id, role, active")
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .maybeSingle();
    const member = assertFound(foundMember, "Membro não encontrado.");
    if (member.role === "owner" && input.moduleAccess !== undefined) {
      throw new HttpError(400, "O dono da oficina mantém acesso a todos os módulos.");
    }
    if (member.role === "owner" && (input.role || input.active === false)) {
      throw new HttpError(400, "O dono da oficina mantém o acesso de administrador.");
    }
    const admin = getSupabaseAdmin();
    if (input.name !== undefined || input.email !== undefined) {
      const profileUpdate: Row = {};
      if (input.name !== undefined) {
        profileUpdate.full_name = input.name.trim();
        changedFields.push("name");
      }
      if (input.email !== undefined) {
        profileUpdate.email = input.email.trim().toLowerCase();
      }
      // Nome e e-mail de outro usuário exigem service role: a policy de profiles é "self".
      const { error: profileError } = await admin
        .from("profiles")
        .update(profileUpdate)
        .eq("id", member.user_id);
      if (profileError) {
        console.error("[api/team] profile update:", profileError);
        throw new HttpError(500, "Não foi possível atualizar o perfil.");
      }
      if (input.email !== undefined) {
        // E-mail canônico fica no Auth; atualização direta com e-mail confirmado.
        const { error: emailError } = await admin.auth.admin.updateUserById(member.user_id, {
          email: input.email.trim().toLowerCase(),
          email_confirm: true,
          ...(input.name !== undefined ? { user_metadata: { full_name: input.name.trim() } } : {}),
        });
        if (emailError) throw new HttpError(409, "Este e-mail já possui uma conta ou não pôde ser salvo.");
        changedFields.push("email");
      } else if (input.name !== undefined) {
        const { error: metadataError } = await admin.auth.admin.updateUserById(member.user_id, {
          user_metadata: { full_name: input.name.trim() },
        });
        if (metadataError) throw new HttpError(500, "Não foi possível salvar o nome no Auth.");
      }
    }
    const update: Row = {};
    if (input.role) {
      update.role = toDbRole(input.role);
      changedFields.push("role");
    }
    if (input.active !== undefined) {
      update.active = input.active;
      changedFields.push("active");
    }
    if (input.moduleAccess !== undefined) {
      const effectiveRole = input.role ? fromDbRole(update.role as string) : fromDbRole(member.role);
      update.module_access = resolveModuleAccess(effectiveRole, input.moduleAccess);
      changedFields.push("moduleAccess");
    }
    if (Object.keys(update).length > 0) {
      const { error: updateError } = await ctx.supabase
        .from("organization_members")
        .update(update)
        .eq("id", id)
        .eq("org_id", ctx.orgId);
      if (updateError) {
        console.error("[api/team] member update:", updateError);
        throw new HttpError(500, "Não foi possível atualizar o membro.");
      }
    }
    const { data: updatedRow } = await ctx.supabase
      .from("organization_members")
      .select("id, org_id, user_id, role, active, module_access, must_change_password")
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .single();
    const row = assertFound(updatedRow);
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, full_name, email")
      .eq("id", member.user_id);
    await auditTeamAction(ctx, "member.updated", id, changedFields);
    return ok(teamDto([row], (profiles ?? []) as Row[])[0]);
  }

  throw new HttpError(405, "Método não permitido.");
}

async function handleOrganization(ctx: AuthContext, request: Request) {
  if (request.method !== "PATCH") throw new HttpError(405, "Método não permitido.");
  requireRole(ctx, "manage");
  const input = await parseBody(request, organizationSchema);
  const { data } = await ctx.supabase
    .from("organizations")
    .update({
      name: input.name,
      email: input.email,
      phone: input.phone,
      document: input.document,
      website: input.website,
      logo: input.logo,
      address_cep: input.address.cep,
      address_street: input.address.street,
      address_number: input.address.number,
      address_complement: input.address.complement,
      address_district: input.address.district,
      address_city: input.address.city,
      address_state: input.address.state,
      address_ibge: input.address.ibge,
    })
    .eq("id", ctx.orgId)
    .select()
    .single();
  return ok(toOrganization(assertFound(data)));
}

async function budgetItemsFor(ctx: AuthContext, ids: string[]): Promise<Row[]> {
  if (!ids.length) return [];
  const { data } = await ctx.supabase
    .from("simple_budget_items")
    .select("*")
    .eq("org_id", ctx.orgId)
    .in("budget_id", ids)
    .order("position");
  return data ?? [];
}

async function handleBudgets(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("simple_budgets")
        .select("*")
        .eq("org_id", ctx.orgId)
        .order("created_at", { ascending: false })
        .limit(200);
      const rows = data ?? [];
      const items = await budgetItemsFor(ctx, rows.map((row) => row.id as string));
      return ok(rows.map((row) => toBudget(row, items.filter((item) => item.budget_id === row.id))));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, budgetBodySchema);
      const { data: numberRow, error: numberError } = await ctx.supabase
        .rpc("next_budget_number", { p_org_id: ctx.orgId });
      if (numberError || !numberRow) throw new HttpError(500, "Não foi possível numerar o orçamento.");
      const number = Number(numberRow);
      const { data: created, error } = await ctx.supabase
        .from("simple_budgets")
        .insert({ org_id: ctx.orgId, number, status: "draft", issued_at: new Date().toISOString(), ...budgetToRow(input) })
        .select()
        .single();
      if (error || !created) throw new HttpError(409, "Não foi possível salvar o orçamento.");
      await ctx.supabase.from("simple_budget_items").insert(budgetTotalItemRow(input, ctx.orgId, created.id));
      return ok(toBudget(created, await budgetItemsFor(ctx, [created.id])), 201);
    }
  }
  if (rest.length === 1) {
    const id = idSchema.parse(rest[0]);
    if (request.method === "GET") {
      const { data } = await ctx.supabase
        .from("simple_budgets")
        .select("*")
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .maybeSingle();
      if (!data) return ok(null);
      return ok(toBudget(data, await budgetItemsFor(ctx, [id])));
    }
    if (request.method === "PATCH") {
      const input = await parseBody(request, budgetBodySchema);
      const { data, error } = await ctx.supabase
        .from("simple_budgets")
        .update(budgetToRow(input))
        .eq("org_id", ctx.orgId)
        .eq("id", id)
        .select()
        .maybeSingle();
      if (error || !data) throw new HttpError(409, "Não foi possível atualizar o orçamento.");
      await ctx.supabase.from("simple_budget_items").delete().eq("org_id", ctx.orgId).eq("budget_id", id);
      await ctx.supabase.from("simple_budget_items").insert(budgetTotalItemRow(input, ctx.orgId, id));
      return ok(toBudget(data, await budgetItemsFor(ctx, [id])));
    }
  }
  throw new HttpError(405, "Método não permitido.");
}

async function openCashRegisterRow(ctx: AuthContext, input: { openingAmountCents: number; notes: string }) {
  const { data: existing } = await ctx.supabase
    .from("cash_registers")
    .select("*")
    .eq("org_id", ctx.orgId)
    .eq("status", "open")
    .maybeSingle();
  if (existing) return toCashRegister(existing);
  const { data, error } = await ctx.supabase
    .from("cash_registers")
    .insert({
      org_id: ctx.orgId,
      opened_by: ctx.memberId,
      opening_cents: input.openingAmountCents,
      notes: input.notes ?? "",
      status: "open",
      opened_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error || !data) throw new HttpError(409, "Não foi possível abrir o caixa.");
  return toCashRegister(data);
}

async function openCashRegisterFor(ctx: AuthContext) {
  const { data } = await ctx.supabase
    .from("cash_registers")
    .select("*")
    .eq("org_id", ctx.orgId)
    .eq("status", "open")
    .maybeSingle();
  return data ? toCashRegister(data) : null;
}

async function handleCashRegister(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") return ok(await openCashRegisterFor(ctx));
    if (request.method === "POST") {
      const input = await parseBody(request, z.object({
        openingAmountCents: z.coerce.number().int().nonnegative(),
        notes: z.string().optional().default(""),
      }));
      return ok(await openCashRegisterRow(ctx, input), 201);
    }
  }
  if (rest[0] === "close" && request.method === "POST") {
    const input = await parseBody(request, z.object({
      closingAmountCents: z.coerce.number().int().nonnegative(),
      notes: z.string().optional().default(""),
    }));
    const register = await openCashRegisterFor(ctx);
    if (!register) throw new HttpError(409, "Nenhum caixa aberto.");
    const { data, error } = await ctx.supabase
      .from("cash_registers")
      .update({
        status: "closed",
        closing_cents: input.closingAmountCents,
        closed_at: new Date().toISOString(),
        notes: input.notes,
      })
      .eq("org_id", ctx.orgId)
      .eq("id", register.id)
      .select()
      .single();
    if (error || !data) throw new HttpError(409, "Não foi possível fechar o caixa.");
    return ok(toCashRegister(data));
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handleCashMovements(ctx: AuthContext, request: Request) {
  if (request.method === "GET") {
    const { data } = await ctx.supabase
      .from("cash_movements")
      .select("*")
      .eq("org_id", ctx.orgId)
      .order("created_at", { ascending: true })
      .limit(500);
    return ok((data ?? []).map(toCashMovement));
  }
  if (request.method === "POST") {
    const input = await parseBody(request, z.object({
      type: z.enum(["receita", "despesa", "sangria", "suprimento", "sale", "expense", "withdrawal", "deposit"]),
      description: z.string().min(2),
      amountCents: z.coerce.number().int().positive(),
      paymentMethod: z.string().nullable().optional(),
      reference: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
      clientId: z.string().uuid().nullable().optional(),
      serviceOrderId: z.string().uuid().nullable().optional(),
      saleId: z.string().uuid().nullable().optional(),
    }));
    const register = await openCashRegisterFor(ctx);
    if (!register) throw new HttpError(409, "Abra o caixa antes de registrar movimentações.");
    const kind = isCashInflow(input.type as CashMovementType) ? "inflow" : "outflow";
    const { data, error } = await ctx.supabase
      .from("cash_movements")
      .insert(cashMovementToRow(input, ctx.orgId, register.id, kind, true))
      .select()
      .single();
    if (error || !data) throw new HttpError(409, "Não foi possível registrar a movimentação.");
    return ok(toCashMovement(data), 201);
  }
  throw new HttpError(405, "Método não permitido.");
}

async function handleSales(ctx: AuthContext, request: Request) {
  if (request.method === "GET") {
    const { data } = await ctx.supabase
      .from("sales")
      .select("*")
      .eq("org_id", ctx.orgId)
      .order("sold_at", { ascending: false })
      .limit(500);
    const rows = data ?? [];
    if (!rows.length) return ok([]);
    const { data: items } = await ctx.supabase
      .from("sale_items")
      .select("*")
      .eq("org_id", ctx.orgId)
      .in("sale_id", rows.map((row) => row.id as string));
    return ok(rows.map((row) => toSale(row, (items ?? []).filter((item) => item.sale_id === row.id))));
  }
  if (request.method === "POST") {
    const input = await parseBody(request, saleBodySchema);
    if (input.payments.reduce((sum, payment) => sum + payment.amountCents, 0) !== input.totalCents) {
      throw new HttpError(400, "A soma das formas de pagamento deve ser igual ao valor da venda.");
    }
    const calculatedTotal = input.items.reduce((sum, item) => sum + item.totalCents, 0);
    if (input.items.length && calculatedTotal !== input.totalCents) {
      throw new HttpError(400, "O total da venda deve ser igual à soma dos itens.");
    }
    const register = await openCashRegisterFor(ctx);
    if (!register) throw new HttpError(409, "Abra o caixa antes de registrar vendas.");

    const { data: numberRow, error: numberError } = await ctx.supabase
      .rpc("next_sale_number", { p_org_id: ctx.orgId });
    if (numberError || !numberRow) throw new HttpError(500, "Não foi possível numerar a venda.");
    const number = Number(numberRow);
    const { data: saleRow, error: saleError } = await ctx.supabase
      .from("sales")
      .insert(saleToRow(input, ctx.orgId, number, null, ctx.memberId, true))
      .select()
      .single();
    if (saleError || !saleRow) throw new HttpError(409, "Não foi possível salvar a venda.");

    if (input.items.length) {
      const { error: itemsError } = await ctx.supabase
        .from("sale_items")
        .insert(input.items.map((item) => saleItemToRow(item, ctx.orgId, saleRow.id, true)));
      if (itemsError) throw new HttpError(409, "Não foi possível salvar os itens da venda.");
    }

    const { data: movementRow, error: movementError } = await ctx.supabase
      .from("cash_movements")
      .insert(cashMovementToRow({
        type: "receita",
        description: input.description,
        amountCents: input.totalCents,
        paymentMethod: input.paymentMethod,
        reference: input.reference,
        notes: input.notes,
        clientId: input.clientId,
        serviceOrderId: input.serviceOrderId,
        saleId: saleRow.id,
      }, ctx.orgId, register.id, "inflow", true))
      .select()
      .single();
    if (movementError || !movementRow) throw new HttpError(409, "Não foi possível registrar a movimentação da venda.");

    await ctx.supabase
      .from("sales")
      .update({ cash_movement_id: movementRow.id })
      .eq("org_id", ctx.orgId)
      .eq("id", saleRow.id);

    const { data: finalSale } = await ctx.supabase
      .from("sales")
      .select("*")
      .eq("id", saleRow.id)
      .maybeSingle();
    const { data: finalItems } = await ctx.supabase
      .from("sale_items")
      .select("*")
      .eq("sale_id", saleRow.id);
    return ok({
      sale: toSale(finalSale ?? saleRow, finalItems ?? []),
      movement: toCashMovement(movementRow),
    }, 201);
  }
  throw new HttpError(405, "Método não permitido.");
}

async function requirePlatformAdmin() {
  const supabase = await getSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new HttpError(401, "Entre na sua conta para continuar.");
  if (!data.user.email_confirmed_at) {
    throw new HttpError(403, "Confirme seu e-mail para acessar a plataforma.");
  }
  if (!isPlatformAdminEmail(data.user.email)) {
    throw new HttpError(403, "Acesso exclusivo dos administradores da plataforma.");
  }
  return data.user;
}

/** Auditoria das acoes da plataforma. Nunca registrar segredos. */
async function auditPlatformAction(
  actorId: string,
  action: string,
  targetOrgId?: string,
  metadata: Row = {},
) {
  const admin = getSupabaseAdmin();
  await admin.from("platform_audit_logs").insert({
    actor_id: actorId,
    action,
    target_org_id: targetOrgId ?? null,
    metadata,
  });
}

function organizationSlug(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "oficina"}-${crypto.randomUUID().slice(0, 8)}`;
}

/** Rotas da plataforma usam service_role: RLS de organizations é por oficina. */
async function handleOrganizations(request: Request, rest: string[]) {
  const actor = await requirePlatformAdmin();
  if (request.method !== "GET") rateLimit(clientKey(request, "platform-organizations"), 30, 60_000);
  const admin = getSupabaseAdmin();

  if (rest.length === 0) {
    if (request.method === "GET") {
      const { data, error } = await admin
        .from("organizations")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new HttpError(500, "Não foi possível listar as organizações.");
      return ok((data ?? []).map(toOrganization));
    }
    if (request.method === "POST") {
      const input = await parseBody(request, organizationSchema.extend({
        plan: z.enum(["starter", "professional", "enterprise"]).default("starter"),
        planStatus: z.enum(["active", "past_due", "canceled", "trial"]).default("active"),
        status: z.enum(["active", "suspended", "trial"]).default("active"),
      }));
      const { data, error } = await admin
        .from("organizations")
        .insert({
          name: input.name,
          email: input.email,
          phone: input.phone,
          document: input.document,
          website: input.website,
          logo: input.logo,
          address_cep: input.address.cep,
          address_street: input.address.street,
          address_number: input.address.number,
          address_complement: input.address.complement,
          address_district: input.address.district,
          address_city: input.address.city,
          address_state: input.address.state,
          address_ibge: input.address.ibge,
          slug: organizationSlug(input.name),
          plan: input.plan,
          plan_status: input.planStatus,
          status: input.status,
        })
        .select()
        .single();
      if (error || !data) throw new HttpError(400, error?.message ?? "Não foi possível criar a oficina.");
      await auditPlatformAction(actor.id, "platform.organization_created", data.id, { name: data.name });
      return ok(toOrganization(data), 201);
    }
  }

  if (rest.length === 2 && rest[1] === "status" && request.method === "PATCH") {
    const id = idSchema.parse(rest[0]);
    const input = await parseBody(request, z.object({
      status: z.enum(["active", "suspended", "trial"]),
    }));
    const { data, error } = await admin
      .from("organizations")
      .update({ status: input.status })
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) {
      console.error("[api/platform] org status:", error);
      throw new HttpError(400, "Não foi possível atualizar o status da organização.");
    }
    const org = assertFound(data, "Organização não encontrada.");
    await auditPlatformAction(actor.id, "platform.organization_status", id, { status: input.status });
    return ok(toOrganization(org));
  }

  if (rest.length === 2 && rest[1] === "plan" && request.method === "PATCH") {
    const id = idSchema.parse(rest[0]);
    const input = await parseBody(request, z.object({
      plan: z.enum(["starter", "professional", "enterprise"]),
      planStatus: z.enum(["active", "past_due", "canceled", "trial"]),
    }));
    const status = input.planStatus === "trial"
      ? "trial"
      : input.planStatus === "canceled"
        ? "suspended"
        : "active";
    const trialEndsAt = input.planStatus === "trial"
      ? new Date(Date.now() + 14 * 86400000).toISOString()
      : null;
    const { data, error } = await admin
      .from("organizations")
      .update({ 
        plan: input.plan, 
        plan_status: input.planStatus, 
        status,
        trial_ends_at: trialEndsAt,
      })
      .eq("id", id)
      .select()
      .maybeSingle();
    if (error) {
      console.error("[api/platform] org plan:", error);
      throw new HttpError(400, "Não foi possível atualizar o plano da organização.");
    }
    const org = assertFound(data, "Organização não encontrada.");
    await auditPlatformAction(actor.id, "platform.organization_plan", id, { plan: input.plan, planStatus: input.planStatus });
    return ok(toOrganization(org));
  }

  if (rest.length === 1 && request.method === "DELETE") {
    const id = idSchema.parse(rest[0]);
    const { data: target } = await admin.from("organizations").select("id, name").eq("id", id).maybeSingle();
    const org = assertFound(target, "Organização não encontrada.");
    const { error } = await admin.from("organizations").delete().eq("id", id);
    if (error) {
      console.error("[api/platform] org delete:", error);
      throw new HttpError(400, "Não foi possível excluir a organização.");
    }
    await auditPlatformAction(actor.id, "platform.organization_deleted", id, { name: org.name });
    return noContent();
  }

  throw new HttpError(405, "Método não permitido.");
}

function requireResourceModule(ctx: AuthContext, resource: string, rest: string[], method: string): void {
  switch (resource) {
    case "settings":
      if (rest[0] === "team" || rest[0] === "organization") return requireModule(ctx, "configuracoes");
      if (rest[0] === "options" && method !== "GET") return requireModule(ctx, "configuracoes");
      return;
    case "clients":
    case "vehicles":
    case "suppliers":
    case "nps":
    case "purchase-orders":
      return requireModule(ctx, method === "GET" ? "catalogo" : "cadastros");
    case "catalog":
      return requireModule(ctx, method === "GET" ? "catalogo" : "cadastros");
    case "service-orders":
    case "budgets":
      return requireModule(ctx, "atendimento");
    case "cash-register":
    case "cash-movements":
    case "sales":
      return requireModule(ctx, "caixa");
    case "appointments":
      return requireModule(ctx, "operacao");
    case "finance":
      return requireModule(ctx, "financeiro");
    case "reports":
      return requireModule(ctx, "relatorios");
    default:
      return;
  }
}

async function dispatch(request: Request, segments: string[]) {
  const started = performance.now();
  const [resource, ...rest] = segments;
  const path = `/${segments.join("/")}`;
  let authMs = 0;
  if (!resource) throw new HttpError(404, "Rota não encontrada.");

  try {
    let response: Response | undefined;
    // /me precisa funcionar antes de existir membership: é ele que conclui o onboarding
    // quando o projeto exige confirmação de e-mail.
    if (resource === "me") {
      response = await handleMe(request);
    } else if (resource === "organizations") {
      response = await handleOrganizations(request, rest);
    } else {
      const authStarted = performance.now();
      const ctx = await requireMember();
      authMs = Math.round(performance.now() - authStarted);
      if (ctx.mustChangePassword) throw new HttpError(403, "Altere sua senha para continuar.");
      requireResourceModule(ctx, resource, rest, request.method);

      switch (resource) {
      case "settings": {
        if (rest[0] === "options") { response = await handleOptions(ctx, request, rest.slice(1)); break; }
        if (rest[0] === "team") { response = await handleTeamRoutes(ctx, request, rest.slice(1)); break; }
        if (rest[0] === "organization") { response = await handleOrganization(ctx, request); break; }
        break;
      }
      case "clients":
        response = await handleClients(ctx, request, rest);
        break;
      case "vehicles":
        response = await handleVehicles(ctx, request, rest);
        break;
      case "service-orders":
        response = await handleOrders(ctx, request, rest);
        break;
      case "catalog":
        response = await handleCatalog(ctx, request, rest);
        break;
      case "budgets":
        response = await handleBudgets(ctx, request, rest);
        break;
      case "cash-register":
        response = await handleCashRegister(ctx, request, rest);
        break;
      case "cash-movements":
        response = await handleCashMovements(ctx, request);
        break;
      case "sales":
        response = await handleSales(ctx, request);
        break;
      case "appointments":
        response = await handleAppointments(ctx, request);
        break;
      case "finance":
        if (rest[0] === "accounts") { response = await handleAccounts(ctx, request, rest.slice(1)); break; }
        break;
      case "reports":
        if (rest[0] === "summary" && request.method === "GET") { response = await handleSummary(ctx); break; }
        break;
      case "suppliers":
        response = await handleSuppliers(ctx, request, rest);
        break;
      case "nps":
        response = await handleNPS(ctx, request, rest);
        break;
      case "purchase-orders":
        response = await handlePurchaseOrders(ctx, request, rest);
        break;
      default:
        break;
      }
    }
    if (!response!) throw new HttpError(404, "Rota não encontrada.");
    const totalMs = Math.round(performance.now() - started);
    console.log(`[api/timing] ${request.method} ${path} ${response.status} total=${totalMs}ms auth=${authMs}ms handler=${totalMs - authMs}ms`);
    return response;
  } catch (error) {
    const totalMs = Math.round(performance.now() - started);
    const status = error instanceof HttpError ? error.status : 500;
    console.log(`[api/timing] ${request.method} ${path} ${status} total=${totalMs}ms auth=${authMs}ms error=${error instanceof Error ? error.message : "unknown"}`);
    throw error;
  }
}

export async function handleDataApi(request: Request, segments: string[]) {
  try {
    return await dispatch(request, segments);
  } catch (error) {
    return problem(error);
  }
}
