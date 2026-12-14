-- ============================================================================
-- EcoSync Production Schema (Supabase / PostgreSQL)
-- Covers: Profiles & Verified Trust Badges, Admin-Only Goods Catalog,
-- Marketplace Requirements, Vendor Bids, Disposal Logs, RLS & Atomic RPCs.
-- ============================================================================

create extension if not exists pgcrypto;
create schema if not exists private;

-- 1. ENUMS
do $$ begin
  create type public.user_role as enum ('Admin', 'Verifier', 'Organization', 'Vendor', 'Recycler');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.category_archetype as enum (
    'power_swap',
    'thermal_hvac',
    'energy_generation',
    'fuel_switch',
    'custom_annual'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.requirement_status as enum ('Open', 'Bidding', 'Fulfilled', 'Cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.bid_status as enum ('Pending', 'Accepted', 'Rejected', 'Withdrawn');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.disposal_status as enum ('Dismantling', 'In Transit', 'Recycled');
exception when duplicate_object then null; end $$;

-- 2. TABLES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 2),
  email text not null,
  role public.user_role not null default 'Organization',
  is_verified boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  verification_notes text,
  rating numeric(2,1) not null default 5.0 check (rating >= 0 and rating <= 5.0),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(trim(name)) >= 2),
  archetype public.category_archetype not null,
  legacy_name text not null,
  upgrade_name text not null,
  unit_label text not null default 'unit',
  specs jsonb not null default '{}'::jsonb,
  user_input_schema jsonb not null default '[]'::jsonb,
  unit_cost numeric not null check (unit_cost >= 0),
  lifespan_years integer not null check (lifespan_years >= 1 and lifespan_years <= 50),
  legacy_maint_cost_yr numeric not null default 0 check (legacy_maint_cost_yr >= 0),
  upgrade_maint_cost_yr numeric not null default 0 check (upgrade_maint_cost_yr >= 0),
  ewaste_breakdown jsonb not null default '{"totalKg":0,"metalsKg":0,"plasticsKg":0,"hazardousKg":0,"hazardTags":[]}'::jsonb,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.requirements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  category_snapshot jsonb not null,
  input_values jsonb not null,
  projected_metrics jsonb not null,
  status public.requirement_status not null default 'Open',
  created_at timestamptz not null default now()
);

create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  requirement_id uuid not null references public.requirements(id) on delete cascade,
  vendor_id uuid not null references public.profiles(id) on delete cascade,
  price_per_unit numeric not null check (price_per_unit > 0),
  total_amount numeric not null check (total_amount > 0),
  delivery_timeline_days integer not null check (delivery_timeline_days >= 1),
  warranty_years integer not null default 1 check (warranty_years >= 0),
  vendor_notes text,
  status public.bid_status not null default 'Pending',
  created_at timestamptz not null default now(),
  unique (requirement_id, vendor_id)
);

create table if not exists public.disposal_logs (
  id uuid primary key default gen_random_uuid(),
  requirement_id uuid not null unique references public.requirements(id) on delete cascade,
  org_id uuid not null references public.profiles(id) on delete cascade,
  recycler_id uuid not null references public.profiles(id) on delete restrict,
  category_name text not null,
  quantity integer not null check (quantity > 0),
  ewaste_breakdown jsonb not null default '{}'::jsonb,
  toxic_waste_diverted_kg numeric not null check (toxic_waste_diverted_kg >= 0),
  status public.disposal_status not null default 'Dismantling',
  certificate_issued boolean not null default false,
  certificate_code text unique,
  last_updated timestamptz not null default now()
);

create table if not exists public.saved_analyses (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 2),
  category_id uuid references public.categories(id) on delete set null,
  category_snapshot jsonb not null,
  input_values jsonb not null,
  projected_metrics jsonb not null,
  horizon_years integer not null default 10 check (horizon_years >= 3 and horizon_years <= 25),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for foreign keys and hot query filters
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_categories_is_active on public.categories(is_active);
create index if not exists idx_requirements_org_id on public.requirements(org_id);
create index if not exists idx_requirements_status on public.requirements(status);
create index if not exists idx_bids_requirement_id on public.bids(requirement_id);
create index if not exists idx_bids_vendor_id on public.bids(vendor_id);
create index if not exists idx_disposal_logs_org_id on public.disposal_logs(org_id);
create index if not exists idx_disposal_logs_recycler_id on public.disposal_logs(recycler_id);
create index if not exists idx_categories_created_by on public.categories(created_by);
create index if not exists idx_profiles_verified_by on public.profiles(verified_by);
create index if not exists idx_requirements_category_id on public.requirements(category_id);
create index if not exists idx_saved_analyses_org_id on public.saved_analyses(org_id);
create index if not exists idx_saved_analyses_category_id on public.saved_analyses(category_id);

-- 3. INTERNAL HELPERS & TRIGGERS
create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

-- Automatically create a safe non-Admin profile on auth.users signup
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
  safe_role public.user_role;
  safe_name text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'Organization');
  if requested_role in ('Organization', 'Vendor', 'Recycler') then
    safe_role := requested_role::public.user_role;
  else
    safe_role := 'Organization'::public.user_role;
  end if;

  safe_name := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1));

  insert into public.profiles (id, name, email, role, is_verified)
  values (new.id, safe_name, new.email, safe_role, false)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Prevent non-Admins from tampering with role, verification badge, or rating
create or replace function private.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and private.current_user_role() <> 'Admin'::public.user_role then
    if new.role <> old.role
       or new.is_verified <> old.is_verified
       or new.verified_at is distinct from old.verified_at
       or new.verified_by is distinct from old.verified_by
       or new.verification_notes is distinct from old.verification_notes
       or new.rating <> old.rating then
      raise exception 'Only administrators can modify role or verification status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function private.protect_profile_fields();

-- Enforce valid disposal lifecycle transitions and certificate rules
create or replace function public.enforce_disposal_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status <> old.status then
    if old.status = 'Dismantling'::public.disposal_status and new.status <> 'In Transit'::public.disposal_status then
      raise exception 'Disposal status must move from Dismantling to In Transit.';
    elsif old.status = 'In Transit'::public.disposal_status and new.status <> 'Recycled'::public.disposal_status then
      raise exception 'Disposal status must move from In Transit to Recycled.';
    elsif old.status = 'Recycled'::public.disposal_status then
      raise exception 'Completed recycling logs cannot revert to an earlier stage.';
    end if;
  end if;

  if new.certificate_issued = true and new.status <> 'Recycled'::public.disposal_status then
    raise exception 'ESG Certificate can only be issued after status is Recycled.';
  end if;

  if new.certificate_issued = true and (new.certificate_code is null or trim(new.certificate_code) = '') then
    new.certificate_code := 'CERT-' || upper(substr(replace(new.id::text, '-', ''), 1, 8));
  end if;

  new.last_updated := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_disposal_transition on public.disposal_logs;
create trigger trg_enforce_disposal_transition
  before update on public.disposal_logs
  for each row execute function public.enforce_disposal_transition();

-- Update timestamps on category edits
create or replace function public.touch_category_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_category_updated_at on public.categories;
create trigger trg_touch_category_updated_at
  before update on public.categories
  for each row execute function public.touch_category_updated_at();

create or replace function public.touch_saved_analyses_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_saved_analyses_updated_at on public.saved_analyses;
create trigger trg_touch_saved_analyses_updated_at
  before update on public.saved_analyses
  for each row execute function public.touch_saved_analyses_updated_at();

-- 4. ATOMIC RPCs (Foolproof Workflow Transitions)

-- Submit bid atomically & move Open requirement -> Bidding
create or replace function public.submit_bid(
  p_requirement_id uuid,
  p_price_per_unit numeric,
  p_delivery_timeline_days integer,
  p_warranty_years integer default 1,
  p_vendor_notes text default null
)
returns public.bids
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_req public.requirements;
  v_qty integer;
  v_total numeric;
  v_bid public.bids;
begin
  v_uid := (select auth.uid());
  if v_uid is null or private.current_user_role() <> 'Vendor'::public.user_role then
    raise exception 'Only signed-in Vendors can submit bids.';
  end if;

  if p_price_per_unit <= 0 or p_delivery_timeline_days < 1 then
    raise exception 'Price per unit and delivery timeline must be positive.';
  end if;

  select * into v_req
  from public.requirements
  where id = p_requirement_id
  for update;

  if not found then
    raise exception 'Requirement not found.';
  end if;

  if v_req.status not in ('Open'::public.requirement_status, 'Bidding'::public.requirement_status) then
    raise exception 'This requirement is no longer accepting bids.';
  end if;

  v_qty := greatest(1, coalesce((v_req.input_values->>'quantity')::integer, 1));
  v_total := round((p_price_per_unit * v_qty)::numeric, 2);

  insert into public.bids (
    requirement_id,
    vendor_id,
    price_per_unit,
    total_amount,
    delivery_timeline_days,
    warranty_years,
    vendor_notes,
    status
  )
  values (
    p_requirement_id,
    v_uid,
    p_price_per_unit,
    v_total,
    p_delivery_timeline_days,
    greatest(0, coalesce(p_warranty_years, 0)),
    p_vendor_notes,
    'Pending'::public.bid_status
  )
  returning * into v_bid;

  if v_req.status = 'Open'::public.requirement_status then
    update public.requirements
    set status = 'Bidding'::public.requirement_status
    where id = p_requirement_id;
  end if;

  return v_bid;
end;
$$;

-- Accept bid atomically & route legacy hardware to the Organization's chosen Recycler
create or replace function public.accept_bid(
  p_requirement_id uuid,
  p_bid_id uuid,
  p_recycler_id uuid
)
returns public.disposal_logs
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_req public.requirements;
  v_bid public.bids;
  v_recycler public.profiles;
  v_qty integer;
  v_waste_kg numeric;
  v_breakdown jsonb;
  v_log public.disposal_logs;
begin
  v_uid := (select auth.uid());
  if v_uid is null or private.current_user_role() <> 'Organization'::public.user_role then
    raise exception 'Only Organizations can accept bids.';
  end if;

  select * into v_req
  from public.requirements
  where id = p_requirement_id
  for update;

  if not found then
    raise exception 'Requirement not found.';
  end if;

  if v_req.org_id <> v_uid then
    raise exception 'You can only accept bids on your own requirements.';
  end if;

  if v_req.status not in ('Open'::public.requirement_status, 'Bidding'::public.requirement_status) then
    raise exception 'Requirement has already been fulfilled or cancelled.';
  end if;

  select * into v_bid
  from public.bids
  where id = p_bid_id and requirement_id = p_requirement_id
  for update;

  if not found or v_bid.status <> 'Pending'::public.bid_status then
    raise exception 'Selected bid is not valid or no longer pending.';
  end if;

  select * into v_recycler
  from public.profiles
  where id = p_recycler_id and role = 'Recycler'::public.user_role;

  if not found then
    raise exception 'Please select a valid registered Recycler.';
  end if;

  update public.requirements
  set status = 'Fulfilled'::public.requirement_status
  where id = p_requirement_id;

  update public.bids
  set status = case when id = p_bid_id then 'Accepted'::public.bid_status else 'Rejected'::public.bid_status end
  where requirement_id = p_requirement_id and status = 'Pending'::public.bid_status;

  v_qty := greatest(1, coalesce((v_req.input_values->>'quantity')::integer, 1));
  v_waste_kg := coalesce((v_req.projected_metrics->>'eWasteWeightKg')::numeric, 0);
  v_breakdown := coalesce(v_req.projected_metrics->'eWasteBreakdown', v_req.category_snapshot->'ewaste_breakdown', '{}'::jsonb);

  insert into public.disposal_logs (
    requirement_id,
    org_id,
    recycler_id,
    category_name,
    quantity,
    ewaste_breakdown,
    toxic_waste_diverted_kg,
    status,
    certificate_issued
  )
  values (
    p_requirement_id,
    v_req.org_id,
    p_recycler_id,
    coalesce(v_req.category_snapshot->>'name', 'Infrastructure Upgrade'),
    v_qty,
    v_breakdown,
    round(v_waste_kg, 2),
    'Dismantling'::public.disposal_status,
    false
  )
  returning * into v_log;

  return v_log;
end;
$$;

-- Admin / Verifier due-diligence badge toggle
create or replace function public.set_partner_verification(
  p_user_id uuid,
  p_is_verified boolean,
  p_notes text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_caller_role public.user_role;
  v_target public.profiles;
  v_profile public.profiles;
begin
  v_uid := (select auth.uid());
  v_caller_role := private.current_user_role();

  if v_uid is null or v_caller_role not in ('Admin'::public.user_role, 'Verifier'::public.user_role) then
    raise exception 'Only Admins or Verifiers can update partner verification badges.';
  end if;

  select * into v_target
  from public.profiles
  where id = p_user_id;

  if not found then
    raise exception 'Partner profile not found.';
  end if;

  if v_target.role in ('Admin'::public.user_role, 'Verifier'::public.user_role) then
    raise exception 'Staff accounts cannot be modified through partner verification.';
  end if;

  update public.profiles
  set
    is_verified = p_is_verified,
    verified_at = case when p_is_verified then now() else null end,
    verified_by = case when p_is_verified then v_uid else null end,
    verification_notes = coalesce(p_notes, verification_notes)
  where id = p_user_id
  returning * into v_profile;

  return v_profile;
end;
$$;

-- Admin-only staff role delegation (Verifier / Admin)
create or replace function public.set_staff_role(
  p_user_id uuid,
  p_new_role public.user_role
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_profile public.profiles;
begin
  v_uid := (select auth.uid());
  if v_uid is null or private.current_user_role() <> 'Admin'::public.user_role then
    raise exception 'Only Admins can assign or revoke staff roles.';
  end if;

  if p_user_id = v_uid and p_new_role <> 'Admin'::public.user_role then
    raise exception 'You cannot remove your own Admin role.';
  end if;

  update public.profiles
  set
    role = p_new_role,
    is_verified = case
      when p_new_role in ('Admin'::public.user_role, 'Verifier'::public.user_role) then true
      else is_verified
    end,
    verified_at = case
      when p_new_role in ('Admin'::public.user_role, 'Verifier'::public.user_role) then now()
      else verified_at
    end,
    verified_by = case
      when p_new_role in ('Admin'::public.user_role, 'Verifier'::public.user_role) then v_uid
      else verified_by
    end
  where id = p_user_id
  returning * into v_profile;

  if not found then
    raise exception 'User profile not found.';
  end if;

  return v_profile;
end;
$$;

-- 5. GRANTS & ROW-LEVEL SECURITY (RLS)
grant usage on schema public to anon, authenticated;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.requirements to authenticated;
grant select on public.bids to authenticated;
grant select, update on public.disposal_logs to authenticated;
grant select, insert, update, delete on public.saved_analyses to authenticated;

revoke execute on function public.submit_bid(uuid, numeric, integer, integer, text) from anon;
revoke execute on function public.accept_bid(uuid, uuid, uuid) from anon;
revoke execute on function public.set_partner_verification(uuid, boolean, text) from anon;
revoke execute on function public.set_staff_role(uuid, public.user_role) from public, anon;
grant execute on function public.submit_bid(uuid, numeric, integer, integer, text) to authenticated;
grant execute on function public.accept_bid(uuid, uuid, uuid) to authenticated;
grant execute on function public.set_partner_verification(uuid, boolean, text) to authenticated;
grant execute on function public.set_staff_role(uuid, public.user_role) to authenticated;

-- Public aggregate impact stats for the Landing Page Live Impact Ledger (zero PII)
create or replace function public.get_public_impact_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'eWasteRecycledKg', coalesce((
      select sum(toxic_waste_diverted_kg)
      from public.disposal_logs
      where status = 'Recycled'::public.disposal_status
    ), 0),
    'co2PreventedTons', coalesce((
      select sum(coalesce((projected_metrics->>'co2OffsetTons')::numeric, 0))
      from public.requirements
      where status = 'Fulfilled'::public.requirement_status
    ), 0),
    'electricityMoneySavedInr', coalesce((
      select sum(coalesce((projected_metrics->>'annualSavings')::numeric, 0))
      from public.requirements
      where status = 'Fulfilled'::public.requirement_status
    ), 0),
    'partnerCount', coalesce((
      select count(*)
      from public.profiles
      where role in ('Organization'::public.user_role, 'Vendor'::public.user_role, 'Recycler'::public.user_role)
    ), 0),
    'completedUpgrades', coalesce((
      select count(*)
      from public.requirements
      where status = 'Fulfilled'::public.requirement_status
    ), 0)
  );
$$;

grant execute on function public.get_public_impact_stats() to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.requirements enable row level security;
alter table public.bids enable row level security;
alter table public.disposal_logs enable row level security;
alter table public.saved_analyses enable row level security;

-- Profiles policies
drop policy if exists "Authenticated users can read profiles" on public.profiles;
create policy "Authenticated users can read profiles"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile name" on public.profiles;
create policy "Users can update own profile name"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or private.current_user_role() = 'Admin'::public.user_role)
  with check ((select auth.uid()) = id or private.current_user_role() = 'Admin'::public.user_role);

-- Categories policies (Public read active; Admin full write)
drop policy if exists "Anyone can view active categories" on public.categories;
create policy "Anyone can view active categories"
  on public.categories for select
  to anon, authenticated
  using (is_active = true or private.current_user_role() = 'Admin'::public.user_role);

drop policy if exists "Admins can insert categories" on public.categories;
create policy "Admins can insert categories"
  on public.categories for insert
  to authenticated
  with check (private.current_user_role() = 'Admin'::public.user_role);

drop policy if exists "Admins can update categories" on public.categories;
create policy "Admins can update categories"
  on public.categories for update
  to authenticated
  using (private.current_user_role() = 'Admin'::public.user_role)
  with check (private.current_user_role() = 'Admin'::public.user_role);

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
  on public.categories for delete
  to authenticated
  using (private.current_user_role() = 'Admin'::public.user_role);

-- Requirements policies
drop policy if exists "Authenticated users can read requirements" on public.requirements;
create policy "Authenticated users can read requirements"
  on public.requirements for select
  to authenticated
  using (true);

drop policy if exists "Organizations can create requirements" on public.requirements;
create policy "Organizations can create requirements"
  on public.requirements for insert
  to authenticated
  with check (
    (select auth.uid()) = org_id
    and private.current_user_role() = 'Organization'::public.user_role
  );

drop policy if exists "Organizations can update own open requirements" on public.requirements;
create policy "Organizations can update own open requirements"
  on public.requirements for update
  to authenticated
  using ((select auth.uid()) = org_id and status in ('Open'::public.requirement_status, 'Bidding'::public.requirement_status))
  with check ((select auth.uid()) = org_id);

-- Bids policies (Vendors see own bids; Orgs see bids on their requirements; Admin sees all)
drop policy if exists "Relevant parties can read bids" on public.bids;
create policy "Relevant parties can read bids"
  on public.bids for select
  to authenticated
  using (
    vendor_id = (select auth.uid())
    or private.current_user_role() = 'Admin'::public.user_role
    or exists (
      select 1 from public.requirements r
      where r.id = bids.requirement_id and r.org_id = (select auth.uid())
    )
  );

-- Disposal logs policies
drop policy if exists "Relevant parties can read disposal logs" on public.disposal_logs;
create policy "Relevant parties can read disposal logs"
  on public.disposal_logs for select
  to authenticated
  using (
    org_id = (select auth.uid())
    or recycler_id = (select auth.uid())
    or private.current_user_role() in ('Admin'::public.user_role, 'Verifier'::public.user_role)
  );

drop policy if exists "Assigned recyclers can update disposal logs" on public.disposal_logs;
create policy "Assigned recyclers can update disposal logs"
  on public.disposal_logs for update
  to authenticated
  using (recycler_id = (select auth.uid()) and private.current_user_role() = 'Recycler'::public.user_role)
  with check (recycler_id = (select auth.uid()) and private.current_user_role() = 'Recycler'::public.user_role);

-- Saved analyses policies (Organization-only private vault)
drop policy if exists "Organizations can read own saved analyses" on public.saved_analyses;
create policy "Organizations can read own saved analyses"
  on public.saved_analyses for select
  to authenticated
  using (
    (select auth.uid()) = org_id
    and private.current_user_role() = 'Organization'::public.user_role
  );

drop policy if exists "Organizations can insert own saved analyses" on public.saved_analyses;
create policy "Organizations can insert own saved analyses"
  on public.saved_analyses for insert
  to authenticated
  with check (
    (select auth.uid()) = org_id
    and private.current_user_role() = 'Organization'::public.user_role
  );

drop policy if exists "Organizations can update own saved analyses" on public.saved_analyses;
create policy "Organizations can update own saved analyses"
  on public.saved_analyses for update
  to authenticated
  using (
    (select auth.uid()) = org_id
    and private.current_user_role() = 'Organization'::public.user_role
  )
  with check (
    (select auth.uid()) = org_id
    and private.current_user_role() = 'Organization'::public.user_role
  );

drop policy if exists "Organizations can delete own saved analyses" on public.saved_analyses;
create policy "Organizations can delete own saved analyses"
  on public.saved_analyses for delete
  to authenticated
  using (
    (select auth.uid()) = org_id
    and private.current_user_role() = 'Organization'::public.user_role
  );

-- 6. SEED INITIAL GOODS CATALOG (Idempotent via slug)
insert into public.categories (
  slug, name, archetype, legacy_name, upgrade_name, unit_label,
  specs, user_input_schema, unit_cost, lifespan_years,
  legacy_maint_cost_yr, upgrade_maint_cost_yr, ewaste_breakdown
)
values
(
  't8-led-18w',
  'T8 to LED 18W',
  'power_swap',
  'T8 Fluorescent Tube (36W)',
  'LED Tube (18W)',
  'tube',
  '{"legacyPowerW":36,"upgradePowerW":18,"defaultLoadFactorPct":100,"emissionFactorKgPerKwh":0.82}'::jsonb,
  '[
    {"key":"quantity","label":"Quantity","unit":"tubes","min":10,"max":5000,"step":10,"default":500,"help":"Number of lighting fixtures to replace"},
    {"key":"runtimeHrs","label":"Daily Runtime","unit":"hrs/day","min":1,"max":24,"step":1,"default":12},
    {"key":"operatingDaysYr","label":"Operating Days / Year","unit":"days/yr","min":100,"max":365,"step":5,"default":365},
    {"key":"electricityRate","label":"Electricity Tariff","unit":"₹/kWh","min":3,"max":20,"step":0.5,"default":8}
  ]'::jsonb,
  350, 5, 150, 50,
  '{"totalKg":0.3,"metalsKg":0.12,"plasticsKg":0.13,"hazardousKg":0.05,"hazardTags":["Mercury Vapor","Ballast"]}'::jsonb
),
(
  'fan-bldc-28w',
  'Fan 75W to BLDC 28W',
  'power_swap',
  'Standard AC Fan (75W)',
  'BLDC Ceiling Fan (28W)',
  'fan',
  '{"legacyPowerW":75,"upgradePowerW":28,"defaultLoadFactorPct":100,"emissionFactorKgPerKwh":0.82}'::jsonb,
  '[
    {"key":"quantity","label":"Quantity","unit":"fans","min":10,"max":2000,"step":10,"default":250},
    {"key":"runtimeHrs","label":"Daily Runtime","unit":"hrs/day","min":1,"max":24,"step":1,"default":14},
    {"key":"operatingDaysYr","label":"Operating Days / Year","unit":"days/yr","min":100,"max":365,"step":5,"default":330},
    {"key":"electricityRate","label":"Electricity Tariff","unit":"₹/kWh","min":3,"max":20,"step":0.5,"default":8}
  ]'::jsonb,
  2800, 10, 250, 75,
  '{"totalKg":12.0,"metalsKg":8.5,"plasticsKg":2.5,"hazardousKg":1.0,"hazardTags":["Copper Winding","Capacitor"]}'::jsonb
),
(
  'solar-on-grid-10kw',
  'Solar On-Grid 10kW',
  'energy_generation',
  'Grid Power (Baseline)',
  'Solar PV Array 10kW',
  '10kW array',
  '{"systemCapacityKWp":10,"annualYieldPerKWp":1500,"degradationPctYr":0.5,"inverterReplaceYear":12,"inverterReplaceCost":65000,"emissionFactorKgPerKwh":0.82}'::jsonb,
  '[
    {"key":"quantity","label":"Number of 10kW Arrays","unit":"arrays","min":1,"max":50,"step":1,"default":2,"help":"Each array adds 10 kWp rooftop capacity"},
    {"key":"electricityRate","label":"Grid Tariff Offset","unit":"₹/kWh","min":3,"max":20,"step":0.5,"default":9},
    {"key":"selfConsumptionPct","label":"Grid Offset Efficiency","unit":"%","min":50,"max":100,"step":5,"default":95}
  ]'::jsonb,
  480000, 25, 0, 3000,
  '{"totalKg":185.0,"metalsKg":110.0,"plasticsKg":45.0,"hazardousKg":30.0,"hazardTags":["PV Silicon","Inverter PCB"]}'::jsonb
),
(
  'hvac-split-inverter',
  '2TR AC (Fixed-Speed to 5-Star Inverter)',
  'thermal_hvac',
  'Legacy 2TR Fixed-Speed AC (ISEER 3.1 / R-22)',
  '5-Star Inverter AC (ISEER 5.2 / R-32)',
  'AC unit',
  '{"coolingCapacityTR":2.0,"legacyCOP":3.1,"upgradeCOP":5.2,"defaultLoadFactorPct":75,"refrigerantLegacy":"R-22","refrigerantUpgrade":"R-32","emissionFactorKgPerKwh":0.82}'::jsonb,
  '[
    {"key":"quantity","label":"Number of AC Units","unit":"units","min":1,"max":500,"step":1,"default":25},
    {"key":"runtimeHrs","label":"Cooling Hours / Day","unit":"hrs/day","min":1,"max":24,"step":1,"default":10},
    {"key":"operatingDaysYr","label":"Cooling Days / Year","unit":"days/yr","min":60,"max":365,"step":5,"default":240},
    {"key":"electricityRate","label":"Electricity Tariff","unit":"₹/kWh","min":3,"max":20,"step":0.5,"default":9}
  ]'::jsonb,
  54000, 10, 4500, 2200,
  '{"totalKg":48.0,"metalsKg":32.0,"plasticsKg":10.0,"hazardousKg":6.0,"hazardTags":["R-22 Refrigerant","Compressor Oil"]}'::jsonb
),
(
  'dg-to-hybrid-bess',
  'Diesel Genset (15kVA) to Solar-BESS Hybrid',
  'fuel_switch',
  '15kVA Diesel Generator',
  'LiFePO4 Battery + Solar Hybrid Backup',
  'backup unit',
  '{"fuelUnit":"L","legacyFuelPerHr":3.8,"upgradeFuelPerHr":0.0,"fuelEmissionFactorKg":2.68,"upgradeGridKWhPerHr":4.5,"gridEmissionFactorKg":0.82}'::jsonb,
  '[
    {"key":"quantity","label":"Backup Units Replaced","unit":"units","min":1,"max":50,"step":1,"default":2},
    {"key":"runtimeHrs","label":"Backup Hours / Day","unit":"hrs/day","min":1,"max":16,"step":0.5,"default":4},
    {"key":"operatingDaysYr","label":"Operating Days / Year","unit":"days/yr","min":30,"max":365,"step":5,"default":300},
    {"key":"fuelPrice","label":"Diesel Price","unit":"₹/L","min":60,"max":130,"step":1,"default":92},
    {"key":"electricityRate","label":"Grid Charging Tariff","unit":"₹/kWh","min":3,"max":20,"step":0.5,"default":8}
  ]'::jsonb,
  320000, 12, 18000, 5000,
  '{"totalKg":420.0,"metalsKg":340.0,"plasticsKg":30.0,"hazardousKg":50.0,"hazardTags":["Waste Engine Oil","Lead-Acid Starter Battery"]}'::jsonb
)
on conflict (slug) do nothing;

-- NOTE: To promote your initial Admin user after signing up via the app, run once in Supabase SQL Editor:
-- update public.profiles set role = 'Admin', is_verified = true where email = 'your-admin@email.com';
