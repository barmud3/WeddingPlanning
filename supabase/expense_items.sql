-- Expense line items — run once in Supabase SQL Editor
-- Requires is_allowed_user() from schema.sql

create table if not exists public.expense_items (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses (id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists expense_items_expense_id_idx on public.expense_items (expense_id);

alter table public.expense_items enable row level security;

drop policy if exists "Allowed users can select expense_items" on public.expense_items;
create policy "Allowed users can select expense_items"
  on public.expense_items
  for select
  to authenticated
  using (public.is_allowed_user());

drop policy if exists "Allowed users can insert expense_items" on public.expense_items;
create policy "Allowed users can insert expense_items"
  on public.expense_items
  for insert
  to authenticated
  with check (public.is_allowed_user());

drop policy if exists "Allowed users can update expense_items" on public.expense_items;
create policy "Allowed users can update expense_items"
  on public.expense_items
  for update
  to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user());

drop policy if exists "Allowed users can delete expense_items" on public.expense_items;
create policy "Allowed users can delete expense_items"
  on public.expense_items
  for delete
  to authenticated
  using (public.is_allowed_user());
