-- Quatro papéis de oficina: dono, gerente, atendente e mecânico.
-- "employee" continua valendo para membros antigos (mecânico).
alter table public.organization_members drop constraint if exists organization_members_role_check;
alter table public.organization_members
  add constraint organization_members_role_check
  check (role in ('owner', 'manager', 'attendant', 'employee'));

-- O painel da plataforma usa status e situação de assinatura fora do escopo da oficina.
alter table public.organizations
  add column if not exists status text not null default 'active'
  check (status in ('active', 'suspended', 'trial'));
alter table public.organizations
  add column if not exists plan_status text not null default 'active'
  check (plan_status in ('active', 'past_due', 'canceled', 'trial'));

-- Planos da interface alinhados ao que o painel SaaS já mostra.
alter table public.organizations drop constraint if exists organizations_plan_check;
alter table public.organizations
  add constraint organizations_plan_check
  check (plan in ('trial', 'basic', 'pro', 'starter', 'professional', 'enterprise'));

-- O administrador da plataforma não é um papel de membro: é definido por
-- PLATFORM_ADMIN_EMAILS e autenticado antes de qualquer membership.
