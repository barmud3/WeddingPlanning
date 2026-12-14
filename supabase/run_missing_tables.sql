-- Run this once in Supabase → SQL Editor → New query → Run
-- Creates: guests + expense_items

-- ========== GUESTS ==========
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null default '',
  side text not null default 'friends',
  phone text not null default '',
  party_size integer not null default 1 check (party_size >= 0),
  kids_count integer not null default 0 check (kids_count >= 0),
  rsvp_status text not null default 'pending',
  notes text not null default '',
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists guests_deleted_at_idx on public.guests (deleted_at);
create index if not exists guests_side_idx on public.guests (side);
create index if not exists guests_rsvp_status_idx on public.guests (rsvp_status);

drop trigger if exists guests_set_updated_at on public.guests;
create trigger guests_set_updated_at
  before update on public.guests
  for each row
  execute function public.set_updated_at();

alter table public.guests enable row level security;

drop policy if exists "Allowed users can select guests" on public.guests;
create policy "Allowed users can select guests"
  on public.guests for select to authenticated
  using (public.is_allowed_user());

drop policy if exists "Allowed users can insert guests" on public.guests;
create policy "Allowed users can insert guests"
  on public.guests for insert to authenticated
  with check (public.is_allowed_user() and created_by = auth.uid());

drop policy if exists "Allowed users can update guests" on public.guests;
create policy "Allowed users can update guests"
  on public.guests for update to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user() and updated_by = auth.uid());

drop policy if exists "Allowed users can delete guests" on public.guests;
create policy "Allowed users can delete guests"
  on public.guests for delete to authenticated
  using (public.is_allowed_user());

-- ========== EXPENSE ITEMS ==========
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
  on public.expense_items for select to authenticated
  using (public.is_allowed_user());

drop policy if exists "Allowed users can insert expense_items" on public.expense_items;
create policy "Allowed users can insert expense_items"
  on public.expense_items for insert to authenticated
  with check (public.is_allowed_user());

drop policy if exists "Allowed users can update expense_items" on public.expense_items;
create policy "Allowed users can update expense_items"
  on public.expense_items for update to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user());

drop policy if exists "Allowed users can delete expense_items" on public.expense_items;
create policy "Allowed users can delete expense_items"
  on public.expense_items for delete to authenticated
  using (public.is_allowed_user());

notify pgrst, 'reload schema';
