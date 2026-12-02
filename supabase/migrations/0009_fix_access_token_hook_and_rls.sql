-- Correções aplicadas manualmente no ambiente Supabase durante debug:
-- 1) custom_access_token_hook precisa de SECURITY DEFINER para ler organization_members sob RLS.
-- 2) is_org_member precisa de SECURITY DEFINER para evitar recursão de RLS em organization_members.

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_claims jsonb;
  v_org_id uuid;
  v_role text;
begin
  v_claims := coalesce(event -> 'claims', '{}'::jsonb);
  select m.org_id, m.role into v_org_id, v_role
    from public.organization_members m
   where m.user_id = (event ->> 'user_id')::uuid
     and m.active
   order by m.created_at
   limit 1;
  if v_org_id is not null then
    v_claims := jsonb_set(v_claims, '{org_id}', to_jsonb(v_org_id::text));
    v_claims := jsonb_set(v_claims, '{org_role}', to_jsonb(v_role));
  end if;
  return jsonb_set(event, '{claims}', v_claims);
end;
$$;

revoke all on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;

create or replace function public.is_org_member(p_org_id uuid)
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
  );
$$;

revoke all on function public.is_org_member(uuid) from public;
grant execute on function public.is_org_member(uuid) to authenticated;
