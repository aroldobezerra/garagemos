-- Tabelas de Pedidos de Compra (Compras)

create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  number text not null,
  supplier_id uuid not null references public.suppliers(id) on delete restrict,
  description text not null,
  expected_at timestamptz,
  notes text,
  status text not null default 'open' check (status in ('open', 'received', 'cancelled')),
  total_cents integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  purchase_order_id uuid not null references public.purchase_orders(id) on delete cascade,
  catalog_item_id uuid references public.catalog_items(id) on delete set null,
  description text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  received_quantity integer not null default 0 check (received_quantity >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices
create index if not exists idx_purchase_orders_org_id on public.purchase_orders(org_id);
create index if not exists idx_purchase_orders_supplier_id on public.purchase_orders(supplier_id);
create index if not exists idx_purchase_orders_status on public.purchase_orders(status);
create index if not exists idx_purchase_orders_created_at on public.purchase_orders(created_at desc);

create index if not exists idx_purchase_order_items_org_id on public.purchase_order_items(org_id);
create index if not exists idx_purchase_order_items_purchase_order_id on public.purchase_order_items(purchase_order_id);
create index if not exists idx_purchase_order_items_catalog_item_id on public.purchase_order_items(catalog_item_id);

-- RLS
alter table public.purchase_orders enable row level security;
alter table public.purchase_order_items enable row level security;

-- Políticas: usuários da organização podem ver/inserir/atualizar
create policy "purchase_orders_org_isolation" on public.purchase_orders
  using (org_id = current_org_id())
  with check (org_id = current_org_id());

create policy "purchase_order_items_org_isolation" on public.purchase_order_items
  using (org_id = current_org_id())
  with check (org_id = current_org_id());

-- Function para recalcular total do pedido
create or replace function public.recalc_purchase_order_total(po_id uuid)
returns void language plpgsql security definer as $$
begin
  update public.purchase_orders
  set total_cents = coalesce((
    select sum(total_cents)
    from public.purchase_order_items
    where purchase_order_id = po_id
  ), 0),
  updated_at = now()
  where id = po_id;
end;
$$;

-- Grants
grant select, insert, update on public.purchase_orders to authenticated;
grant select, insert, update on public.purchase_orders to service_role;

grant select, insert, update on public.purchase_order_items to authenticated;
grant select, insert, update on public.purchase_order_items to service_role;

grant execute on function public.recalc_purchase_order_total(uuid) to authenticated;
grant execute on function public.recalc_purchase_order_total(uuid) to service_role;

-- Trigger para gerar número do pedido (formato: PO-YYYYMMDD-XXXX)
create or replace function public.generate_purchase_order_number()
returns trigger language plpgsql security definer as $$
declare
  seq integer;
  prefix text := 'PO-' || to_char(now(), 'YYYYMMDD') || '-';
begin
  select coalesce(max(substring(number from prefix || '(\d+)$'))::int, 0) + 1
  into seq
  from public.purchase_orders
  where number like prefix || '%' and org_id = new.org_id;
  
  new.number := prefix || lpad(seq::text, 4, '0');
  return new;
end;
$$;

create trigger trg_generate_purchase_order_number
  before insert on public.purchase_orders
  for each row
  execute function public.generate_purchase_order_number();