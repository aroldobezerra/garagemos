-- replica/schema.sql
-- Primeira migration do clone. Supabase Postgres 15+.
-- Clean room: nomes, tabelas e rotas próprios, derivados do comportamento observado em replica/recon.md.
-- Nenhuma estrutura, endpoint ou dado do original foi copiado.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;
create extension if not exists pg_trgm;

-- ============================================================
-- 1. Identidade e tenant
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  avatar_path text,
  locale text not null default 'pt-BR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  document text,
  slug text not null unique,
  timezone text not null default 'America/Sao_Paulo',
  currency char(3) not null default 'BRL',
  plan text not null default 'trial' check (plan in ('trial', 'basic', 'pro')),
  stripe_customer_id text unique,
  trial_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'employee' check (role in ('owner', 'manager', 'employee')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organization_members_unique unique (org_id, user_id)
);
create index on organization_members (user_id, active);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  email text not null,
  role text not null check (role in ('manager', 'employee')),
  kind text not null default 'email' check (kind in ('email', 'legacy_key')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on invitations (org_id, email);

-- Helpers de tenant. A claim org_id é opcional; na ausência, usa o primeiro vínculo ativo.
create or replace function public.current_org_id()
returns uuid
language sql
stable
set search_path = public, auth
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'org_id', '')::uuid,
    (select m.org_id
       from public.organization_members m
      where m.user_id = auth.uid()
        and m.active
      order by m.created_at
      limit 1)
  );
$$;

create or replace function public.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
set search_path = public, auth
as $$
  select exists (
    select 1 from public.organization_members m
     where m.org_id = p_org_id
       and m.user_id = auth.uid()
       and m.active
  );
$$;

-- ============================================================
-- 2. Configuração da oficina (domínios configuráveis)
-- ============================================================

create table public.setting_options (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  domain text not null check (domain in ('situation', 'location', 'sector', 'payment_method')),
  name text not null,
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint setting_options_unique unique (org_id, domain, name)
);
create index on setting_options (org_id, domain, active, position);

create table public.message_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  kind text not null check (kind in ('appointment', 'service_order', 'budget', 'part_request')),
  channel text not null check (channel in ('email', 'sms', 'whatsapp')),
  subject text,
  body text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on message_templates (org_id, kind, channel);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  document text,
  email text,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on suppliers (org_id, name);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete set null,
  name text not null,
  code text,
  sale_cents integer not null default 0 check (sale_cents >= 0),
  cost_cents integer not null default 0 check (cost_cents >= 0),
  currency char(3) not null default 'BRL',
  stock_qty numeric(12,3) not null default 0,
  min_stock_qty numeric(12,3) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on products (org_id, name);
create index on products (org_id, code) where code is not null;

create table public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  code text,
  price_cents integer not null default 0 check (price_cents >= 0),
  cost_cents integer not null default 0 check (cost_cents >= 0),
  currency char(3) not null default 'BRL',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on service_catalog (org_id, name);

create table public.checklist_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  photo_path text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on checklist_templates (org_id, title);

create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  template_id uuid not null references checklist_templates(id) on delete cascade,
  description text not null,
  position integer not null default 0,
  required boolean not null default false,
  answer_type text not null default 'ok_nok_na' check (answer_type in ('ok_nok_na', 'text', 'number', 'photo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on checklist_items (template_id, position);

create table public.kanban_stages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  position integer not null default 0,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kanban_stages_unique unique (org_id, position)
);

-- ============================================================
-- 3. Clientes e veículos
-- ============================================================

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  person_type text not null check (person_type in ('physical', 'legal')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  icms_status text not null default 'not_contributor'
    check (icms_status in ('contributor', 'exempt', 'not_contributor', 'foreign')),
  name text not null,
  trade_name text,
  legal_name text,
  cpf text,
  cnpj text,
  rg text,
  state_registration text,
  municipal_registration text,
  birth_date date,
  email text,
  website text,
  social text,
  notes text,
  postal_code text,
  address text,
  address_number text,
  address_complement text,
  state text,
  city text,
  neighborhood text,
  city_ibge_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on clients (org_id, name);
create index on clients (org_id, status);
create index on clients (org_id, postal_code);
create index clients_name_trgm on clients using gin (name gin_trgm_ops);
create unique index clients_org_document_uq on clients (org_id, coalesce(cpf, cnpj))
  where coalesce(cpf, cnpj) is not null;

create table public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  kind text not null check (kind in ('phone', 'mobile', 'whatsapp', 'email', 'other')),
  label text,
  value text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on client_contacts (client_id, position);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  client_id uuid not null references clients(id) on delete restrict,
  plate text,
  brand text,
  model text,
  year_manufacture integer,
  year_model integer,
  version text,
  fleet text,
  fuel text check (fuel in ('gasoline', 'diesel', 'ethanol', 'flex', 'natural_gas', 'hybrid', 'electric')),
  color text,
  chassis text,
  renavam text,
  engine text,
  city text,
  situation text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on vehicles (org_id, client_id);
create index on vehicles (org_id, model);
create index vehicles_org_plate_uq on vehicles (org_id, upper(plate)) where plate is not null;

-- ============================================================
-- 4. Ordem de serviço e orçamento da O.S.
-- ============================================================

create table public.service_orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  number integer not null,
  client_id uuid not null references clients(id) on delete restrict,
  vehicle_id uuid not null references vehicles(id) on delete restrict,
  responsible_id uuid references organization_members(id) on delete set null,
  situation_id uuid references setting_options(id) on delete restrict,
  location_id uuid references setting_options(id) on delete restrict,
  stage_id uuid references kanban_stages(id) on delete set null,
  status text not null default 'draft'
    check (status in ('draft', 'awaiting_approval', 'approved', 'rejected', 'in_progress', 'delivered', 'cancelled')),
  odometer_km integer,
  towed boolean not null default false,
  reserved_service boolean not null default false,
  entry_at timestamptz not null default now(),
  forecast_at timestamptz,
  delivered_at timestamptz,
  internal_notes text,
  customer_description text,
  warranty_text text,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_orders_forecast_after_entry check (forecast_at is null or forecast_at >= entry_at),
  constraint service_orders_number_unique unique (org_id, number)
);
create index on service_orders (org_id, entry_at desc);
create index on service_orders (org_id, status);
create index on service_orders (org_id, client_id);
create index on service_orders (org_id, vehicle_id);
create index on service_orders (org_id, stage_id);
create index on service_orders (org_id, responsible_id);

create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid not null references service_orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  service_id uuid references service_catalog(id) on delete set null,
  employee_id uuid references organization_members(id) on delete set null,
  sector_id uuid references setting_options(id) on delete set null,
  source_type text not null check (source_type in ('product', 'service', 'manual')),
  description text not null,
  quantity numeric(12,3) not null default 1 check (quantity > 0),
  unit_cents integer not null default 0 check (unit_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  cost_cents integer not null default 0 check (cost_cents >= 0),
  currency char(3) not null default 'BRL',
  approval text not null default 'pending' check (approval in ('pending', 'approved', 'denied')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on budget_items (service_order_id, position);
create index on budget_items (org_id, approval);

create table public.part_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid not null references service_orders(id) on delete cascade,
  category text,
  description text not null,
  quantity numeric(12,3) not null default 1 check (quantity > 0),
  unit_cents integer not null default 0 check (unit_cents >= 0),
  currency char(3) not null default 'BRL',
  original_code text,
  part_code text,
  status text not null default 'requested'
    check (status in ('requested', 'ordered', 'received', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on part_requests (service_order_id, status);

create table public.checklist_runs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid not null references service_orders(id) on delete cascade,
  template_id uuid references checklist_templates(id) on delete set null,
  template_title text not null,
  responsible_id uuid references organization_members(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on checklist_runs (service_order_id, started_at desc);

create table public.checklist_answers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  run_id uuid not null references checklist_runs(id) on delete cascade,
  item_id uuid not null references checklist_items(id) on delete restrict,
  answer jsonb not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint checklist_answers_unique unique (run_id, item_id)
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid references service_orders(id) on delete cascade,
  vehicle_id uuid references vehicles(id) on delete set null,
  storage_path text not null,
  description text,
  kind text not null default 'service_order' check (kind in ('service_order', 'checklist', 'vehicle')),
  taken_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on photos (service_order_id, kind);
create index on photos (org_id, storage_path);

create table public.service_order_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid not null references service_orders(id) on delete cascade,
  actor_id uuid references profiles(id) on delete set null,
  event_type text not null,
  payload jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on service_order_events (service_order_id, occurred_at desc);

create table public.service_order_time_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid not null references service_orders(id) on delete cascade,
  situation_id uuid references setting_options(id) on delete set null,
  location_id uuid references setting_options(id) on delete set null,
  stage_id uuid references kanban_stages(id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint time_logs_range check (ended_at is null or ended_at >= started_at)
);
create index on service_order_time_logs (service_order_id, started_at desc);

-- ============================================================
-- 5. Orçamento simples (proposta antes da O.S.)
-- ============================================================

create table public.simple_budgets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  number integer not null,
  client_id uuid not null references clients(id) on delete restrict,
  vehicle_id uuid references vehicles(id) on delete set null,
  employee_id uuid references organization_members(id) on delete set null,
  email text,
  phone text,
  issued_at timestamptz not null default now(),
  valid_until timestamptz not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'approved', 'expired', 'cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint simple_budgets_number_unique unique (org_id, number),
  constraint simple_budgets_validity check (valid_until > issued_at)
);
create index on simple_budgets (org_id, issued_at desc);
create index on simple_budgets (org_id, status);

create table public.simple_budget_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  budget_id uuid not null references simple_budgets(id) on delete cascade,
  description text not null,
  quantity numeric(12,3) not null default 1 check (quantity > 0),
  unit_cents integer not null default 0 check (unit_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  currency char(3) not null default 'BRL',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on simple_budget_items (budget_id, position);

-- ============================================================
-- 6. Agenda, notificações e envios
-- ============================================================

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  client_id uuid references clients(id) on delete set null,
  vehicle_id uuid references vehicles(id) on delete set null,
  responsible_id uuid references organization_members(id) on delete set null,
  template_id uuid references message_templates(id) on delete set null,
  alert_channel text not null check (alert_channel in ('sms', 'email', 'none')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  alert_at timestamptz,
  short_description text not null,
  email text,
  phone text,
  subject text,
  message text,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_range check (ends_at > starts_at),
  constraint appointments_no_overlap exclude using gist (
    responsible_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (responsible_id is not null and status <> 'cancelled')
);
create index on appointments (org_id, starts_at);
create index on appointments (org_id, alert_at) where alert_at is not null;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid references service_orders(id) on delete set null,
  appointment_id uuid references appointments(id) on delete set null,
  channel text not null check (channel in ('email', 'sms', 'whatsapp')),
  recipient text not null,
  subject text,
  body text not null,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'failed', 'cancelled')),
  scheduled_for timestamptz not null default now(),
  sent_at timestamptz,
  provider_message_id text,
  attempts integer not null default 0,
  idempotency_key text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notifications_idempotency unique (org_id, idempotency_key)
);
create index on notifications (status, scheduled_for);
create index on notifications (org_id, service_order_id);
create index on notifications (org_id, appointment_id);

-- ============================================================
-- 7. Negociação, financeiro, caixa e PDV
-- ============================================================

create table public.payment_negotiations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  service_order_id uuid not null references service_orders(id) on delete cascade,
  payment_method_id uuid references setting_options(id) on delete set null,
  total_cents integer not null check (total_cents >= 0),
  receipt_text text,
  discount_pct numeric(6,2) not null default 0 check (discount_pct between 0 and 100),
  amount_due_cents integer not null check (amount_due_cents >= 0),
  interest_pct numeric(6,2) not null default 0 check (interest_pct >= 0),
  installments integer not null default 1 check (installments between 1 and 60),
  currency char(3) not null default 'BRL',
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on payment_negotiations (service_order_id, created_at desc);

create table public.payment_installments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  negotiation_id uuid not null references payment_negotiations(id) on delete cascade,
  installment_number integer not null,
  due_at timestamptz not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency char(3) not null default 'BRL',
  status text not null default 'open' check (status in ('open', 'paid', 'overdue', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_installments_unique unique (negotiation_id, installment_number)
);

create table public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  kind text not null check (kind in ('payable', 'receivable')),
  description text not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency char(3) not null default 'BRL',
  due_at timestamptz not null,
  paid_at timestamptz,
  status text not null default 'open' check (status in ('open', 'paid', 'overdue', 'cancelled')),
  client_id uuid references clients(id) on delete set null,
  service_order_id uuid references service_orders(id) on delete set null,
  payment_method_id uuid references setting_options(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on financial_accounts (org_id, kind, due_at);
create index on financial_accounts (org_id, status);
create index on financial_accounts (service_order_id);

create table public.cash_registers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  opened_by uuid references organization_members(id) on delete set null,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  opening_cents integer not null default 0,
  closing_cents integer,
  currency char(3) not null default 'BRL',
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cash_registers_closed_at check (status <> 'closed' or closed_at is not null)
);
create unique index cash_registers_one_open_uq on cash_registers (org_id) where status = 'open';

create table public.cash_movements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  register_id uuid not null references cash_registers(id) on delete cascade,
  kind text not null check (kind in ('inflow', 'outflow')),
  amount_cents integer not null check (amount_cents > 0),
  currency char(3) not null default 'BRL',
  description text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on cash_movements (register_id, created_at desc);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  number integer not null,
  client_id uuid references clients(id) on delete set null,
  employee_id uuid references organization_members(id) on delete set null,
  payment_method_id uuid references setting_options(id) on delete set null,
  total_cents integer not null default 0 check (total_cents >= 0),
  currency char(3) not null default 'BRL',
  status text not null default 'completed' check (status in ('completed', 'cancelled')),
  sold_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sales_number_unique unique (org_id, number)
);
create index on sales (org_id, sold_at desc);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  sale_id uuid not null references sales(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  description text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  unit_cents integer not null check (unit_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  currency char(3) not null default 'BRL',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on sale_items (sale_id);

-- ============================================================
-- 8. Integrações e auditoria
-- ============================================================

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  payload jsonb not null default '{}',
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  constraint webhook_events_unique unique (provider, event_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  actor_id uuid references profiles(id) on delete set null,
  entity text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on audit_logs (org_id, occurred_at desc);
create index on audit_logs (org_id, entity, entity_id);

-- ============================================================
-- 9. updated_at em todas as tabelas mutáveis
-- ============================================================

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  for t in
    select unnest(array[
      'profiles', 'organizations', 'organization_members', 'invitations',
      'setting_options', 'message_templates', 'suppliers', 'products',
      'service_catalog', 'checklist_templates', 'checklist_items', 'kanban_stages',
      'clients', 'client_contacts', 'vehicles', 'service_orders', 'budget_items',
      'part_requests', 'checklist_runs', 'checklist_answers', 'photos',
      'service_order_events', 'service_order_time_logs', 'simple_budgets',
      'simple_budget_items', 'appointments', 'notifications',
      'payment_negotiations', 'payment_installments', 'financial_accounts',
      'cash_registers', 'cash_movements', 'sales', 'sale_items', 'audit_logs'
    ])
  loop
    execute format(
      'create trigger trg_touch_%1$s before update on public.%1$I for each row execute function public.touch_updated_at()',
      t
    );
  end loop;
end $$;

-- ============================================================
-- 10. Row Level Security
-- ============================================================

alter table public.profiles enable row level security;
create policy "profiles self" on public.profiles
  for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

alter table public.organizations enable row level security;
create policy "organizations member" on public.organizations
  for all to authenticated
  using (public.is_org_member(id))
  with check (public.is_org_member(id));

alter table public.organization_members enable row level security;
create policy "members tenant" on public.organization_members
  for all to authenticated
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id));

alter table public.webhook_events enable row level security;
-- Somente service_role (sem policy para authenticated) insere/consulta eventos.

-- Onboarding: criar organization + organization_members numa única transacao com
-- service_role. Nenhuma policy 'authenticated' permite inserir o primeiro vinculo.

do $$
declare
  t text;
begin
  for t in
    select unnest(array[
      'invitations', 'setting_options', 'message_templates', 'suppliers',
      'products', 'service_catalog', 'checklist_templates', 'checklist_items',
      'kanban_stages', 'clients', 'client_contacts', 'vehicles', 'service_orders',
      'budget_items', 'part_requests', 'checklist_runs', 'checklist_answers',
      'photos', 'service_order_events', 'service_order_time_logs',
      'simple_budgets', 'simple_budget_items', 'appointments', 'notifications',
      'payment_negotiations', 'payment_installments', 'financial_accounts',
      'cash_registers', 'cash_movements', 'sales', 'sale_items', 'audit_logs'
    ])
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy tenant_%1$s on public.%1$I for all to authenticated using (org_id = public.current_org_id()) with check (org_id = public.current_org_id())',
      t
    );
  end loop;
end $$;

-- Storage: bucket "atendimento" com paths <org_id>/<service_order_id>/<arquivo>.
-- Policies devem validar o prefixo via public.is_org_member((storage.foldername(name))[1]::uuid).
-- Não conceder acesso anônimo; URLs assinadas expiram em <= 10 min.

-- ============================================================
-- 11. Regras que não podem ficar só na UI
-- ============================================================

-- 1) Numeracao de O.S. e orcamento simples: alocar inside transaction com
--    pg_advisory_xact_lock(hashtext(org_id || ':service_order')), nunca MAX+1 sem lock.
-- 2) custo_cents em budget_items e products e dado interno: o DTO publico da O.S.
--    NUNCA serializa essa coluna. Criar view service_order_public se expor via PostgREST.
-- 3) Aprovacao: so enviar ao cliente quando todos os itens estiverem approved
--    (ou status da O.S. = approved), validado no servidor em /send.
-- 4) Negociacao: update com `where version = :version` e incremento; conflito = 409.
-- 5) Fechamento de caixa: unico registro aberto por org (indice parcial acima).
-- 6) Estoque: baixa atomica com `update products set stock_qty = stock_qty - :qty
--    where id = :id and stock_qty >= :qty`; se 0 linhas, 409.
-- 7) Lembretes: idempotency_key = appointment_id|channel|scheduled_for (UTC).
-- 8) Webhooks: inserir em webhook_events antes de processar; evento duplicado = no-op.
-- 9) Exclusao de cliente: restrict enquanto houver veiculos/O.S.; usar "inactive".
-- 10) LGPD: pedido de exclusao remove objects do Storage e registra em audit_logs.
