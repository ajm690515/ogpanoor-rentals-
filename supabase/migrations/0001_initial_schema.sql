-- ============================================================================
-- OGPANOOR RENTALS — Migration 0001: Initial Database Schema
-- Currency: INR (NUMERIC(12, 2)) | Timezone: Asia/Kolkata
-- Turnover rule: Same-day turnover via half-open daterange '[)'
-- Note: Cash payment ledger mutation RPCs/triggers are deferred to Phase 6.
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ----------------------------------------------------------------------------
-- Helper trigger function for updated_at columns
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. admin_profiles (links to auth.users)
-- ----------------------------------------------------------------------------
create table public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  role text not null default 'staff' check (role in ('owner', 'staff')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

-- ----------------------------------------------------------------------------
-- 2. cars
-- ----------------------------------------------------------------------------
create table public.cars (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(trim(name)) >= 2),
  brand text not null check (char_length(trim(brand)) >= 2),
  model text not null check (char_length(trim(model)) >= 1),
  year integer not null check (year between 2000 and 2035),
  plate_number text not null unique check (char_length(trim(plate_number)) >= 4),
  category text not null check (category in ('Hatchback', 'Sedan', 'SUV', 'MPV')),
  transmission text not null check (transmission in ('Manual', 'Automatic')),
  fuel_type text not null check (fuel_type in ('Petrol', 'Diesel', 'Hybrid', 'Electric')),
  seats integer not null check (seats between 2 and 12),
  daily_rate numeric(12, 2) not null check (daily_rate > 0),
  security_deposit numeric(12, 2) not null default 0 check (security_deposit >= 0),
  status text not null default 'available' check (status in ('available', 'maintenance', 'retired')),
  description text not null default '',
  features text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_cars_updated_at
  before update on public.cars
  for each row execute function public.set_updated_at();

create index idx_cars_published_status on public.cars (is_published, status);

-- ----------------------------------------------------------------------------
-- 3. car_images
-- ----------------------------------------------------------------------------
create table public.car_images (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  storage_path text not null,
  alt_text text not null default '',
  is_primary boolean not null default false,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_car_images_car_id on public.car_images (car_id, sort_order);

-- Ensure at most one primary image per car
create unique index idx_car_images_single_primary
  on public.car_images (car_id)
  where (is_primary = true);

-- ----------------------------------------------------------------------------
-- 4. customers (guest booking customers — no auth account required)
-- ----------------------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text not null unique check (char_length(trim(phone)) >= 8),
  email text check (email is null or position('@' in email) > 1),
  license_number text,
  license_doc_path text, -- Private path inside 'customer-documents' bucket
  address text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. bookings (booking_status & payment_status kept strictly separate)
-- ----------------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null unique check (char_length(trim(booking_ref)) >= 6),
  car_id uuid not null references public.cars(id) on delete restrict,
  customer_id uuid not null references public.customers(id) on delete restrict,
  pickup_date date not null,
  return_date date not null,
  total_days integer not null check (total_days > 0),
  daily_rate_snapshot numeric(12, 2) not null check (daily_rate_snapshot > 0),
  base_amount numeric(12, 2) not null check (base_amount > 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  booking_status text not null default 'pending'
    check (booking_status in ('pending', 'confirmed', 'active', 'completed', 'rejected', 'cancelled')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'partially_paid', 'paid', 'refunded')),
  pickup_location text,
  customer_notes text,
  admin_notes text,
  confirmed_by uuid references public.admin_profiles(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),

  constraint chk_bookings_dates_valid check (return_date > pickup_date),
  constraint chk_bookings_days_match check (total_days = (return_date - pickup_date)),
  constraint chk_bookings_amounts_consistent check (
    base_amount = (daily_rate_snapshot * total_days)
    and discount_amount <= base_amount
    and total_amount = (base_amount - discount_amount)
  ),

  -- CRITICAL: Database-level prevention of overlapping confirmed/active bookings.
  -- Uses half-open '[)' range so return on May 5 allows pickup on May 5.
  -- PostgreSQL raises SQLSTATE 23P01 (exclusion_violation) on conflict.
  constraint prevent_overlapping_confirmed_bookings
    exclude using gist (
      car_id with =,
      daterange(pickup_date, return_date, '[)') with &&
    )
    where (booking_status in ('confirmed', 'active'))
);

create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

create index idx_bookings_car_status_dates
  on public.bookings (car_id, booking_status, pickup_date, return_date);
create index idx_bookings_customer_id on public.bookings (customer_id);
create index idx_bookings_status_created on public.bookings (booking_status, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. cash_payments (ledger schema only — triggers & UI deferred to Phase 6)
-- ----------------------------------------------------------------------------
create table public.cash_payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  payment_type text not null
    check (payment_type in ('advance', 'rental_balance', 'full_payment', 'deposit', 'refund')),
  receipt_number text unique,
  paid_at date not null default (timezone('Asia/Kolkata', now())::date),
  notes text,
  is_voided boolean not null default false,
  recorded_by uuid not null references public.admin_profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_cash_payments_booking_id on public.cash_payments (booking_id);
create index idx_cash_payments_paid_at on public.cash_payments (paid_at desc);

-- ----------------------------------------------------------------------------
-- 7. expenses (car_id nullable for general business expenses)
-- ----------------------------------------------------------------------------
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  car_id uuid references public.cars(id) on delete set null,
  category text not null check (
    category in (
      'fuel', 'service', 'repair', 'insurance',
      'tires', 'cleaning', 'tax_permit', 'marketing', 'other'
    )
  ),
  amount numeric(12, 2) not null check (amount > 0),
  expense_date date not null default (timezone('Asia/Kolkata', now())::date),
  description text not null check (char_length(trim(description)) >= 2),
  vendor text,
  recorded_by uuid not null references public.admin_profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_expenses_date on public.expenses (expense_date desc);
create index idx_expenses_car_id on public.expenses (car_id);
