-- 0015f_grants.sql
-- Grants para os novos helpers

grant execute on function public.is_order_assignee(uuid) to authenticated, service_role;
grant execute on function public.is_staff_or_assignee(uuid, uuid) to authenticated, service_role;
grant execute on function public.is_staff_or_assignee_of_run(uuid, uuid) to authenticated, service_role;