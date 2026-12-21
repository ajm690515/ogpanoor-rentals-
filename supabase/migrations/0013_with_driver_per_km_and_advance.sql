-- 0013_with_driver_per_km_and_advance.sql
-- Additive, non-destructive migration for the separate With Driver (per-KM + advance UPI QR) booking system.
-- Preserves all existing bookings, Without Driver daily-rate pricing, and overlap exclusion constraint.

-- 1. Per-vehicle With Driver per-KM rate (nullable: never invented/hardcoded)
alter table public.cars
  add column if not exists with_driver_rate_per_km numeric(10,2) null
  check (with_driver_rate_per_km is null or with_driver_rate_per_km > 0);

-- 2. Admin-configured With Driver advance & official UPI QR settings
alter table public.site_settings
  add column if not exists with_driver_advance_type text not null default 'percentage'
    check (with_driver_advance_type in ('fixed', 'percentage')),
  add column if not exists with_driver_advance_value numeric(10,2) null
    check (with_driver_advance_value is null or with_driver_advance_value >= 0),
  add column if not exists with_driver_upi_qr_path text null,
  add column if not exists with_driver_upi_instructions text not null default '',
  add column if not exists with_driver_proof_upload_enabled boolean not null default true;

-- 3. Bookings: separate pricing model, per-KM snapshot, advance & independent verification status
alter table public.bookings
  add column if not exists pricing_model text not null default 'daily_rate'
    check (pricing_model in ('daily_rate', 'per_km')),
  add column if not exists estimated_km numeric(10,2) null
    check (estimated_km is null or estimated_km > 0),
  add column if not exists per_km_rate_snapshot numeric(10,2) null
    check (per_km_rate_snapshot is null or per_km_rate_snapshot > 0),
  add column if not exists advance_required_amount numeric(10,2) not null default 0
    check (advance_required_amount >= 0),
  add column if not exists estimated_remaining_balance numeric(10,2) not null default 0
    check (estimated_remaining_balance >= 0),
  add column if not exists advance_utr_number text null,
  add column if not exists advance_proof_path text null,
  add column if not exists advance_verification_status text not null default 'not_submitted'
    check (advance_verification_status in ('not_submitted', 'pending_verification', 'verified', 'rejected')),
  add column if not exists advance_verified_by uuid null references public.admin_profiles(id),
  add column if not exists advance_verified_at timestamptz null;

create index if not exists idx_bookings_advance_verified_by
  on public.bookings (advance_verified_by)
  where advance_verified_by is not null;

-- 4. Allow daily_rate_snapshot to be null ONLY for per_km bookings
alter table public.bookings
  alter column daily_rate_snapshot drop not null;

alter table public.bookings
  drop constraint if exists bookings_daily_rate_snapshot_check;

alter table public.bookings
  add constraint bookings_daily_rate_snapshot_check
  check (
    (pricing_model = 'daily_rate' and daily_rate_snapshot is not null and daily_rate_snapshot > 0)
    or (pricing_model = 'per_km' and (daily_rate_snapshot is null or daily_rate_snapshot > 0))
  );

-- 5. Update chk_bookings_amounts_consistent to validate BOTH daily_rate and per_km models accurately
alter table public.bookings
  drop constraint if exists chk_bookings_amounts_consistent;

alter table public.bookings
  add constraint chk_bookings_amounts_consistent
  check (
    discount_amount <= base_amount
    and total_amount = (base_amount - discount_amount)
    and (
      (
        pricing_model = 'daily_rate'
        and daily_rate_snapshot is not null
        and base_amount = round((daily_rate_snapshot * total_days::numeric), 2)
      )
      or (
        pricing_model = 'per_km'
        and estimated_km is not null
        and per_km_rate_snapshot is not null
        and base_amount = round((estimated_km * per_km_rate_snapshot), 2)
      )
    )
  );

-- 6. Public storage bucket strictly for official admin-uploaded UPI QR code (2 MB, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-assets',
  'payment-assets',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public can view payment assets" on storage.objects;
create policy "Public can view payment assets"
  on storage.objects for select
  using (bucket_id = 'payment-assets');

drop policy if exists "Admins can insert payment assets" on storage.objects;
create policy "Admins can insert payment assets"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'payment-assets' and public.is_admin());

drop policy if exists "Admins can update payment assets" on storage.objects;
create policy "Admins can update payment assets"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'payment-assets' and public.is_admin())
  with check (bucket_id = 'payment-assets' and public.is_admin());

drop policy if exists "Admins can delete payment assets" on storage.objects;
create policy "Admins can delete payment assets"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'payment-assets' and public.is_admin());
