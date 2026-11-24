-- Dados fictícios para desenvolvimento. Nenhuma pessoa, empresa, placa ou documento real.
-- Senha dos usuários de teste: Oficina@123 (remover antes de publicar).

create extension if not exists pgcrypto;

do $$
declare
  v_org uuid := '00000000-0000-4000-8000-000000000001';
  v_owner uuid := '00000000-0000-4000-8000-000000000011';
  v_manager uuid := '00000000-0000-4000-8000-000000000012';
  v_client1 uuid := '00000000-0000-4000-8000-000000000021';
  v_client2 uuid := '00000000-0000-4000-8000-000000000022';
  v_vehicle1 uuid := '00000000-0000-4000-8000-000000000031';
  v_vehicle2 uuid := '00000000-0000-4000-8000-000000000032';
  v_order1 uuid := '00000000-0000-4000-8000-000000000041';
  v_order2 uuid := '00000000-0000-4000-8000-000000000042';
  v_situation uuid;
  v_location uuid;
  v_sector uuid;
  v_payment uuid;
begin
  insert into auth.users (id, email, encrypted_password, email_confirmed_at, aud, role, created_at, updated_at, raw_user_meta_data, raw_app_meta_data)
  values
    (v_owner, 'proprietario@example.invalid', crypt('Oficina@123', gen_salt('bf')), now(), 'authenticated', 'authenticated', now(), now(), '{"full_name":"Proprietário Exemplo"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb),
    (v_manager, 'gestor@example.invalid', crypt('Oficina@123', gen_salt('bf')), now(), 'authenticated', 'authenticated', now(), now(), '{"full_name":"Gestor Exemplo"}'::jsonb, '{"provider":"email","providers":["email"]}'::jsonb)
  on conflict (id) do nothing;

  insert into auth.identities (user_id, provider, provider_id, identity_data, created_at, updated_at)
  select id, 'email', email, jsonb_build_object('sub', id::text, 'email', email), now(), now()
    from auth.users where id in (v_owner, v_manager)
  on conflict (provider, provider_id) do nothing;

  insert into public.profiles (id, full_name, locale) values
    (v_owner, 'Proprietário Exemplo', 'pt-BR'),
    (v_manager, 'Gestor Exemplo', 'pt-BR')
  on conflict (id) do nothing;

  insert into public.organizations (id, name, email, phone, document, slug, plan, trial_ends_at)
  values (v_org, 'Oficina Horizonte (exemplo)', 'contato@example.invalid', '11398888888', '00000000000191', 'oficina-horizonte-exemplo', 'trial', now() + interval '14 days')
  on conflict (id) do nothing;

  insert into public.organization_members (org_id, user_id, role) values
    (v_org, v_owner, 'owner'),
    (v_org, v_manager, 'manager')
  on conflict (org_id, user_id) do nothing;

  insert into public.setting_options (org_id, domain, name, position) values
    (v_org, 'situation', 'Aguardando peças', 1),
    (v_org, 'situation', 'Em execução', 2),
    (v_org, 'location', 'Bancada 1', 1),
    (v_org, 'location', 'Bancada 2', 2),
    (v_org, 'sector', 'Mecânica', 1),
    (v_org, 'sector', 'Elétrica', 2),
    (v_org, 'payment_method', 'PIX', 1),
    (v_org, 'payment_method', 'Cartão', 2)
  on conflict (org_id, domain, name) do nothing;

  select id into v_situation from public.setting_options where org_id = v_org and domain = 'situation' limit 1;
  select id into v_location from public.setting_options where org_id = v_org and domain = 'location' limit 1;
  select id into v_sector from public.setting_options where org_id = v_org and domain = 'sector' limit 1;
  select id into v_payment from public.setting_options where org_id = v_org and domain = 'payment_method' limit 1;

  insert into public.clients (id, org_id, person_type, status, name, trade_name, cpf, email, postal_code, address, address_number, neighborhood, city, state)
  values
    (v_client1, v_org, 'physical', 'active', 'Marina Exemplo', null, '11144477735', 'marina@example.invalid', '01310100', 'Avenida Exemplo', '120', 'Centro', 'São Paulo', 'SP'),
    (v_client2, v_org, 'legal', 'active', 'Transportadora Exemplo Ltda', 'Exemplo Transportes', null, 'contato@example.invalid', '20040002', 'Rua de Teste', '45', 'Centro', 'Rio de Janeiro', 'RJ')
  on conflict (id) do nothing;

  insert into public.client_contacts (org_id, client_id, kind, value, position) values
    (v_org, v_client1, 'mobile', '11988887777', 1),
    (v_org, v_client2, 'phone', '2133334444', 1)
  on conflict do nothing;

  insert into public.vehicles (id, org_id, client_id, plate, brand, model, year_manufacture, year_model, fuel, color)
  values
    (v_vehicle1, v_org, v_client1, 'ABC1D23', 'Fiat', 'Uno', 2019, 2020, 'flex', 'Branco'),
    (v_vehicle2, v_org, v_client2, 'XYZ9E88', 'Mercedes-Benz', 'Sprinter', 2021, 2022, 'diesel', 'Prata')
  on conflict (id) do nothing;

  insert into public.service_orders (id, org_id, number, client_id, vehicle_id, responsible_id, situation_id, location_id, status, odometer_km, entry_at, forecast_at, internal_notes, customer_description)
  values
    (v_order1, v_org, 402, v_client1, v_vehicle1, (select id from public.organization_members where org_id = v_org and role = 'manager' limit 1), v_situation, v_location, 'in_progress', 48200, now() - interval '2 days', now() + interval '2 days', 'Aguardando filtro.', 'Revisão completa e troca de filtros.'),
    (v_order2, v_org, 403, v_client2, v_vehicle2, null, null, null, 'delivered', 91200, now() - interval '10 days', now() - interval '8 days', null, 'Troca de pastilhas.')
  on conflict (id) do nothing;

  insert into public.budget_items (org_id, service_order_id, source_type, description, quantity, unit_cents, total_cents, employee_id, sector_id, approval, position)
  values
    (v_org, v_order1, 'manual', 'Troca de óleo e filtro', 2, 12000, 24000, (select id from public.organization_members where org_id = v_org limit 1), v_sector, 'approved', 1),
    (v_org, v_order1, 'manual', 'Alinhamento', 1, 9000, 9000, null, null, 'pending', 2),
    (v_org, v_order2, 'manual', 'Pastilhas dianteiras', 1, 28000, 28000, null, null, 'approved', 1)
  on conflict do nothing;

  insert into public.part_requests (org_id, service_order_id, description, quantity, supplier, expected_at)
  values (v_org, v_order1, 'Filtro de óleo', 1, 'Fornecedor Exemplo', now() + interval '1 day')
  on conflict do nothing;

  insert into public.service_catalog (org_id, name, code, description, price_cents) values
    (v_org, 'Revisão básica', 'SRV-001', 'Checagem geral e troca de óleo.', 25000)
  on conflict (org_id, code) do nothing;

  insert into public.products (org_id, name, code, description, sale_cents, stock_qty) values
    (v_org, 'Filtro de óleo', 'PRD-001', 'Filtro compatível com linha leve.', 6500, 12)
  on conflict (org_id, code) do nothing;

  insert into public.appointments (org_id, responsible_id, alert_channel, starts_at, ends_at, short_description, plate)
  values (v_org, (select id from public.organization_members where org_id = v_org limit 1), 'email', now() + interval '1 day', now() + interval '2 days', 'Retorno para revisão', 'ABC1D23')
  on conflict do nothing;

  insert into public.financial_accounts (org_id, kind, description, amount_cents, due_at)
  values
    (v_org, 'receivable', 'Ordem 402', 33000, now() + interval '3 days'),
    (v_org, 'payable', 'Fornecedor Exemplo', 6500, now() + interval '5 days')
  on conflict do nothing;

  insert into public.payment_negotiations (org_id, service_order_id, payment_method_id, total_cents, discount_pct, amount_due_cents, installments)
  values (v_org, v_order1, v_payment, 33000, 0, 33000, 1)
  on conflict do nothing;
end $$;
