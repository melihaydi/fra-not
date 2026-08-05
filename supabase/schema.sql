-- Fra-NOT cloud sync schema
--
-- Run this once in the Supabase dashboard: Project -> SQL Editor -> New query
-- -> paste this whole file -> Run.
--
-- Stores each signed-in user's app data (notes, quests, goals, agenda
-- events, stats) as key/value rows, one row per data key per account.
-- Row Level Security ensures an account can only ever read or write its
-- own rows - the app's public anon key cannot be used to see anyone
-- else's data.

create table if not exists public.kv_store (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.kv_store enable row level security;

drop policy if exists "Users can view own data" on public.kv_store;
create policy "Users can view own data" on public.kv_store
  for select using (auth.uid() = user_id);

drop policy if exists "Users can insert own data" on public.kv_store;
create policy "Users can insert own data" on public.kv_store
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update own data" on public.kv_store;
create policy "Users can update own data" on public.kv_store
  for update using (auth.uid() = user_id);

drop policy if exists "Users can delete own data" on public.kv_store;
create policy "Users can delete own data" on public.kv_store
  for delete using (auth.uid() = user_id);
