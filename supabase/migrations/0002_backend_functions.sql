-- Ajustes de funções e colunas necessários às rotas do backend.
-- Aplica depois de 0001_schema.sql.

alter table public.part_requests
  add column if not exists supplier text,
  add column if not exists expected_at timestamptz;

alter table public.service_catalog
  add column if not exists description text not null default '';

alter table public.products
  add column if not exists description text not null default '';

alter table public.appointments
  add column if not exists plate text;

alter table public.organizations
  add column if not exists subscription_status text not null default 'inactive',
  add column if not exists stripe_subscription_id text;

alter table public.notifications drop constraint if exists notifications_channel_check;
alter table public.notifications add constraint notifications_channel_check
  check (channel in ('email', 'sms', 'whatsapp', 'link'));

-- Numeração por oficina sem MAX()+1 solto.
create or replace function public.next_service_order_number(p_org_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_org_id::text || ':service_order'));
  select coalesce(max(number), 0) + 1 into v_number
    from public.service_orders
   where org_id = p_org_id;
  return v_number;
end;
$$;

-- Claim org_id no JWT do Supabase Auth (configurar como hook de access token).
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_claims jsonb;
  v_org_id uuid;
  v_role text;
begin
  v_claims := coalesce(event -> 'claims', '{}'::jsonb);
  select m.org_id, m.role into v_org_id, v_role
    from public.organization_members m
   where m.user_id = (event ->> 'user_id')::uuid
     and m.active
   order by m.created_at
   limit 1;
  if v_org_id is not null then
    v_claims := jsonb_set(v_claims, '{org_id}', to_jsonb(v_org_id::text));
    v_claims := jsonb_set(v_claims, '{org_role}', to_jsonb(v_role));
  end if;
  return jsonb_set(event, '{claims}', v_claims);
end;
$$;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
  end if;
end $$;

grant execute on function public.next_service_order_number(uuid) to authenticated;

-- Cartões do dashboard calculados no banco, sem trazer laudos para a tela.
create or replace function public.summary_for_org(p_org_id uuid)
returns table (
  open_orders bigint,
  awaiting_parts bigint,
  delivered_this_week bigint,
  budget_pending_cents bigint,
  clients bigint,
  vehicles bigint
)
language sql
stable
set search_path = public
as $$
  select
    (select count(*) from public.service_orders so
      where so.org_id = p_org_id and so.status not in ('delivered', 'cancelled')),
    (select count(distinct so.id) from public.service_orders so
      join public.part_requests pr on pr.service_order_id = so.id
      where so.org_id = p_org_id and pr.status in ('requested', 'ordered')),
    (select count(*) from public.service_orders so
      where so.org_id = p_org_id and so.delivered_at >= now() - interval '7 days'),
    (select coalesce(sum(bi.total_cents), 0) from public.budget_items bi
      where bi.org_id = p_org_id and bi.approval = 'pending'),
    (select count(*) from public.clients c where c.org_id = p_org_id and c.status = 'active'),
    (select count(*) from public.vehicles v where v.org_id = p_org_id);
$$;

grant execute on function public.summary_for_org(uuid) to authenticated;

-- Respostas rápidas de checklist: garante modelo, item e execução da ordem.
create or replace function public.ensure_quick_checklist(
  p_org_id uuid,
  p_order_id uuid,
  p_template text,
  p_item text
)
returns table (run_id uuid, item_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_template uuid;
  v_item uuid;
  v_run uuid;
begin
  select id into v_template from public.checklist_templates
   where org_id = p_org_id and title = p_template limit 1;
  if v_template is null then
    insert into public.checklist_templates (org_id, title)
    values (p_org_id, p_template) returning id into v_template;
  end if;

  select id into v_item from public.checklist_items
   where template_id = v_template and description = p_item limit 1;
  if v_item is null then
    insert into public.checklist_items (org_id, template_id, description)
    values (p_org_id, v_template, p_item) returning id into v_item;
  end if;

  select id into v_run from public.checklist_runs
   where service_order_id = p_order_id and template_title = p_template
   order by started_at desc limit 1;
  if v_run is null then
    insert into public.checklist_runs (org_id, service_order_id, template_id, template_title)
    values (p_org_id, p_order_id, v_template, p_template) returning id into v_run;
  end if;

  return query select v_run, v_item;
end;
$$;

grant execute on function public.ensure_quick_checklist(uuid, uuid, text, text) to authenticated;

-- Storage privado: o prefixo do caminho é o org_id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'atendimento', 'atendimento', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp']::text[]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "atendimento leitura" on storage.objects;
create policy "atendimento leitura" on storage.objects for select to authenticated
using (
  bucket_id = 'atendimento'
  and public.is_org_member((storage.foldername(name))[1]::uuid)
);

drop policy if exists "atendimento escrita" on storage.objects;
create policy "atendimento escrita" on storage.objects for insert to authenticated
with check (
  bucket_id = 'atendimento'
  and public.is_org_member((storage.foldername(name))[1]::uuid)
);

drop policy if exists "atendimento exclusao" on storage.objects;
create policy "atendimento exclusao" on storage.objects for delete to authenticated
using (
  bucket_id = 'atendimento'
  and public.is_org_member((storage.foldername(name))[1]::uuid)
);
