-- 0015b_policies_core.sql
-- Policies granulares para tabelas principais (service_orders, budget_items, etc.)

-- ============================================================
-- service_orders: tecnico so ve/edita OS atribuida
-- ============================================================

drop policy if exists "tenant_service_orders" on public.service_orders;

create policy "service_orders select member"
  on public.service_orders for select to authenticated
  using (public.is_org_member(org_id));

create policy "service_orders insert staff"
  on public.service_orders for insert to authenticated
  with check (public.is_org_staff(org_id));

create policy "service_orders update staff_or_assignee"
  on public.service_orders for update to authenticated
  using (public.is_staff_or_assignee(org_id, id))
  with check (public.is_staff_or_assignee(org_id, id));

create policy "service_orders delete staff"
  on public.service_orders for delete to authenticated
  using (public.is_org_staff(org_id));

-- ============================================================
-- budget_items: segue regra da OS pai
-- ============================================================

drop policy if exists "tenant_budget_items" on public.budget_items;

create policy "budget_items select member"
  on public.budget_items for select to authenticated
  using (public.is_org_member(org_id));

create policy "budget_items insert staff"
  on public.budget_items for insert to authenticated
  with check (public.is_org_staff(org_id));

create policy "budget_items update staff_or_assignee"
  on public.budget_items for update to authenticated
  using (
    public.is_org_staff(org_id) or
    exists (
      select 1 from public.service_orders so
      where so.id = service_order_id and public.is_order_assignee(so.id)
    )
  )
  with check (
    public.is_org_staff(org_id) or
    exists (
      select 1 from public.service_orders so
      where so.id = service_order_id and public.is_order_assignee(so.id)
    )
  );

create policy "budget_items delete staff"
  on public.budget_items for delete to authenticated
  using (public.is_org_staff(org_id));

-- ============================================================
-- clients, vehicles, suppliers: write apenas staff
-- ============================================================

drop policy if exists "tenant_clients" on public.clients;
create policy "clients select member" on public.clients for select to authenticated using (public.is_org_member(org_id));
create policy "clients insert staff" on public.clients for insert to authenticated with check (public.is_org_staff(org_id));
create policy "clients update staff" on public.clients for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "clients delete staff" on public.clients for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_vehicles" on public.vehicles;
create policy "vehicles select member" on public.vehicles for select to authenticated using (public.is_org_member(org_id));
create policy "vehicles insert staff" on public.vehicles for insert to authenticated with check (public.is_org_staff(org_id));
create policy "vehicles update staff" on public.vehicles for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "vehicles delete staff" on public.vehicles for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_suppliers" on public.suppliers;
create policy "suppliers select member" on public.suppliers for select to authenticated using (public.is_org_member(org_id));
create policy "suppliers insert staff" on public.suppliers for insert to authenticated with check (public.is_org_staff(org_id));
create policy "suppliers update staff" on public.suppliers for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "suppliers delete staff" on public.suppliers for delete to authenticated using (public.is_org_staff(org_id));