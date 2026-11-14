alter table public.tasks drop constraint if exists tasks_category_check;
alter table public.tasks add constraint tasks_category_check check (category in ('Personal', 'Health', 'Homework', 'Work', 'Errands', 'Other'));

create table if not exists public.planner_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null check (module_id in ('life-admin','student','home','local-planner','freelancer','meal-planner','finance','wellness','trip','creator')),
  kind text not null check (char_length(kind) between 1 and 40),
  title text not null check (char_length(title) between 1 and 160),
  notes text not null default '' check (char_length(notes) <= 2000),
  due_at timestamptz,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists planner_items_user_module_due_idx on public.planner_items (user_id, module_id, due_at);
alter table public.planner_items enable row level security;
drop policy if exists "Users manage their own planner items" on public.planner_items;
create policy "Users manage their own planner items" on public.planner_items
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
