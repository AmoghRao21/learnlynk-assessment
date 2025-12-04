-- LearnLynk Tech Test - Task 2: RLS Policies on leads

alter table public.leads enable row level security;

-- SELECT policy on leads
--
-- Rules:
-- - Admins can see all leads under their tenant
-- - Counselors can see:
--     • leads they own (owner_id = user_id)
--     • leads owned by users who share any team with them
--
-- Assumes the existence of:
--   users(id, tenant_id, role)
--   teams(id, tenant_id)
--   user_teams(user_id, team_id)
--
-- JWT contains: user_id, tenant_id, role
create policy "leads_select_policy"
on public.leads
for select
using (
  -- Always restrict to tenant boundary
  tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
  and (
    -- Admins can see all leads in their tenant
    (auth.jwt() ->> 'role') = 'admin'

    or

    -- Counselors: own leads or leads owned by someone in their team(s)
    (
      (auth.jwt() ->> 'role') = 'counselor'
      and (
        -- Own leads
        owner_id = (auth.jwt() ->> 'user_id')::uuid

        or

        -- Leads whose owner is on any shared team
        exists (
          select 1
          from user_teams counselor_teams
          join user_teams owner_teams
            on counselor_teams.team_id = owner_teams.team_id
          where counselor_teams.user_id = (auth.jwt() ->> 'user_id')::uuid
            and owner_teams.user_id = public.leads.owner_id
        )
      )
    )
  )
);

-- INSERT policy on leads
--
-- Rules:
-- - Admins and counselors may insert leads
-- - But only with tenant_id equal to their own tenant
create policy "leads_insert_policy"
on public.leads
for insert
with check (
  -- Must be admin or counselor
  (auth.jwt() ->> 'role') in ('admin', 'counselor')
  -- Tenant-bound insert
  and tenant_id = (auth.jwt() ->> 'tenant_id')::uuid
);
