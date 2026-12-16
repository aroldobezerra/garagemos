-- 0013_harden_security_definer_rpcs.sql
-- Hardening: SECURITY DEFINER RPCs devem validar tenant/membro.

-- 1) Numeração de OS (mantém lock/atomicidade, mas exige membership)
create or replace function public.next_service_order_number(p_org_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number integer;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_org_id::text || ':service_order'));
  select coalesce(max(number), 0) + 1 into v_number
    from public.service_orders
   where org_id = p_org_id;
  return v_number;
end;
$$;

revoke all on function public.next_service_order_number(uuid) from public, anon;
grant execute on function public.next_service_order_number(uuid) to authenticated, service_role;

-- 2) Resumo do dashboard (antes vazava métricas de qualquer org)
-- Mantém o mesmo retorno (table) para compatibilidade com o código existente.
drop function if exists public.summary_for_org(uuid);

create function public.summary_for_org(p_org_id uuid)
returns table (
  open_orders bigint,
  awaiting_parts bigint,
  delivered_this_week bigint,
  budget_pending_cents bigint,
  clients bigint,
  vehicles bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return query select
    (select count(*) from public.service_orders so
      where so.org_id = p_org_id and so.status not in ('delivered','archived','cancelled')),
    (select count(distinct so.id) from public.service_orders so
      join public.part_requests pr on pr.service_order_id = so.id
      where so.org_id = p_org_id and pr.status in ('requested', 'ordered')),
    (select count(*) from public.service_orders so
      where so.org_id = p_org_id and so.delivered_at >= now() - interval '7 days'),
    (select coalesce(sum(bi.total_cents), 0)::bigint
      from public.budget_items bi
      where bi.org_id = p_org_id and bi.approval = 'pending'),
    (select count(*) from public.clients c where c.org_id = p_org_id and c.status = 'active'),
    (select count(*) from public.vehicles v where v.org_id = p_org_id);
end;
$$;

revoke all on function public.summary_for_org(uuid) from public, anon;
grant execute on function public.summary_for_org(uuid) to authenticated, service_role;

-- 3) Checklist rápido (antes criava dados em tenant/OS arbitrários)
create or replace function public.ensure_quick_checklist(
  p_org_id uuid,
  p_order_id uuid,
  p_template text default 'Recepção rápida',
  p_item text default 'Conferência visual inicial'
)
returns table (run_id uuid, item_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_template_id uuid;
  v_item_id uuid;
  v_run_id uuid;
  v_member_id uuid;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.service_orders so
     where so.id = p_order_id and so.org_id = p_org_id
  ) then
    raise exception 'service order not found' using errcode = 'P0002';
  end if;

  select m.id into v_member_id
    from public.organization_members m
   where m.org_id = p_org_id and m.user_id = auth.uid() and m.active
   limit 1;

  select id into v_template_id
    from public.checklist_templates
   where org_id = p_org_id and title = p_template
   limit 1;
  if v_template_id is null then
    insert into public.checklist_templates (org_id, title)
    values (p_org_id, p_template)
    returning id into v_template_id;
  end if;

  select id into v_item_id
    from public.checklist_items
   where template_id = v_template_id and description = p_item
   limit 1;
  if v_item_id is null then
    insert into public.checklist_items (template_id, description, position)
    values (v_template_id, p_item, 1)
    returning id into v_item_id;
  end if;

  select id into v_run_id
    from public.checklist_runs
   where org_id = p_org_id and service_order_id = p_order_id and template_id = v_template_id
   limit 1;
  if v_run_id is null then
    insert into public.checklist_runs (org_id, service_order_id, template_id, created_by)
    values (p_org_id, p_order_id, v_template_id, v_member_id)
    returning id into v_run_id;
  end if;

  return query select v_run_id, v_item_id;
end;
$$;

revoke all on function public.ensure_quick_checklist(uuid, uuid, text, text) from public, anon;
grant execute on function public.ensure_quick_checklist(uuid, uuid, text, text) to authenticated, service_role;

-- 4) Numeração atômica de orçamento (evita corrida de max(number)+1)
create or replace function public.next_budget_number(p_org_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number integer;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_org_id::text || ':budget'));
  select coalesce(max(number), 0) + 1 into v_number from public.budgets where org_id = p_org_id;
  return v_number;
end;
$$;

revoke all on function public.next_budget_number(uuid) from public, anon;
grant execute on function public.next_budget_number(uuid) to authenticated, service_role;

-- 5) Numeração atômica de venda (evita corrida de max(number)+1)
create or replace function public.next_sale_number(p_org_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number integer;
begin
  if not public.is_org_member(p_org_id) then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_org_id::text || ':sale'));
  select coalesce(max(number), 0) + 1 into v_number from public.sales where org_id = p_org_id;
  return v_number;
end;
$$;

revoke all on function public.next_sale_number(uuid) from public, anon;
grant execute on function public.next_sale_number(uuid) to authenticated, service_role;