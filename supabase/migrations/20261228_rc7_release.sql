-- NutriVision AI — Release Candidate v7.0.0 (versionCode 7) Migration
-- Safe, idempotent migration to apply on Supabase SQL Editor after schema.sql.

-- 1. Align new profile macro defaults to Indian ICMR-NIN baseline (2000 kcal / 65g protein)
alter table public.profiles
  alter column daily_calorie_target set default 2000,
  alter column daily_protein_target set default 65,
  alter column daily_carbs_target set default 260,
  alter column daily_fat_target set default 62;

-- 2. Allow signed-in users to self-delete their profile row cleanly
drop policy if exists "Users can delete their own profile" on public.profiles;
create policy "Users can delete their own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- 3. Optional verified Razorpay Pro subscription audit table (RLS-isolated)
create table if not exists public.pro_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  razorpay_order_id text not null,
  razorpay_payment_id text not null,
  plan_code text not null default 'pro_149_monthly',
  amount_paise integer not null default 14900,
  status text not null default 'active' check (status in ('active', 'cancelled', 'expired')),
  valid_until timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pro_subscriptions_user
  on public.pro_subscriptions(user_id, created_at desc);

alter table public.pro_subscriptions enable row level security;

drop policy if exists "Users can view own pro subscriptions" on public.pro_subscriptions;
create policy "Users can view own pro subscriptions"
  on public.pro_subscriptions for select
  using (auth.uid() = user_id);
