-- Endurecimento do painel da plataforma (ações globais, fora de uma oficina).

-- auditoria especifica: audit_logs exige org_id, inadequado para acoes da plataforma.
create table if not exists public.platform_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  action text not null,
  target_org_id uuid references organizations(id) on delete set null,
  metadata jsonb not null default '{}',
  occurred_at timestamptz not null default now()
);
create index if not exists platform_audit_logs_occurred_idx on public.platform_audit_logs (occurred_at desc);

alter table public.platform_audit_logs enable row level security;
-- Escrita somente via service_role (backend). authenticated nao tem policy de escrita.
-- Leitura tambem restrita ao backend; se quiser expor depois, criar policy de owner da plataforma.

-- profiles: impedir que o usuario altere colunas sensiveis diretamente via PostgREST.
-- O backend usa service_role e continua gravando full_name/email.
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_path, locale, updated_at) on public.profiles to authenticated;

-- updated_at continua sendo mantido pela trigger existente; sem grant de update na coluna,
-- a trigger (SECURITY INVOKER) ainda funciona porque roda com os permissoes do dono da funcao.
