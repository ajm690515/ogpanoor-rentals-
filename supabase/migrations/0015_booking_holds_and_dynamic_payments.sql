-- ============================================================================
-- OGPANOOR RENTALS — Migration 0015: Booking Holds & Dynamic UPI Payments
-- Additive, non-destructive migration:
--   1. Extends site_settings for unified PAYMENT SETTINGS (default 10% advance,
--      15-min hold timeout, gateway mode — NO secret keys stored in DB!).
--   2. Adds hold_expires_at & advance_payment_status to bookings.
--   3. Expands booking_status with 'awaiting_payment' & 'expired'.
--   4. Upgrades prevent_overlapping_confirmed_bookings GiST exclusion constraint
--      to ALSO lock 'awaiting_payment' rows against simultaneous double booking.
--   5. Creates booking_payment_attempts & payment_webhook_events tables with
--      strict RLS + least-privilege grants (no DELETE on payment records).
--   6. Adds expire_stale_booking_holds() & refreshes calendar/availability RPCs.
-- Preserves ALL existing vehicles, cash_payments, and 9 pending bookings.
-- ============================================================================

-- 1. site_settings: Unified PAYMENT SETTINGS
alter table public.site_settings
  add column if not exists advance_enabled boolean not null default true,
  add column if not exists advance_percentage numeric(5,2) not null default 10
    check (advance_percentage >= 0 and advance_percentage <= 100),
  add column if not exists advance_applies_to text not null default 'both'
    check (advance_applies_to in ('both', 'with_driver_only', 'self_drive_only')),
  add column if not exists booking_hold_minutes integer not null default 15
    check (booking_hold_minutes between 5 and 120),
  add column if not exists payment_gateway_mode text not null default 'manual_qr'
    check (payment_gateway_mode in ('disabled', 'manual_qr', 'razorpay_dynamic_qr'));

-- 2. bookings: temporary hold expiry, 5-state advance status, and expanded booking_status
alter table public.bookings
  add column if not exists hold_expires_at timestamptz null,
  add column if not exists advance_payment_status text not null default 'awaiting_payment'
    check (
      advance_payment_status in (
        'awaiting_payment',
        'pending_verification',
        'advance_paid',
        'payment_failed',
        'refunded'
      )
    );

alter table public.bookings
  drop constraint if exists bookings_booking_status_check;

alter table public.bookings
  add constraint bookings_booking_status_check
  check (
    booking_status in (
      'pending',
      'awaiting_payment',
      'confirmed',
      'active',
      'completed',
      'rejected',
      'cancelled',
      'expired'
    )
  );

create index if not exists idx_bookings_hold_expiry
  on public.bookings (hold_expires_at)
  where booking_status = 'awaiting_payment' and hold_expires_at is not null;

-- 3. Upgrade DB-level overlap lock to include 'awaiting_payment' holds!
--    PostgreSQL raises SQLSTATE 23P01 on simultaneous overlapping attempts.
alter table public.bookings
  drop constraint if exists prevent_overlapping_confirmed_bookings;

alter table public.bookings
  add constraint prevent_overlapping_confirmed_bookings
  exclude using gist (
    car_id with =,
    daterange(pickup_date, return_date, '[)') with &&
  )
  where (booking_status in ('awaiting_payment', 'confirmed', 'active'));

-- 4. booking_payment_attempts (per-booking unique payment ref & gateway state)
create table if not exists public.booking_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  payment_reference text not null unique check (char_length(trim(payment_reference)) >= 6),
  gateway text not null check (gateway in ('razorpay', 'manual_upi')),
  gateway_order_id text unique,
  gateway_qr_id text unique,
  gateway_payment_id text unique,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'awaiting_payment' check (
    status in (
      'created',
      'awaiting_payment',
      'pending_verification',
      'advance_paid',
      'payment_failed',
      'refunded',
      'expired'
    )
  ),
  qr_image_url text null,
  expires_at timestamptz null,
  failure_reason text null,
  verified_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_booking_payment_attempts_updated_at on public.booking_payment_attempts;
create trigger trg_booking_payment_attempts_updated_at
  before update on public.booking_payment_attempts
  for each row execute function public.set_updated_at();

create index if not exists idx_payment_attempts_booking_created
  on public.booking_payment_attempts (booking_id, created_at desc);

alter table public.booking_payment_attempts enable row level security;

drop policy if exists "Admins can read payment attempts" on public.booking_payment_attempts;
create policy "Admins can read payment attempts"
  on public.booking_payment_attempts
  for select
  to authenticated
  using (public.is_admin());

-- Least-privilege grants (no public access, no DELETE allowed on financial records)
grant select on table public.booking_payment_attempts to authenticated;
grant select, insert, update on table public.booking_payment_attempts to service_role;

-- 5. payment_webhook_events (idempotency guard against duplicate webhook replays)
create table if not exists public.payment_webhook_events (
  event_id text primary key,
  gateway text not null check (gateway in ('razorpay')),
  event_type text not null,
  received_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz null,
  status text not null default 'received' check (
    status in ('received', 'processed', 'ignored', 'failed')
  ),
  error_message text null
);

alter table public.payment_webhook_events enable row level security;

drop policy if exists "Admins can read webhook events" on public.payment_webhook_events;
create policy "Admins can read webhook events"
  on public.payment_webhook_events
  for select
  to authenticated
  using (public.is_admin());

grant select on table public.payment_webhook_events to authenticated;
grant select, insert, update on table public.payment_webhook_events to service_role;

-- 6. Atomic expiry sweep for abandoned awaiting_payment holds
create or replace function public.expire_stale_booking_holds()
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_expired_count integer := 0;
begin
  with expired_rows as (
    update public.bookings
    set booking_status = 'expired',
        advance_payment_status = case
          when advance_payment_status = 'awaiting_payment' then 'payment_failed'
          else advance_payment_status
        end,
        hold_expires_at = null
    where booking_status = 'awaiting_payment'
      and advance_payment_status not in ('advance_paid', 'pending_verification')
      and hold_expires_at is not null
      and hold_expires_at <= timezone('utc', now())
    returning id
  ),
  updated_attempts as (
    update public.booking_payment_attempts a
    set status = 'expired',
        failure_reason = coalesce(failure_reason, 'Reservation hold expired before payment was confirmed.')
    from expired_rows e
    where a.booking_id = e.id
      and a.status in ('created', 'awaiting_payment')
    returning a.id
  )
  select count(*)::integer into v_expired_count from expired_rows;

  return v_expired_count;
end;
$function$;

revoke execute on function public.expire_stale_booking_holds() from public, anon, authenticated;
grant execute on function public.expire_stale_booking_holds() to service_role;

-- 7. Update availability RPCs so unexpired awaiting_payment holds block overlapping dates
create or replace function public.get_car_availability_calendar(p_car_id uuid)
returns table(pickup_date date, return_date date, range_status text)
language sql
stable
security definer
set search_path to ''
as $function$
  select
    b.pickup_date,
    b.return_date,
    case
      when b.booking_status in ('confirmed', 'active') then 'confirmed'
      else 'pending'
    end as range_status
  from public.bookings b
  join public.cars c on c.id = b.car_id
  left join public.site_settings s on s.id = 1
  where b.car_id = p_car_id
    and c.is_published = true
    and b.return_date >= timezone('Asia/Kolkata', now())::date
    and (
      b.booking_status in ('confirmed', 'active')
      or (
        b.booking_status = 'awaiting_payment'
        and (b.hold_expires_at is null or b.hold_expires_at > timezone('utc', now()))
      )
      or (
        b.booking_status = 'pending'
        and coalesce(s.pending_blocks_dates, false) = true
      )
    )
  order by b.pickup_date asc;
$function$;

create or replace function public.get_car_booked_ranges(p_car_id uuid)
returns table(pickup_date date, return_date date)
language sql
stable
security definer
set search_path to ''
as $function$
  select b.pickup_date, b.return_date
  from public.bookings b
  join public.cars c on c.id = b.car_id
  where b.car_id = p_car_id
    and c.is_published = true
    and b.return_date >= timezone('Asia/Kolkata', now())::date
    and (
      b.booking_status in ('confirmed', 'active')
      or (
        b.booking_status = 'awaiting_payment'
        and (b.hold_expires_at is null or b.hold_expires_at > timezone('utc', now()))
      )
    )
  order by b.pickup_date asc;
$function$;

create or replace function public.get_available_car_ids(p_pickup date, p_return date)
returns uuid[]
language sql
stable
security definer
set search_path to ''
as $function$
  select coalesce(array_agg(c.id), '{}'::uuid[])
  from public.cars c
  left join public.site_settings s on s.id = 1
  where c.is_published = true
    and c.status = 'available'
    and p_return > p_pickup
    and not exists (
      select 1
      from public.bookings b
      where b.car_id = c.id
        and (
          b.booking_status in ('confirmed', 'active')
          or (
            b.booking_status = 'awaiting_payment'
            and (b.hold_expires_at is null or b.hold_expires_at > timezone('utc', now()))
          )
          or (
            b.booking_status = 'pending'
            and coalesce(s.pending_blocks_dates, false) = true
          )
        )
        and daterange(b.pickup_date, b.return_date, '[)')
            && daterange(p_pickup, p_return, '[)')
    );
$function$;
