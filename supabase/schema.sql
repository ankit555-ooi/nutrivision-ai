-- NutriVision AI — Supabase PostgreSQL Schema & Row Level Security
-- Run this script in your Supabase Project SQL Editor.

-- Enable pgcrypto if not already enabled
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  age integer check (age is null or (age >= 13 and age <= 120)),
  height_cm numeric(5,2) check (height_cm is null or (height_cm >= 50 and height_cm <= 280)),
  weight_kg numeric(5,2) check (weight_kg is null or (weight_kg >= 20 and weight_kg <= 400)),
  gender text,
  activity_level text not null default 'moderate' check (
    activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')
  ),
  sports_category text default '',
  fitness_goal text not null default 'general_fitness' check (
    fitness_goal in ('muscle_gain', 'weight_loss', 'maintenance', 'general_fitness')
  ),
  dietary_preferences text[] not null default '{}',
  food_allergies text[] not null default '{}',
  dietary_restrictions text[] not null default '{}',
  additional_notes text default '',
  daily_calorie_target integer default 2000,
  daily_protein_target integer default 65,
  daily_carbs_target integer default 260,
  daily_fat_target integer default 62,
  daily_fiber_target integer default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can delete their own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- Automatically create profile row on user sign up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================================
-- 2. FOOD SCANS
-- ============================================================================
create table if not exists public.food_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  image_path text,
  image_mime_type text,
  primary_food text not null,
  serving_description text not null,
  serving_grams_estimate numeric(8,2),
  confidence_score integer check (confidence_score >= 0 and confidence_score <= 100),
  user_corrected_food text,
  user_corrected_grams numeric(8,2),
  meal_type text default 'unspecified' check (
    meal_type in ('breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout', 'unspecified')
  ),
  consumed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_food_scans_user_created
  on public.food_scans(user_id, created_at desc);

alter table public.food_scans enable row level security;

create policy "Users can view own food scans"
  on public.food_scans for select
  using (auth.uid() = user_id);

create policy "Users can insert own food scans"
  on public.food_scans for insert
  with check (auth.uid() = user_id);

create policy "Users can update own food scans"
  on public.food_scans for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own food scans"
  on public.food_scans for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 3. NUTRITION ANALYSES
-- ============================================================================
create table if not exists public.nutrition_analyses (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null unique references public.food_scans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  calories numeric(8,2) not null default 0,
  protein_g numeric(8,2) not null default 0,
  carbs_g numeric(8,2) not null default 0,
  fat_g numeric(8,2) not null default 0,
  fiber_g numeric(8,2) not null default 0,
  analysis_json jsonb not null,
  model_version text not null default 'gemini-2.5-flash',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_nutrition_analyses_user_created
  on public.nutrition_analyses(user_id, created_at desc);

alter table public.nutrition_analyses enable row level security;

create policy "Users can view own nutrition analyses"
  on public.nutrition_analyses for select
  using (auth.uid() = user_id);

create policy "Users can insert own nutrition analyses"
  on public.nutrition_analyses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own nutrition analyses"
  on public.nutrition_analyses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own nutrition analyses"
  on public.nutrition_analyses for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 4. CHAT SESSIONS & MESSAGES
-- ============================================================================
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scan_id uuid references public.food_scans(id) on delete set null,
  title text not null default 'Nutrition Consultation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chat_sessions_user_updated
  on public.chat_sessions(user_id, updated_at desc);

alter table public.chat_sessions enable row level security;

create policy "Users can manage own chat sessions"
  on public.chat_sessions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_session_created
  on public.chat_messages(session_id, created_at asc);

alter table public.chat_messages enable row level security;

create policy "Users can manage own chat messages"
  on public.chat_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 5. SAVED FOODS
-- ============================================================================
create table if not exists public.saved_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scan_id uuid references public.food_scans(id) on delete set null,
  food_name text not null,
  calories numeric(8,2),
  protein_g numeric(8,2),
  carbs_g numeric(8,2),
  fat_g numeric(8,2),
  fiber_g numeric(8,2),
  notes text default '',
  snapshot_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_foods_user_created
  on public.saved_foods(user_id, created_at desc);

alter table public.saved_foods enable row level security;

create policy "Users can manage own saved foods"
  on public.saved_foods for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 6. UPDATED_AT TRIGGER HELPER
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_food_scans_updated_at on public.food_scans;
create trigger trg_food_scans_updated_at before update on public.food_scans
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_nutrition_analyses_updated_at on public.nutrition_analyses;
create trigger trg_nutrition_analyses_updated_at before update on public.nutrition_analyses
  for each row execute procedure public.set_updated_at();

drop trigger if exists trg_chat_sessions_updated_at on public.chat_sessions;
create trigger trg_chat_sessions_updated_at before update on public.chat_sessions
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- 7. PRIVATE STORAGE BUCKET FOR FOOD IMAGES
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'food-images',
  'food-images',
  false,
  8388608, -- 8 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do nothing;

-- Users can only upload/read/delete inside folder named after their own auth.uid()
create policy "Users can upload own food images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can read own food images"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own food images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'food-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
