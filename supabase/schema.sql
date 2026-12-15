-- League Wrapped database setup.
-- Paste into Supabase: SQL Editor -> New query -> Run.
-- Anyone can view a season (via its link); only the account that uploaded it can change it.

create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  league_name text not null,
  season_name text not null,
  fingerprint text not null,
  data jsonb not null,
  tags jsonb not null default '{"genders": {}, "couples": [], "merges": {}}'::jsonb,
  popularity jsonb,
  created_at timestamptz not null default now()
);

create index if not exists seasons_owner_idx on public.seasons (owner_id);

alter table public.seasons enable row level security;

drop policy if exists "Anyone can view seasons" on public.seasons;
create policy "Anyone can view seasons" on public.seasons
  for select using (true);

drop policy if exists "Owners can add seasons" on public.seasons;
create policy "Owners can add seasons" on public.seasons
  for insert to authenticated with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can change their seasons" on public.seasons;
create policy "Owners can change their seasons" on public.seasons
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Owners can delete their seasons" on public.seasons;
create policy "Owners can delete their seasons" on public.seasons
  for delete to authenticated using ((select auth.uid()) = owner_id);

-- Feedback from signed-in users. Anyone signed in can send it; only you can read it (in the Supabase dashboard).
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  email text,
  message text not null check (char_length(message) between 1 and 5000),
  page text,
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

drop policy if exists "Signed-in users can send feedback" on public.feedback;
create policy "Signed-in users can send feedback" on public.feedback
  for insert to authenticated with check ((select auth.uid()) = user_id);
