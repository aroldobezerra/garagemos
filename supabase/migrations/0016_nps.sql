-- Tabela de avaliações NPS (Net Promoter Score)
create table if not exists public.nps (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  score smallint not null check (score >= 0 and score <= 10),
  comment text,
  created_at timestamptz not null default now()
);

-- Índices
create index if not exists idx_nps_org_id on public.nps(org_id);
create index if not exists idx_nps_client_id on public.nps(client_id);
create index if not exists idx_nps_created_at on public.nps(created_at desc);

-- RLS
alter table public.nps enable row level security;

-- Política: usuários da organização podem ver/inserir NPS
create policy "nps_org_isolation" on public.nps
  using (org_id = current_org_id())
  with check (org_id = current_org_id());

-- Grants
grant select, insert on public.nps to authenticated;
grant select, insert on public.nps to service_role;