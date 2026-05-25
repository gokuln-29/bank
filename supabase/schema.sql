-- =============================================================================
-- Lombard Odier Private Banking — Supabase schema (PostgreSQL 15+)
-- Owner: Database Architect Agent / approved by Senior Architect Agent
--
-- Run this in the Supabase SQL editor on a fresh project, or via the Supabase
-- CLI:  supabase db reset --linked  followed by  psql -f supabase/schema.sql
--
-- Conventions:
--   * All ids are UUIDs (gen_random_uuid()).
--   * Money is stored as numeric(18,2) — never floats.
--   * Every table that holds client data has RLS enabled.
--   * Admin escalation is handled via profiles.role = 'admin' (never JWT-only).
-- =============================================================================

-- ------------------------------------------------------------------
-- 0. Extensions
-- ------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------
-- 1. Enums
-- ------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('admin', 'user');
exception when duplicate_object then null; end $$;

do $$ begin
  create type account_type as enum ('Savings', 'Current', 'Offshore');
exception when duplicate_object then null; end $$;

do $$ begin
  create type account_status as enum ('active', 'frozen');
exception when duplicate_object then null; end $$;

do $$ begin
  create type transaction_type as enum ('credit', 'debit');
exception when duplicate_object then null; end $$;

do $$ begin
  create type kyc_status as enum ('pending', 'verified', 'rejected');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------
-- 2. profiles — one row per auth.users id
-- ------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role user_role not null default 'user',
  full_name text not null,
  email text not null unique,
  phone text,
  status account_status not null default 'active',
  relationship_manager text default 'Advisory Desk',
  location text default 'Geneva',
  currency text not null default 'USD',
  kyc_status kyc_status not null default 'pending',
  kyc_level text not null default 'Tier 1',
  kyc_verified_at timestamptz,
  kyc_pan_masked text,
  kyc_aadhaar_masked text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_kyc_idx on public.profiles(kyc_status);

-- ------------------------------------------------------------------
-- 3. accounts — three per client: Savings / Current / Offshore
-- ------------------------------------------------------------------
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type account_type not null,
  masked_number text not null,
  currency text not null default 'USD',
  balance numeric(18,2) not null default 0,
  status account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, type)
);

create index if not exists accounts_user_idx on public.accounts(user_id);

-- ------------------------------------------------------------------
-- 4. transactions — ledger across all clients
-- ------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  type transaction_type not null,
  amount numeric(18,2) not null check (amount > 0),
  currency text not null default 'USD',
  description text not null,
  category text not null default 'Transfer',
  reference text not null,
  counterparty text,
  notes text,
  balance_after numeric(18,2) not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists tx_user_idx on public.transactions(user_id, created_at desc);
create index if not exists tx_account_idx on public.transactions(account_id, created_at desc);
create index if not exists tx_reference_idx on public.transactions(reference);

-- ------------------------------------------------------------------
-- 5. kyc_documents — files in Supabase Storage referenced by metadata
-- ------------------------------------------------------------------
create table if not exists public.kyc_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  doc_type text not null,                -- e.g. 'pan', 'aadhaar', 'passport', 'address_proof'
  storage_path text not null,            -- path inside the 'kyc' bucket
  status kyc_status not null default 'pending',
  reviewer_id uuid references public.profiles(id),
  reviewer_notes text,
  uploaded_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists kyc_user_idx on public.kyc_documents(user_id);
create index if not exists kyc_status_idx on public.kyc_documents(status);

-- ------------------------------------------------------------------
-- 6. audit_logs — append-only trail for admin actions
-- ------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  target_user_id uuid references public.profiles(id),
  payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_actor_idx on public.audit_logs(actor_id, created_at desc);
create index if not exists audit_target_idx on public.audit_logs(target_user_id, created_at desc);

-- ------------------------------------------------------------------
-- 7. updated_at touch trigger
-- ------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_accounts_touch on public.accounts;
create trigger trg_accounts_touch before update on public.accounts
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------------
-- 8. Provisioning — when a new auth.users row appears, create profile + 3 accts
-- ------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  new_full_name text := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  new_phone     text := coalesce(new.raw_user_meta_data->>'phone', '');
  suffix        text := lpad(substring(replace(new.id::text, '-', ''), 1, 4), 4, '0');
begin
  insert into public.profiles (id, role, full_name, email, phone)
  values (new.id, 'user', new_full_name, new.email, new_phone)
  on conflict (id) do nothing;

  insert into public.accounts (user_id, type, masked_number, currency, balance) values
    (new.id, 'Savings',  '**** **** **** ' || suffix, 'USD', 0),
    (new.id, 'Current',  '**** **** **** ' || lpad(((substring(suffix, 1, 4)::int + 13) % 10000)::text, 4, '0'), 'USD', 0),
    (new.id, 'Offshore', '**** **** **** ' || lpad(((substring(suffix, 1, 4)::int + 71) % 10000)::text, 4, '0'), 'USD', 0)
  on conflict (user_id, type) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------
-- 9. RLS — enable and grant safe access
-- ------------------------------------------------------------------
alter table public.profiles       enable row level security;
alter table public.accounts       enable row level security;
alter table public.transactions   enable row level security;
alter table public.kyc_documents  enable row level security;
alter table public.audit_logs     enable row level security;

-- Helper: is the current jwt an admin?
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- profiles policies
drop policy if exists "profiles_self_select"  on public.profiles;
drop policy if exists "profiles_admin_select" on public.profiles;
drop policy if exists "profiles_self_update"  on public.profiles;
drop policy if exists "profiles_admin_update" on public.profiles;

create policy "profiles_self_select" on public.profiles
  for select using (id = auth.uid());

create policy "profiles_admin_select" on public.profiles
  for select using (public.is_admin());

create policy "profiles_self_update" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = 'user');   -- prevent self-promotion to admin

create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin())
  with check (public.is_admin());

-- accounts policies
drop policy if exists "accounts_self_select"  on public.accounts;
drop policy if exists "accounts_admin_select" on public.accounts;
drop policy if exists "accounts_admin_write"  on public.accounts;

create policy "accounts_self_select" on public.accounts
  for select using (user_id = auth.uid());

create policy "accounts_admin_select" on public.accounts
  for select using (public.is_admin());

create policy "accounts_admin_write" on public.accounts
  for all using (public.is_admin()) with check (public.is_admin());

-- transactions policies
drop policy if exists "tx_self_select"  on public.transactions;
drop policy if exists "tx_admin_select" on public.transactions;
drop policy if exists "tx_admin_write"  on public.transactions;

create policy "tx_self_select" on public.transactions
  for select using (user_id = auth.uid());

create policy "tx_admin_select" on public.transactions
  for select using (public.is_admin());

create policy "tx_admin_write" on public.transactions
  for all using (public.is_admin()) with check (public.is_admin());

-- kyc_documents policies — clients can insert + read their own; admins read+update all
drop policy if exists "kyc_self_select" on public.kyc_documents;
drop policy if exists "kyc_self_insert" on public.kyc_documents;
drop policy if exists "kyc_admin_all"   on public.kyc_documents;

create policy "kyc_self_select" on public.kyc_documents
  for select using (user_id = auth.uid());

create policy "kyc_self_insert" on public.kyc_documents
  for insert with check (user_id = auth.uid() and status = 'pending');

create policy "kyc_admin_all" on public.kyc_documents
  for all using (public.is_admin()) with check (public.is_admin());

-- audit_logs — only admins read; inserts gated to admin actions
drop policy if exists "audit_admin_select" on public.audit_logs;
drop policy if exists "audit_admin_insert" on public.audit_logs;

create policy "audit_admin_select" on public.audit_logs
  for select using (public.is_admin());

create policy "audit_admin_insert" on public.audit_logs
  for insert with check (public.is_admin());

-- ------------------------------------------------------------------
-- 10. Money-mover RPC — atomic admin disbursement
--     Called by SendMoneyScreen.  Runs as security definer so the admin's
--     RLS still applies to *enter* the function, but the balance update and
--     the inserted ledger row are atomic.
-- ------------------------------------------------------------------
create or replace function public.admin_send_funds(
  p_user_id     uuid,
  p_account_type account_type,
  p_amount      numeric,
  p_description text,
  p_category    text,
  p_reference   text,
  p_notes       text default null
) returns public.transactions
language plpgsql security definer set search_path = public as $$
declare
  v_account public.accounts;
  v_actor   public.profiles;
  v_tx      public.transactions;
begin
  -- Only admins may call.
  select * into v_actor from public.profiles where id = auth.uid();
  if v_actor is null or v_actor.role <> 'admin' then
    raise exception 'not_authorized';
  end if;

  if p_amount <= 0 then
    raise exception 'amount_must_be_positive';
  end if;

  select * into v_account
    from public.accounts
    where user_id = p_user_id and type = p_account_type
    for update;

  if v_account is null then
    raise exception 'account_not_found';
  end if;

  update public.accounts
    set balance = balance + p_amount
    where id = v_account.id
    returning * into v_account;

  insert into public.transactions (
    user_id, account_id, type, amount, currency,
    description, category, reference, counterparty, notes,
    balance_after, created_by
  ) values (
    p_user_id, v_account.id, 'credit', p_amount, v_account.currency,
    p_description, p_category, p_reference, v_actor.full_name, p_notes,
    v_account.balance, v_actor.id
  ) returning * into v_tx;

  insert into public.audit_logs (actor_id, action, target_user_id, payload)
  values (v_actor.id, 'admin_send_funds', p_user_id,
          jsonb_build_object('tx_id', v_tx.id, 'amount', p_amount, 'account_type', p_account_type));

  return v_tx;
end;
$$;

revoke all on function public.admin_send_funds(uuid, account_type, numeric, text, text, text, text) from public;
grant execute on function public.admin_send_funds(uuid, account_type, numeric, text, text, text, text) to authenticated;

-- ------------------------------------------------------------------
-- 11. KYC verification RPC — admin approves/rejects + syncs profile
-- ------------------------------------------------------------------
create or replace function public.admin_set_kyc(
  p_user_id uuid,
  p_status  kyc_status,
  p_notes   text default null,
  p_level   text default 'Tier 2'
) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  v_actor   public.profiles;
  v_profile public.profiles;
begin
  select * into v_actor from public.profiles where id = auth.uid();
  if v_actor is null or v_actor.role <> 'admin' then
    raise exception 'not_authorized';
  end if;

  update public.profiles
     set kyc_status      = p_status,
         kyc_level       = p_level,
         kyc_verified_at = case when p_status = 'verified' then now() else null end
   where id = p_user_id
   returning * into v_profile;

  update public.kyc_documents
     set status        = p_status,
         reviewer_id   = v_actor.id,
         reviewer_notes= p_notes,
         reviewed_at   = now()
   where user_id = p_user_id and status = 'pending';

  insert into public.audit_logs (actor_id, action, target_user_id, payload)
  values (v_actor.id, 'admin_set_kyc', p_user_id,
          jsonb_build_object('status', p_status, 'notes', p_notes));

  return v_profile;
end;
$$;

revoke all on function public.admin_set_kyc(uuid, kyc_status, text, text) from public;
grant execute on function public.admin_set_kyc(uuid, kyc_status, text, text) to authenticated;

-- ------------------------------------------------------------------
-- 12. Storage bucket for KYC docs
--   Run this in the Supabase dashboard (or via the CLI) — it's not pure SQL:
--
--     supabase storage create kyc --public=false
--
--   Then add these storage policies in the SQL editor:
-- ------------------------------------------------------------------

-- Storage policies (run AFTER creating the 'kyc' bucket)
drop policy if exists "kyc_self_upload"    on storage.objects;
drop policy if exists "kyc_self_read"      on storage.objects;
drop policy if exists "kyc_admin_all"      on storage.objects;

create policy "kyc_self_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'kyc' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "kyc_self_read" on storage.objects
  for select to authenticated
  using (bucket_id = 'kyc' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "kyc_admin_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'kyc' and public.is_admin())
  with check (bucket_id = 'kyc' and public.is_admin());

-- ------------------------------------------------------------------
-- 13. Seed admin (optional)
--   Create an auth user via the Supabase dashboard first (or use the CLI),
--   then promote them with the snippet below.  Replace the email.
-- ------------------------------------------------------------------
-- update public.profiles
--    set role = 'admin', full_name = 'Treasury Control Desk', kyc_status = 'verified'
--  where email = 'admin@lombard.com';

-- =============================================================================
-- End of schema.  Senior Architect sign-off: 2026-05-25
-- =============================================================================
