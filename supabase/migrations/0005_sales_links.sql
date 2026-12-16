-- Vínculo entre vendas do caixa, clientes, ordens de serviço e itens de catálogo.

alter table public.cash_registers
  add column if not exists notes text not null default '';

alter table public.cash_movements
  add column if not exists movement_type text,
  add column if not exists payment_method text,
  add column if not exists reference text,
  add column if not exists notes text,
  add column if not exists client_id uuid references clients(id) on delete set null,
  add column if not exists service_order_id uuid references service_orders(id) on delete set null,
  add column if not exists sale_id uuid references sales(id) on delete set null;

update public.cash_movements
set movement_type = case when kind = 'inflow' then 'receita' else 'despesa' end
where movement_type is null;

alter table public.cash_movements
  alter column movement_type set default 'receita',
  alter column movement_type set not null;

alter table public.sales
  add column if not exists service_order_id uuid references service_orders(id) on delete set null,
  add column if not exists cash_movement_id uuid references cash_movements(id) on delete set null,
  add column if not exists payments jsonb not null default '[]'::jsonb;

alter table public.sale_items
  add column if not exists item_kind text not null default 'product'
    check (item_kind in ('product', 'service', 'manual')),
  add column if not exists service_id uuid references service_catalog(id) on delete set null,
  add column if not exists catalog_id uuid;

create index if not exists cash_movements_sale_id_idx on public.cash_movements (sale_id);
create index if not exists sales_service_order_id_idx on public.sales (service_order_id);
create index if not exists sale_items_catalog_id_idx on public.sale_items (catalog_id);
create index if not exists sale_items_service_id_idx on public.sale_items (service_id);
