-- 0015_granular_tenant_policies.sql
-- Fase 2: Policies granulares por papel/atribuicao para tabelas restantes.
-- Remove policies tenant_* genericas e aplica controle por papel + atribuicao.

-- ============================================================
-- Helpers ja existentes (0014): is_org_member, is_org_manager, is_org_staff
-- Novo helper para tecnico atribuido a OS
-- ============================================================

create or replace function public.is_order_assignee(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.service_orders so
    join public.organization_members om on om.id = so.responsible_id
    where so.id = p_order_id
      and om.user_id = auth.uid()
      and om.active
  );
$$;

revoke all on function public.is_order_assignee(uuid) from public, anon;
grant execute on function public.is_order_assignee(uuid) to authenticated;

-- Helper para verificar se usuario e staff OU assignee da OS
create or replace function public.is_staff_or_assignee(p_org_id uuid, p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_org_staff(p_org_id) or public.is_order_assignee(p_order_id);
$$;

revoke all on function public.is_staff_or_assignee(uuid, uuid) from public, anon;
grant execute on function public.is_staff_or_assignee(uuid, uuid) to authenticated;

-- Helper para checklist_answers: verifica se usuario e staff OU assignee da OS do run
create or replace function public.is_staff_or_assignee_of_run(p_org_id uuid, p_run_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_org_staff(p_org_id) or exists (
    select 1 from public.checklist_runs cr
    join public.service_orders so on so.id = cr.service_order_id
    where cr.id = p_run_id
      and public.is_order_assignee(so.id)
  );
$$;

revoke all on function public.is_staff_or_assignee_of_run(uuid, uuid) from public, anon;
grant execute on function public.is_staff_or_assignee_of_run(uuid, uuid) to authenticated;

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
-- clients, vehicles, suppliers: write apenas staff (owner/manager/attendant)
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

-- ============================================================
-- service_order_events, service_order_time_logs: staff write
-- ============================================================

drop policy if exists "tenant_service_order_events" on public.service_order_events;
create policy "service_order_events select member" on public.service_order_events for select to authenticated using (public.is_org_member(org_id));
create policy "service_order_events insert staff" on public.service_order_events for insert to authenticated with check (public.is_org_staff(org_id));
create policy "service_order_events update staff" on public.service_order_events for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "service_order_events delete staff" on public.service_order_events for delete to authenticated using (public.is_org_staff(org_id)).

drop policy if exists "tenant_service_order_time_logs" on public.service_order_time_logs;
create policy "service_order_time_logs select member" on public.service_order_time_logs for select to authenticated using (public.is_org_member(org_id));
create policy "service_order_time_logs insert staff" on public.service_order_time_logs for insert to authenticated with check (public.is_org_staff(org_id));
create policy "service_order_time_logs update staff" on public.service_order_time_logs for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "service_order_time_logs delete staff" on public.service_order_time_logs for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- message_templates: staff write
-- ============================================================

drop policy if exists "tenant_message_templates" on public.message_templates;
create policy "message_templates select member" on public.message_templates for select to authenticated using (public.is_org_member(org_id));
create policy "message_templates insert staff" on public.message_templates for insert to authenticated with check (public.is_org_staff(org_id));
create policy "message_templates update staff" on public.message_templates for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "message_templates delete staff" on public.message_templates for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- kanban_stages: staff write
-- ============================================================

drop policy if exists "tenant_kanban_stages" on public.kanban_stages;
create policy "kanban_stages select member" on public.kanban_stages for select to authenticated using (public.is_org_member(org_id));
create policy "kanban_stages insert staff" on public.kanban_stages for insert to authenticated with check (public.is_org_staff(org_id));
create policy "kanban_stages update staff" on public.kanban_stages for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "kanban_stages delete staff" on public.kanban_stages for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- payment_negotiations, payment_installments: staff write
-- ============================================================

drop policy if exists "tenant_payment_negotiations" on public.payment_negotiations;
create policy "payment_negotiations select member" on public.payment_negotiations for select to authenticated using (public.is_org_member(org_id));
create policy "payment_negotiations insert staff" on public.payment_negotiations for insert to authenticated with check (public.is_org_staff(org_id));
create policy "payment_negotiations update staff" on public.payment_negotiations for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "payment_negotiations delete staff" on public.payment_negotiations for delete to authenticated using (public.is_org_staff(org_id)).

drop policy if exists "tenant_payment_installments" on public.payment_installments;
create policy "payment_installments select member" on public.payment_installments for select to authenticated using (public.is_org_member(org_id));
create policy "payment_installments insert staff" on public.payment_installments for insert to authenticated with check (public.is_org_staff(org_id));
create policy "payment_installments update staff" on public.payment_installments for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "payment_installments delete staff" on public.payment_installments for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- client_contacts: segue clients
-- ============================================================

drop policy if exists "tenant_client_contacts" on public.client_contacts;
create policy "client_contacts select member" on public.client_contacts for select to authenticated using (public.is_org_member(org_id));
create policy "client_contacts insert staff" on public.client_contacts for insert to authenticated with check (public.is_org_staff(org_id));
create policy "client_contacts update staff" on public.client_contacts for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "client_contacts delete staff" on public.client_contacts for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- service_order_events, service_order_time_logs: staff write
-- ============================================================

drop policy if exists "tenant_service_order_events" on public.service_order_events;
create policy "service_order_events select member" on public.service_order_events for select to authenticated using (public.is_org_member(org_id));
create policy "service_order_events insert staff" on public.service_order_events for insert to authenticated with check (public.is_org_staff(org_id));
create policy "service_order_events update staff" on public.service_order_events for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "service_order_events delete staff" on public.service_order_events for delete to authenticated using (public.is_org_staff(org_id)).

drop policy if exists "tenant_service_order_time_logs" on public.service_order_time_logs;
create policy "service_order_time_logs select member" on public.service_order_time_logs for select to authenticated using (public.is_org_member(org_id));
create policy "service_order_time_logs insert staff" on public.service_order_time_logs for insert to authenticated with check (public.is_org_staff(org_id));
create policy "service_order_time_logs update staff" on public.service_order_time_logs for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "service_order_time_logs delete staff" on public.service_order_time_logs for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- message_templates: staff write
-- ============================================================

drop policy if exists "tenant_message_templates" on public.message_templates;
create policy "message_templates select member" on public.message_templates for select to authenticated using (public.is_org_member(org_id));
create policy "message_templates insert staff" on public.message_templates for insert to authenticated with check (public.is_org_staff(org_id));
create policy "message_templates update staff" on public.message_templates for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "message_templates delete staff" on public.message_templates for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- kanban_stages: staff write
-- ============================================================

drop policy if exists "tenant_kanban_stages" on public.kanban_stages;
create policy "kanban_stages select member" on public.kanban_stages for select to authenticated using (public.is_org_member(org_id));
create policy "kanban_stages insert staff" on public.kanban_stages for insert to authenticated with check (public.is_org_staff(org_id));
create policy "kanban_stages update staff" on public.kanban_stages for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "kanban_stages delete staff" on public.kanban_stages for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- payment_negotiations, payment_installments: staff write
-- ============================================================

drop policy if exists "tenant_payment_negotiations" on public.payment_negotiations;
create policy "payment_negotiations select member" on public.payment_negotiations for select to authenticated using (public.is_org_member(org_id));
create policy "payment_negotiations insert staff" on public.payment_negotiations for insert to authenticated with check (public.is_org_staff(org_id));
create policy "payment_negotiations update staff" on public.payment_negotiations for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "payment_negotiations delete staff" on public.payment_negotiations for delete to authenticated using (public.is_org_staff(org_id)).

drop policy if exists "tenant_payment_installments" on public.payment_installments;
create policy "payment_installments select member" on public.payment_installments for select to authenticated using (public.is_org_member(org_id));
create policy "payment_installments insert staff" on public.payment_installments for insert to authenticated with check (public.is_org_staff(org_id));
create policy "payment_installments update staff" on public.payment_installments for update to authenticated using (public.is_org_staff(org_id)) with check (public.is_org_staff(org_id));
create policy "payment_installments delete staff" on public.payment_installments for delete to authenticated using (public.is_org_staff(org_id)).

-- ============================================================
-- Grants para os novos helpers
-- ============================================================

grant execute on function public.is_order_assignee(uuid) to authenticated, service_role;
grant execute on function public.is_staff_or_assignee(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_staff_or_assignee_of_run(uuid, uuid) to authenticated, service_role;