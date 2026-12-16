-- 0015a_helpers.sql
-- Novos helpers para RLS granular (Fase 2)

create or replace function public.is_order_assignee(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.service_orders so
    join public.organization_members om on om.id = so.responsible_id
    where so.id = p_order_id
      and om.user_id = auth.uid()
      and om.active
  );
$$;

revoke all on function public.is_order_assignee(uuid) from public, anon;
grant execute on function public.is_order_assignee(uuid) to authenticated;

create or replace function public.is_staff_or_assignee(p_org_id uuid, p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_org_staff(p_org_id) or public.is_order_assignee(p_order_id);
$$;

revoke all on function public.is_staff_or_assignee(uuid, uuid) from public, anon;
grant execute on function public.is_staff_or_assignee(uuid, uuid) to authenticated;

create or replace function public.is_staff_or_assignee_of_run(p_org_id uuid, p_run_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_org_staff(p_org_id) or exists (
    select 1 from public.checklist_runs cr
    join public.service_orders so on so.id = cr.service_order_id
    where cr.id = p_run_id
      and public.is_order_assignee(so.id)
  );
$$;

revoke all on function public.is_staff_or_assignee_of_run(uuid, uuid) from public, anon;
grant execute on function public.is_staff_or_assignee_of_run(uuid, uuid) to authenticated;