-- Ejecutar en el SQL editor de un proyecto Supabase propio, antes de activar cloud-config.js.
-- No contiene credenciales ni información personal de prueba.
begin;
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  details jsonb not null default '{}'::jsonb
);
create table if not exists public.visits (
  id uuid primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists visits_owner_idx on public.visits(owner);
alter table public.profiles enable row level security;
alter table public.visits enable row level security;
revoke all on public.profiles, public.visits from anon;
grant select, insert, update, delete on public.profiles, public.visits to authenticated;
drop policy if exists own_profile on public.profiles;
create policy own_profile on public.profiles for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists own_visit on public.visits;
create policy own_visit on public.visits for all to authenticated using (auth.uid() = owner) with check (auth.uid() = owner and data->>'owner' = owner::text and data->>'id' = id::text);
commit;
