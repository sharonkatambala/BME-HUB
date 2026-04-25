-- BME HUB — extend profiles for community features
-- Idempotent: safe to re-run.

alter table public.profiles
  add column if not exists university text,
  add column if not exists bio text,
  add column if not exists year_of_study text,
  add column if not exists specialization text,
  add column if not exists avatar_url text,
  add column if not exists links jsonb not null default '{}'::jsonb;

-- Backfill university for existing rows so we can later enforce NOT NULL
update public.profiles
   set university = coalesce(nullif(trim(university), ''), 'Unknown')
 where university is null or trim(university) = '';

-- Profiles are public-readable in BME HUB (community needs to render names/avatars).
-- Email and links remain owner-readable via the existing select_own policy below.
do $$
begin
  if exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'profiles'
       and policyname = 'profiles_select_public'
  ) then
    drop policy "profiles_select_public" on public.profiles;
  end if;
end $$;

create policy "profiles_select_public"
  on public.profiles
  for select
  using (true);

-- Follow graph (drives "For you" feed and notification fan-out)
create table if not exists public.follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  followee_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create index if not exists follows_followee_idx on public.follows (followee_id);

alter table public.follows enable row level security;

do $$
begin
  if exists (select 1 from pg_policies where schemaname='public' and tablename='follows' and policyname='follows_select_public') then
    drop policy "follows_select_public" on public.follows;
  end if;
  if exists (select 1 from pg_policies where schemaname='public' and tablename='follows' and policyname='follows_insert_own') then
    drop policy "follows_insert_own" on public.follows;
  end if;
  if exists (select 1 from pg_policies where schemaname='public' and tablename='follows' and policyname='follows_delete_own') then
    drop policy "follows_delete_own" on public.follows;
  end if;
end $$;

create policy "follows_select_public" on public.follows for select using (true);
create policy "follows_insert_own"    on public.follows for insert with check (auth.uid() = follower_id);
create policy "follows_delete_own"    on public.follows for delete using (auth.uid() = follower_id);
