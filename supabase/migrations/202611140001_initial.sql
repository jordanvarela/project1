create extension if not exists pgcrypto;

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goal_ml integer not null default 2000 check (goal_ml between 250 and 10000),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  reminder_minutes integer not null default 0 check (reminder_minutes in (0, 30, 60, 90, 120, 180, 240))
);

create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_ml integer not null check (amount_ml between 1 and 5000),
  consumed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists water_logs_user_consumed_idx on public.water_logs (user_id, consumed_at desc);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 120),
  category text not null default 'Personal' check (category in ('Personal', 'Health', 'Work', 'Errands', 'Other')),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists tasks_user_created_idx on public.tasks (user_id, created_at desc);

alter table public.user_settings enable row level security;
alter table public.water_logs enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "Users manage their own settings" on public.user_settings;
create policy "Users manage their own settings" on public.user_settings for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own water logs" on public.water_logs;
create policy "Users manage their own water logs" on public.water_logs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage their own tasks" on public.tasks;
create policy "Users manage their own tasks" on public.tasks for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
