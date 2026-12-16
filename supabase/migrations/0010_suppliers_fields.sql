-- Campos extras de fornecedor usados pelo app (cadastro/edição/contato/endereço).
alter table public.suppliers
  add column if not exists trade_name text,
  add column if not exists address_cep text,
  add column if not exists address_street text,
  add column if not exists address_number text,
  add column if not exists address_complement text,
  add column if not exists address_district text,
  add column if not exists address_city text,
  add column if not exists address_state text,
  add column if not exists address_ibge text,
  add column if not exists contact_person text,
  add column if not exists notes text;

create index if not exists suppliers_org_document_idx on public.suppliers (org_id, document) where document is not null;
