-- 0015e_policies_final.sql
-- Demais policies e grants

-- ============================================================
-- service_order_events, service_order_time_logs: staff write
-- ============================================================

drop policy if exists "tenant_service_order_events" on public.service_order_events;
create policy "service_order_events select member" on public.service_order_events for select to authenticated using (public.is_org_member(org_id));
create policy "service_order_events insert staff" on public.service_order_events for insert to authenticated with check (public.is_org_staff(org_id));
create policy "service_order_events update staff" on public.service_order_events for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "service_order_events delete staff" on public.service_order_events for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_service_order_time_logs" on public.service_order_time_logs;
create policy "service_order_time_logs select member" on public.service_order_time_logs for select to authenticated using (public.is_org_member(org_id));
create policy "service_order_time_logs insert staff" on public.service_order_time_logs for insert to authenticated with check (public.is_org_staff(org_id));
create policy "service_order_time_logs update staff" on public.service_order_time_logs for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "service_order_time_logs delete staff" on public.service_order_time_logs for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- message_templates: staff write
-- ============================================================

drop policy if exists "tenant_message_templates" on public.message_templates;
create policy "message_templates select member" on public.message_templates for select to authenticated using (public.is_org_member(org_id));
create policy "message_templates insert staff" on public.message_templates for insert to authenticated with check (public.is_org_staff(org_id));
create policy "message_templates update staff" on public.message_templates for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "message_templates delete staff" on public.message_templates for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- kanban_stages: staff write
-- ============================================================

drop policy if exists "tenant_kanban_stages" on public.kanban_stages;
create policy "kanban_stages select member" on public.kanban_stages for select to authenticated using (public.is_org_member(org_id));
create policy "kanban_stages insert staff" on public.kanban_stages for insert to authenticated with check (public.is_org_staff(org_id));
create policy "kanban_stages update staff" on public.kanban_stages for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "kanban_stages delete staff" on public.kanban_stages for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- payment_negotiations, payment_installments: staff write
-- ============================================================

drop policy if exists "tenant_payment_negotiations" on public.payment_negotiations;
create policy "payment_negotiations select member" on public.payment_negotiations for select to authenticated using (public.is_org_member(org_id));
create policy "payment_negotiations insert staff" on public.payment_negotiations for insert to authenticated with check (public.is_org_staff(org_id));
create policy "payment_negotiations update staff" on public.payment_negotiations for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "payment_negotiations delete staff" on public.payment_negotiations for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_payment_installments" on public.payment_installments;
create policy "payment_installments select member" on public.payment_installments for select to authenticated using (public.is_org_member(org_id));
create policy "payment_installments insert staff" on public.payment_installments for insert to authenticated with check (public.is_org_staff(org_id));
create policy "payment_installments update staff" on public.payment_installments for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "payment_installments delete staff" on public.payment_installments for delete to authenticated using (public.is_org_staff(org_id));