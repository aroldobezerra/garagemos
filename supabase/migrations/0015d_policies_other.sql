-- 0015d_policies_other.sql
-- Policies para tabelas restantes (appointments, notifications, simple_budgets, etc.)

-- ============================================================
-- appointments, notifications: write apenas staff
-- ============================================================

drop policy if exists "tenant_appointments" on public.appointments;
create policy "appointments select member" on public.appointments for select to authenticated using (public.is_org_member(org_id));
create policy "appointments insert staff" on public.appointments for insert to authenticated with check (public.is_org_staff(org_id));
create policy "appointments update staff" on public.appointments for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "appointments delete staff" on public.appointments for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_notifications" on public.notifications;
create policy "notifications select member" on public.notifications for select to authenticated using (public.is_org_member(org_id));
create policy "notifications insert staff" on public.notifications for insert to authenticated with check (public.is_org_staff(org_id));
create policy "notifications update staff" on public.notifications for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "notifications delete staff" on public.notifications for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- simple_budgets / simple_budget_items: write apenas staff
-- ============================================================

drop policy if exists "tenant_simple_budgets" on public.simple_budgets;
create policy "simple_budgets select member" on public.simple_budgets for select to authenticated using (public.is_org_member(org_id));
create policy "simple_budgets insert staff" on public.simple_budgets for insert to authenticated with check (public.is_org_staff(org_id));
create policy "simple_budgets update staff" on public.simple_budgets for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "simple_budgets delete staff" on public.simple_budgets for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_simple_budget_items" on public.simple_budget_items;
create policy "simple_budget_items select member" on public.simple_budget_items for select to authenticated using (public.is_org_member(org_id));
create policy "simple_budget_items insert staff" on public.simple_budget_items for insert to authenticated with check (public.is_org_staff(org_id));
create policy "simple_budget_items update staff" on public.simple_budget_items for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "simple_budget_items delete staff" on public.simple_budget_items for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- client_contacts: segue clients
-- ============================================================

drop policy if exists "tenant_client_contacts" on public.client_contacts;
create policy "client_contacts select member" on public.client_contacts for select to authenticated using (public.is_org_member(org_id));
create policy "client_contacts insert staff" on public.client_contacts for insert to authenticated with check (public.is_org_staff(org_id));
create policy "client_contacts update staff" on public.client_contacts for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "client_contacts delete staff" on public.client_contacts for delete to authenticated using (public.is_org_staff(org_id));