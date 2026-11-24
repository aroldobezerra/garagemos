-- Perfil da oficina e identidade da equipe para o painel administrativo.
-- Clean room: colunas próprias, sem dados ou estrutura do sistema de origem.

alter table public.profiles
  add column if not exists email text;

update public.profiles p
  set email = u.email
  from auth.users u
  where u.id = p.id and p.email is null;

create index if not exists profiles_email_idx on public.profiles (email);

alter table public.organizations
  add column if not exists website text not null default '',
  add column if not exists logo text not null default '',
  add column if not exists address_cep text not null default '',
  add column if not exists address_street text not null default '',
  add column if not exists address_number text not null default '',
  add column if not exists address_complement text not null default '',
  add column if not exists address_district text not null default '',
  add column if not exists address_city text not null default '',
  add column if not exists address_state text not null default '',
  add column if not exists address_ibge text not null default '';
