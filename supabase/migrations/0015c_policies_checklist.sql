-- 0015c_policies_checklist.sql
-- Policies para checklist, photos, part_requests

-- ============================================================
-- checklist_templates, checklist_items: staff write
-- ============================================================

drop policy if exists "tenant_checklist_templates" on public.checklist_templates;
create policy "checklist_templates select member" on public.checklist_templates for select to authenticated using (public.is_org_member(org_id));
create policy "checklist_templates insert staff" on public.checklist_templates for insert to authenticated with check (public.is_org_staff(org_id));
create policy "checklist_templates update staff" on public.checklist_templates for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "checklist_templates delete staff" on public.checklist_templates for delete to authenticated using (public.is_org_staff(org_id));

drop policy if exists "tenant_checklist_items" on public.checklist_items;
create policy "checklist_items select member" on public.checklist_items for select to authenticated using (public.is_org_member(org_id));
create policy "checklist_items insert staff" on public.checklist_items for insert to authenticated with check (public.is_org_staff(org_id));
create policy "checklist_items update staff" on public.checklist_items for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "checklist_items delete staff" on public.checklist_items for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- checklist_runs: staff write; assignee pode update
-- ============================================================

drop policy if exists "tenant_checklist_runs" on public.checklist_runs;

create policy "checklist_runs select member" on public.checklist_runs for select to authenticated using (public.is_org_member(org_id));
create policy "checklist_runs insert staff" on public.checklist_runs for insert to authenticated with check (public.is_org_staff(org_id));
create policy "checklist_runs update staff_or_assignee" on public.checklist_runs for update to authenticated
  using (public.is_org_staff(org_id) or public.is_order_assignee(service_order_id))
  with check (public.is_org_staff(org_id) or public.is_order_assignee(service_order_id));
create policy "checklist_runs delete staff" on public.checklist_runs for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- checklist_answers: segue regra da OS pai via checklist_runs
-- ============================================================

drop policy if exists "tenant_checklist_answers" on public.checklist_answers;

create policy "checklist_answers select member" on public.checklist_answers for select to authenticated using (public.is_org_member(org_id));
create policy "checklist_answers insert staff" on public.checklist_answers for insert to authenticated with check (public.is_org_staff(org_id));
create policy "checklist_answers update staff_or_assignee" on public.checklist_answers for update to authenticated
  using (public.is_org_staff(org_id) or public.is_staff_or_assignee_of_run(org_id, run_id))
  with check (public.is_org_staff(org_id) or public.is_staff_or_assignee_of_run(org_id, run_id));
create policy "checklist_answers delete staff" on public.checklist_answers for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- photos: segue regra da OS pai
-- ============================================================

drop policy if exists "tenant_photos" on public.photos;

create policy "photos select member" on public.photos for select to authenticated using (public.is_org_member(org_id));
create policy "photos insert staff" on public.photos for insert to authenticated with check (public.is_org_staff(org_id));
create policy "photos update staff_or_assignee" on public.photos for update to authenticated
  using (public.is_org_staff(org_id) or public.is_order_assignee(service_order_id))
  with check (public.is_org_staff(org_id) or public.is_order_assignee(service_order_id));
create policy "photos delete staff" on public.photos for delete to authenticated using (public.is_org_staff(org_id));

-- ============================================================
-- part_requests: segue regra da OS pai
-- ============================================================

drop policy if exists "tenant_part_requests" on public.part_requests;

create policy "part_requests select member" on public.part_requests for select to authenticated using (public.is_org_member(org_id));
create policy "part_requests insert staff" on public.part_requests for insert to authenticated with check (public.is_org_staff(org_id));
create policy "part_requests update staff_or_assignee" on public.part_requests for update to authenticated
  using (public.is_org_staff(org_id) or public.is_order_assignee(service_order_id))
  with check (public.is_org_staff(org_id) or public.is_order_assignee(service_order_id));
create policy "part_requests delete staff" on public.part_requests for delete to authenticated using (public.is_org_staff(org_id));