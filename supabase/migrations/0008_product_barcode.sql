-- Código de barras de produtos: leitura por câmera ou digitação.
alter table public.products
  add column if not exists barcode text;

-- Consulta rápida por oficina. Não é único para não quebrar cadastros existentes;
-- a duplicidade é validada na aplicação.
create index if not exists products_org_barcode_idx on public.products (org_id, barcode);
