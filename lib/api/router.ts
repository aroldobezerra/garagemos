import { z } from "zod";
import { can, requireMember, requireRole, type AuthContext } from "@/lib/api/auth";
import { sendTransactional, orderEmailHtml } from "@/lib/api/email";
import { createOrderLink } from "@/lib/api/links";
import { ensureOrganization } from "@/lib/api/onboarding";
import {
  accountToRow,
  appointmentToRow,
  budgetItemToRow,
  catalogToRow,
  clientContactsFromInput,
  clientToRow,
  partRequestToRow,
  serviceOrderToRow,
  toAccount,
  toAppointment,
  toBudgetItem,
  toCatalogItem,
  toChecklistAnswer,
  toClient,
  toOption,
  toPartRequest,
  toPayment,
  toPhoto,
  toSend,
  toServiceOrder,
  toOrganization,
  toVehicle,
  vehicleToRow,
} from "@/lib/api/mappers";
import { assertAllowed, assertFound, HttpError, noContent, ok, parseBody, parseQuery, problem } from "@/lib/http";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { Approval, CatalogKind, OrderStatus, PartStatus, Role } from "@/lib/types";

type SupabaseServer = Awaited<ReturnType<typeof getSupabaseServer>>;
type Row = Record<string, any>;

const idSchema = z.string().uuid("Identificador inválido.");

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
    .select("id, org_id, user_id, role, active, profiles(full_name, email)")
    .eq("org_id", ctx.orgId);
  return data ?? [];
}

async function orderFor(ctx: AuthContext, orderId: string): Promise<Row> {
  const { data } = await ctx.supabase
    .from("service_orders")
    .select("*")
    .eq("org_id", ctx.orgId)
    .eq("id", orderId)
    .maybeSingle();
  return assertFound(data, "Ordem de serviço não encontrada.");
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
    const session = await ensureOrganization(data.user, {
      name: text(onboarding.name),
      email: text(onboarding.email),
      phone: text(onboarding.phone),
      document: text(onboarding.document),
    });
    return ok(session);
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
      role: member.role === "employee" ? "technician" : member.role,
      active: member.active,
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
        const safe = query.q.replace(/[%,()]/g, " ").trim();
        builder = builder.or(`name.ilike.%${safe}%,cpf.ilike.%${safe}%,cnpj.ilike.%${safe}%`);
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

async function handleVehicles(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ q: z.string().optional() }));
      let builder = ctx.supabase.from("vehicles").select("*").eq("org_id", ctx.orgId);
      if (query.q) {
        const safe = query.q.replace(/[%,()]/g, " ").trim();
        builder = builder.or(`plate.ilike.%${safe}%,model.ilike.%${safe}%,brand.ilike.%${safe}%`);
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
      const [orders, clientNames, plateNames] = await Promise.all([
        ctx.supabase.from("service_orders").select("*").eq("org_id", ctx.orgId).order("entry_at", { ascending: false }).limit(300),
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
      const order = await orderFor(ctx, parsedOrderId);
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
    const input = await parseBody(request, z.object({ active: z.boolean() }));
    const { data } = await ctx.supabase
      .from(table)
      .update({ active: input.active })
      .eq("org_id", ctx.orgId)
      .eq("id", idSchema.parse(tail[0]))
      .select()
      .single();
    return ok(toCatalogItem(assertFound(data), kind));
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

const roleSchema = z.enum(["manager", "employee"]);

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
  return rows.map((row) => ({
    id: row.id,
    orgId: row.org_id,
    name: profileName(row),
    email: profiles?.find((profile) => profile.id === row.user_id)?.email ?? "",
    role: row.role === "employee" ? "technician" : (row.role as Role),
    active: row.active,
  }));
}

async function teamRows(ctx: AuthContext, includeInactive: boolean): Promise<Row[]> {
  let builder = ctx.supabase
    .from("organization_members")
    .select("id, org_id, user_id, role, active, profiles(full_name, email)")
    .eq("org_id", ctx.orgId)
    .order("created_at");
  if (!includeInactive) builder = builder.eq("active", true);
  const { data } = await builder;
  return data ?? [];
}

async function handleTeamRoutes(ctx: AuthContext, request: Request, rest: string[]) {
  if (rest.length === 0) {
    if (request.method === "GET") {
      const query = parseQuery(request, z.object({ all: z.string().optional() }));
      const rows = await teamRows(ctx, query.all === "true");
      const { data: profiles } = await ctx.supabase.from("profiles").select("id, email");
      return ok(teamDto(rows, profiles ?? []));
    }
    if (request.method === "POST") {
      requireRole(ctx, "owner");
      const input = await parseBody(request, z.object({
        name: z.string().min(2, "Informe o nome do membro."),
        email: z.string().email("Informe um e-mail válido."),
        role: roleSchema,
      }));
      const { data: existing } = await ctx.supabase
        .from("profiles")
        .select("id")
        .eq("email", input.email)
        .maybeSingle();
      if (existing) throw new HttpError(409, "Este e-mail já pertence à equipe.");
      const admin = getSupabaseAdmin();
      const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(input.email, {
        data: { full_name: input.name },
      });
      if (error || !invited.user) throw new HttpError(502, error?.message ?? "Não foi possível convidar o membro.");
      const { error: profileError } = await admin
        .from("profiles")
        .upsert({ id: invited.user.id, full_name: input.name, email: input.email });
      if (profileError) throw new HttpError(500, profileError.message);
      const { data: member, error: memberError } = await ctx.supabase
        .from("organization_members")
        .insert({ org_id: ctx.orgId, user_id: invited.user.id, role: input.role })
        .select("id, org_id, user_id, role, active, profiles(full_name, email)")
        .single();
      if (memberError) throw new HttpError(409, memberError.message);
      return ok(teamDto([member], [{ id: invited.user.id, email: input.email }])[0], 201);
    }
  }

  if (rest.length === 1 && request.method === "PATCH") {
    requireRole(ctx, "owner");
    const id = idSchema.parse(rest[0]);
    const input = await parseBody(request, z.object({
      role: roleSchema.optional(),
      active: z.boolean().optional(),
    }));
    const { data: foundMember } = await ctx.supabase
      .from("organization_members")
      .select("id, org_id, user_id, role, active")
      .eq("org_id", ctx.orgId)
      .eq("id", id)
      .maybeSingle();
    const member = assertFound(foundMember, "Membro não encontrado.");
    if (member.role === "owner" && (input.role || input.active === false)) {
      throw new HttpError(400, "O dono da oficina mantém o acesso de administrador.");
    }
    const update: Row = {};
    if (input.role) update.role = input.role;
    if (input.active !== undefined) update.active = input.active;
    const { data: updated } = await ctx.supabase
      .from("organization_members")
      .update(update)
      .eq("id", id)
      .eq("org_id", ctx.orgId)
      .select("id, org_id, user_id, role, active, profiles(full_name, email)")
      .single();
    const { data: profiles } = await ctx.supabase.from("profiles").select("id, email");
    return ok(teamDto([assertFound(updated)], profiles ?? [])[0]);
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

async function dispatch(request: Request, segments: string[]) {
  const [resource, ...rest] = segments;
  if (!resource) throw new HttpError(404, "Rota não encontrada.");

  // /me precisa funcionar antes de existir membership: é ele que conclui o onboarding
  // quando o projeto exige confirmação de e-mail.
  if (resource === "me") return handleMe(request);

  const ctx = await requireMember();

  switch (resource) {
    case "settings": {
      if (rest[0] === "options") return handleOptions(ctx, request, rest.slice(1));
      if (rest[0] === "team") return handleTeamRoutes(ctx, request, rest.slice(1));
      if (rest[0] === "organization") return handleOrganization(ctx, request);
      break;
    }
    case "clients":
      return handleClients(ctx, request, rest);
    case "vehicles":
      return handleVehicles(ctx, request, rest);
    case "service-orders":
      return handleOrders(ctx, request, rest);
    case "catalog":
      return handleCatalog(ctx, request, rest);
    case "appointments":
      return handleAppointments(ctx, request);
    case "finance":
      if (rest[0] === "accounts") return handleAccounts(ctx, request, rest.slice(1));
      break;
    case "reports":
      if (rest[0] === "summary" && request.method === "GET") return handleSummary(ctx);
      break;
    default:
      break;
  }
  throw new HttpError(404, "Rota não encontrada.");
}

export async function handleDataApi(request: Request, segments: string[]) {
  try {
    return await dispatch(request, segments);
  } catch (error) {
    return problem(error);
  }
}
