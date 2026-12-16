-- 0014_harden_tenant_write_policies.sql
-- Fase 1: endurece escrita direta via PostgREST (RLS/GRANTs).
-- A API usa sessão do usuário (RLS ativo), então as policies precisam
-- permitir o que os papéis já podem fazer hoje.

-- Helpers de papel (SECURITY DEFINER para evitar recursão e simplificar policies)
create or replace function public.has_org_role(p_org_id uuid, p_roles text[])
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
       and m.active
       and m.role = any(p_roles)
  );
$$;

revoke all on function public.has_org_role(uuid, text[]) from public, anon;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

create or replace function public.is_org_manager(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_org_role(p_org_id, array['owner','manager']);
$$;

create or replace function public.is_org_staff(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.has_org_role(p_org_id, array['owner','manager','attendant']);
$$;

revoke all on function public.is_org_manager(uuid) from public, anon;
revoke all on function public.is_org_staff(uuid) from public, anon;
grant execute on function public.is_org_manager(uuid) to authenticated;
grant execute on function public.is_org_staff(uuid) to authenticated;

-- =========================
-- organizations (crítico)
-- Mantém edição de perfil/contato para owner/manager (compatível com a API),
-- mas bloqueia colunas de billing/plataforma para escrita direta por authenticated.
-- =========================
drop policy if exists "organizations member" on public.organizations;

create policy "organizations select member"
  on public.organizations for select to authenticated
  using (public.is_org_member(id));

create policy "organizations update manager"
  on public.organizations for update to authenticated
  using (public.is_org_manager(id))
  with check (public.is_org_manager(id));

revoke insert, delete on public.organizations from authenticated;
revoke update on public.organizations from authenticated;
grant update (
  name, email, phone, document, website, logo,
  address_cep, address_street, address_number, address_complement,
  address_district, address_city, address_state, address_ibge,
  timezone, updated_at
) on public.organizations to authenticated;

-- =========================
-- Config/catálogo: escrita só owner/manager (espelha requireRole(ctx, "manage"))
-- =========================
drop policy if exists "tenant_setting_options" on public.setting_options;
create policy "setting_options select" on public.setting_options
  for select to authenticated using (public.is_org_member(org_id));
create policy "setting_options manage insert" on public.setting_options
  for insert to authenticated with check (public.is_org_manager(org_id));
create policy "setting_options manage update" on public.setting_options
  for update to authenticated using (public.is_org_manager(org_id)) with check (public.is_org_manager(org_id));
create policy "setting_options manage delete" on public.setting_options
  for delete to authenticated using (public.is_org_manager(org_id));

drop policy if exists "tenant_service_catalog" on public.service_catalog;
create policy "service_catalog select" on public.service_catalog
  for select to authenticated using (public.is_org_member(org_id));
create policy "service_catalog manage insert" on public.service_catalog
  for insert to authenticated with check (public.is_org_manager(org_id));
create policy "service_catalog manage update" on public.service_catalog
  for update to authenticated using (public.is_org_manager(org_id)) with check (public.is_org_manager(org_id));
create policy "service_catalog manage delete" on public.service_catalog
  for delete to authenticated using (public.is_org_manager(org_id));

drop policy if exists "tenant_products" on public.products;
create policy "products select" on public.products
  for select to authenticated using (public.is_org_member(org_id));
create policy "products manage insert" on public.products
  for insert to authenticated with check (public.is_org_manager(org_id));
create policy "products manage update" on public.products
  for update to authenticated using (public.is_org_manager(org_id)) with check (public.is_org_manager(org_id));
create policy "products manage delete" on public.products
  for delete to authenticated using (public.is_org_manager(org_id));

-- =========================
-- Financeiro/caixa: owner/manager/attendant (technician não)
-- =========================
drop policy if exists "tenant_cash_registers" on public.cash_registers;
create policy "cash_registers select" on public.cash_registers
  for select to authenticated using (public.is_org_staff(org_id));
create policy "cash_registers insert" on public.cash_registers
  for insert to authenticated with check (public.is_org_staff(org_id));
create policy "cash_registers update" on public.cash_registers
  for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "cash_registers delete" on public.cash_registers
  for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_cash_movements" on public.cash_movements;
create policy "cash_movements select" on public.cash_movements
  for select to authenticated using (public.is_org_staff(org_id));
create policy "cash_movements insert" on public.cash_movements
  for insert to authenticated with check (public.is_org_staff(org_id));
create policy "cash_movements update" on public.cash_movements
  for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "cash_movements delete" on public.cash_movements
  for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_sales" on public.sales;
create policy "sales select" on public.sales for select to authenticated using (public.is_org_staff(org_id));
create policy "sales insert" on public.sales for insert to authenticated with check (public.is_org_staff(org_id));
create policy "sales update" on public.sales for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "sales delete" on public.sales for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_sale_items" on public.sale_items;
create policy "sale_items select" on public.sale_items for select to authenticated using (public.is_org_staff(org_id));
create policy "sale_items insert" on public.sale_items for insert to authenticated with check (public.is_org_staff(org_id));
create policy "sale_items update" on public.sale_items for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "sale_items delete" on public.sale_items for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_financial_accounts" on public.financial_accounts;
create policy "financial_accounts select" on public.financial_accounts for select to authenticated using (public.is_org_staff(org_id));
create policy "financial_accounts insert" on public.financial_accounts for insert to authenticated with check (public.is_org_staff(org_id));
create policy "financial_accounts update" on public.financial_accounts for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "financial_accounts delete" on public.financial_accounts for delete to authenticated using (public.is_org_staff(org_id));
