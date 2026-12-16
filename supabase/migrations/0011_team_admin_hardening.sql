-- Endurecimento da gestão de equipe.
-- Objetivo: impedir que qualquer membro altere papéis, módulos, status ou a flag
-- must_change_password via PostgREST direto (a anon key é pública).
-- As ações administrativas continuam passando pelo backend, que usa service_role.

-- Owner ativo da organização (SECURITY DEFINER evita recursão de RLS).
create or replace function public.is_org_owner(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.organization_members m
     where m.org_id = p_org_id
       and m.user_id = auth.uid()
       and m.role = 'owner'
       and m.active
  );
$$;

revoke all on function public.is_org_owner(uuid) from public;
grant execute on function public.is_org_owner(uuid) to authenticated;

-- organization_members: leitura para membros, escrita somente para owner.
drop policy if exists "members tenant" on public.organization_members;

create policy "members select"
  on public.organization_members for select to authenticated
  using (public.is_org_member(org_id));

create policy "members insert owner"
  on public.organization_members for insert to authenticated
  with check (public.is_org_owner(org_id));

create policy "members update owner"
  on public.organization_members for update to authenticated
  using (public.is_org_owner(org_id))
  with check (public.is_org_owner(org_id));

create policy "members delete owner"
  on public.organization_members for delete to authenticated
  using (public.is_org_owner(org_id));

-- Barreiras no próprio banco: identidade da linha e o.owner são imutáveis pelo
-- fluxo comum, e ninguém pode deixar uma oficina sem owner ativo.
create or replace function public.guard_organization_members()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    if new.org_id <> old.org_id or new.user_id <> old.user_id then
      raise exception 'Não é possível alterar a organização ou o usuário de um vínculo.';
    end if;
    if old.role = 'owner' and (new.role <> 'owner' or new.active = false) then
      raise exception 'O dono da oficina mantém o acesso de administrador.';
    end if;
    if new.role = 'owner' and old.role <> 'owner' then
      raise exception 'Somente o fluxo de transferência pode promover um dono.';
    end if;
  end if;

  if tg_op = 'DELETE' and old.role = 'owner' then
    raise exception 'O dono da oficina não pode ser removido.';
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_guard_organization_members on public.organization_members;
create trigger trg_guard_organization_members
  before update or delete on public.organization_members
  for each row execute function public.guard_organization_members();

-- audit_logs: o backend grava com service_role; authenticated apenas lê.
drop policy if exists tenant_audit_logs on public.audit_logs;
create policy "audit logs read owner"
  on public.audit_logs for select to authenticated
  using (public.is_org_owner(org_id));
