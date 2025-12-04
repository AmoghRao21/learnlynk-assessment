-- LearnLynk Tech Test - Task 1: Schema
-- Leads, applications, tasks schema for Supabase Postgres.

create extension if not exists "pgcrypto";

-- Helper tables required for RLS
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  role text not null
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null
);

create table if not exists public.user_teams (
  user_id uuid not null references public.users(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  primary key (user_id, team_id)
);

-- Leads table
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  owner_id uuid not null,
  email text,
  phone text,
  full_name text,
  stage text not null default 'new',
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for typical lead queries
create index if not exists idx_leads_tenant_id   on public.leads (tenant_id);
create index if not exists idx_leads_owner_id    on public.leads (owner_id);
create index if not exists idx_leads_stage       on public.leads (stage);
create index if not exists idx_leads_created_at  on public.leads (created_at);

-- Applications table
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  lead_id uuid not null references public.leads(id) on delete cascade,
  program_id uuid,
  intake_id uuid,
  stage text not null default 'inquiry',
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for typical application queries
create index if not exists idx_applications_tenant_id on public.applications (tenant_id);
create index if not exists idx_applications_lead_id   on public.applications (lead_id);
create index if not exists idx_applications_stage     on public.applications (stage);

-- Tasks table
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  application_id uuid not null references public.applications(id) on delete cascade,
  title text,
  type text not null,
  status text not null default 'open',
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- task.type should only allow: call, email, review
  constraint tasks_type_check
    check (type in ('call', 'email', 'review')),

  -- tasks.due_at >= tasks.created_at
  constraint tasks_due_at_check
    check (due_at >= created_at)
);

-- Indexes for typical task queries
create index if not exists idx_tasks_tenant_id on public.tasks (tenant_id);
create index if not exists idx_tasks_due_at    on public.tasks (due_at);
create index if not exists idx_tasks_status    on public.tasks (status);


-- updated_at maintenance trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_leads_set_updated_at
before update on public.leads
for each row execute function public.set_updated_at();

create trigger trg_applications_set_updated_at
before update on public.applications
for each row execute function public.set_updated_at();

create trigger trg_tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();
