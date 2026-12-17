-- Backfill trial_ends_at para organizações trial existentes
-- Define trial_ends_at = created_at + 14 dias para orgs com plan_status = 'trial' e trial_ends_at null

update public.organizations
set trial_ends_at = created_at + interval '14 days'
where plan_status = 'trial'
  and trial_ends_at is null;

-- Verificar resultado
select id, name, plan_status, trial_ends_at, created_at
from public.organizations
where plan_status = 'trial';