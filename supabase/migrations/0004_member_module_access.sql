-- Acesso por módulo: {} significa acesso total (padrão dos membros existentes).
alter table public.organization_members
  add column if not exists module_access jsonb not null default '{}'::jsonb;
