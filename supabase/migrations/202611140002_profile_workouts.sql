alter table public.user_settings
  add column if not exists age_years integer check (age_years between 13 and 120),
  add column if not exists height_cm numeric(5,1) check (height_cm between 100 and 250),
  add column if not exists weight_kg numeric(5,1) check (weight_kg between 25 and 300);

create table if not exists public.workout_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_date date not null default current_date,
  created_at timestamptz not null default now(),
  primary key (user_id, workout_date)
);

alter table public.workout_days enable row level security;
drop policy if exists "Users manage their own workout days" on public.workout_days;
create policy "Users manage their own workout days" on public.workout_days
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
