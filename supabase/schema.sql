-- ==========================================
-- SUPABASE POSTGRESQL SCHEMA FOR METABOLIC TECH
-- Run this in your Supabase SQL Editor
-- ==========================================

create table if not exists public.users (
  uid uuid references auth.users on delete cascade primary key,
  email text not null,
  display_name text,
  photo_url text,
  is_admin boolean default false,
  onboarded boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  metabolic_profile jsonb
);

create table if not exists public.nutrition_logs (
  id uuid default gen_random_uuid() primary key,
  uid uuid references auth.users on delete cascade not null,
  timestamp timestamp with time zone not null,
  standardized_food_item text not null,
  serving_mass_grams numeric default 0,
  energy_kilocalories numeric default 0,
  protein_grams numeric default 0,
  carbohydrate_grams numeric default 0,
  lipid_fats_grams numeric default 0,
  sodium_mg numeric default 0,
  potassium_mg numeric default 0,
  dietary_fiber_g numeric default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.hydration_logs (
  id uuid default gen_random_uuid() primary key,
  uid uuid references auth.users on delete cascade not null,
  timestamp timestamp with time zone not null,
  volume_ml numeric default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.weight_logs (
  id uuid default gen_random_uuid() primary key,
  uid uuid references auth.users on delete cascade not null,
  date date not null,
  weight_kg numeric default 0,
  timestamp timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (uid, date)
);

create table if not exists public.issues (
  id uuid default gen_random_uuid() primary key,
  uid uuid references auth.users on delete cascade not null,
  name text,
  email text,
  category text default 'Other',
  severity text default 'Low',
  title text not null,
  description text,
  status text default 'New' check (status in ('New', 'Investigating', 'Resolved')),
  admin_notes text default '',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.users enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.hydration_logs enable row level security;
alter table public.weight_logs enable row level security;
alter table public.issues enable row level security;

-- Helper function (SECURITY DEFINER avoids infinite recursion in public.users policies)
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where uid = auth.uid() and is_admin = true
  );
$$;

-- Users policies (prevent self-escalation of is_admin)
drop policy if exists "Users read own profile" on public.users;
create policy "Users read own profile"
  on public.users for select
  using (auth.uid() = uid or public.is_admin());

drop policy if exists "Users insert own profile" on public.users;
create policy "Users insert own profile"
  on public.users for insert
  with check (
    public.is_admin() or
    (auth.uid() = uid and coalesce(is_admin, false) = false)
  );

drop policy if exists "Users update own profile" on public.users;
create policy "Users update own profile"
  on public.users for update
  using (auth.uid() = uid or public.is_admin())
  with check (
    public.is_admin() or
    (auth.uid() = uid and is_admin is not distinct from (select u.is_admin from public.users u where u.uid = auth.uid()))
  );

drop policy if exists "Admins delete users" on public.users;
create policy "Admins delete users"
  on public.users for delete
  using (public.is_admin());

-- Nutrition logs policies
drop policy if exists "Users manage own nutrition logs" on public.nutrition_logs;
create policy "Users manage own nutrition logs"
  on public.nutrition_logs for all
  using (auth.uid() = uid or public.is_admin())
  with check (auth.uid() = uid or public.is_admin());

-- Hydration logs policies
drop policy if exists "Users manage own hydration logs" on public.hydration_logs;
create policy "Users manage own hydration logs"
  on public.hydration_logs for all
  using (auth.uid() = uid or public.is_admin())
  with check (auth.uid() = uid or public.is_admin());

-- Weight logs policies
drop policy if exists "Users manage own weight logs" on public.weight_logs;
create policy "Users manage own weight logs"
  on public.weight_logs for all
  using (auth.uid() = uid or public.is_admin())
  with check (auth.uid() = uid or public.is_admin());

-- Issues policies
drop policy if exists "Users manage own issues" on public.issues;
create policy "Users manage own issues"
  on public.issues for all
  using (auth.uid() = uid or public.is_admin())
  with check (auth.uid() = uid or public.is_admin());

-- Automatic user row creation on signup
create or replace function public.handle_new_access_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (uid, email, display_name, photo_url, is_admin, onboarded)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'display_name', 'User'),
    coalesce(new.raw_user_meta_data->>'avatar_url', ''),
    (lower(new.email) = 'admin@metabolic.tech'),
    false
  )
  on conflict (uid) do nothing;
  return new;
end;
$$;

drop trigger if exists on_supabase_registration_finished on auth.users;
create trigger on_supabase_registration_finished
  after insert on auth.users
  for each row execute procedure public.handle_new_access_user();

-- To promote a specific account to admin after signup, run:
-- update public.users set is_admin = true where email = 'you@example.com';
