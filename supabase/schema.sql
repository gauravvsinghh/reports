-- =============================================
-- Reports Hub - Supabase Schema
-- Run this in Supabase Dashboard → SQL Editor
-- =============================================

-- Clients table
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  notes text default '',
  created_at timestamptz default now(),
  created_by uuid references auth.users(id) on delete set null
);

-- Reports table (belongs to a client)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  name text not null,
  type text not null check (type in ('meta', 'google', 'ga4', 'custom')),
  url text not null,
  created_at timestamptz default now(),
  created_by uuid references auth.users(id) on delete set null
);

-- Index for fast client → reports lookup
create index if not exists idx_reports_client_id on public.reports(client_id);

-- =============================================
-- Row Level Security
-- Any authenticated user can read/write everything.
-- (Your whole ops team has equal access.)
-- =============================================

alter table public.clients enable row level security;
alter table public.reports enable row level security;

-- Clients policies
drop policy if exists "Authenticated users can view clients" on public.clients;
create policy "Authenticated users can view clients"
  on public.clients for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can insert clients" on public.clients;
create policy "Authenticated users can insert clients"
  on public.clients for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can update clients" on public.clients;
create policy "Authenticated users can update clients"
  on public.clients for update
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can delete clients" on public.clients;
create policy "Authenticated users can delete clients"
  on public.clients for delete
  using (auth.role() = 'authenticated');

-- Reports policies
drop policy if exists "Authenticated users can view reports" on public.reports;
create policy "Authenticated users can view reports"
  on public.reports for select
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can insert reports" on public.reports;
create policy "Authenticated users can insert reports"
  on public.reports for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can update reports" on public.reports;
create policy "Authenticated users can update reports"
  on public.reports for update
  using (auth.role() = 'authenticated');

drop policy if exists "Authenticated users can delete reports" on public.reports;
create policy "Authenticated users can delete reports"
  on public.reports for delete
  using (auth.role() = 'authenticated');
