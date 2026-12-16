-- Troca de senha obrigatória no primeiro acesso dos membros criados pela oficina.
alter table public.organization_members
  add column if not exists must_change_password boolean not null default false;
