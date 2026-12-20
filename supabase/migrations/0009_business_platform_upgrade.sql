-- ============================================================================
-- OGPANOOR RENTALS — Migration 0009: Business Platform Upgrade (Additive Only)
-- Zero destructive changes: preserves all existing tables and records.
-- ============================================================================

alter table public.cars
  add column if not exists current_odometer integer
    check (current_odometer is null or current_odometer >= 0),
  add column if not exists next_service_date date,
  add column if not exists next_service_odometer integer
    check (next_service_odometer is null or next_service_odometer >= 0),
  add column if not exists insurance_expiry date,
  add column if not exists road_tax_expiry date,
  add column if not exists fitness_expiry date,
  add column if not exists pollution_expiry date;

alter table public.cash_payments
  add column if not exists idempotency_key text unique;

alter table public.expenses
  add column if not exists receipt_path text;

alter table public.expenses drop constraint if exists expenses_category_check;
alter table public.expenses
  add constraint expenses_category_check check (
    category in (
      'fuel', 'service', 'repair', 'insurance',
      'tires', 'cleaning', 'tax_permit', 'fitness_certificate',
      'staff', 'marketing', 'other'
    )
  );

create table if not exists public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  service_date date not null default (timezone('Asia/Kolkata', now())::date),
  odometer integer check (odometer is null or odometer >= 0),
  service_type text not null check (char_length(trim(service_type)) >= 2),
  cost numeric(12, 2) not null default 0 check (cost >= 0),
  workshop text,
  notes text,
  recorded_by uuid not null references public.admin_profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_maintenance_records_car_id
  on public.maintenance_records (car_id, service_date desc);
create index if not exists idx_maintenance_records_recorded_by
  on public.maintenance_records (recorded_by);

alter table public.maintenance_records enable row level security;

create policy "Admins manage maintenance records"
  on public.maintenance_records
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on table public.maintenance_records to authenticated;

create table if not exists public.booking_inspections (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  stage text not null check (stage in ('pickup', 'return')),
  odometer integer check (odometer is null or odometer >= 0),
  fuel_level text check (fuel_level is null or fuel_level in ('empty', 'quarter', 'half', 'three_quarter', 'full')),
  existing_damage_notes text,
  photo_paths text[] not null default '{}',
  extra_km numeric(10, 2) not null default 0 check (extra_km >= 0),
  extra_km_charge numeric(12, 2) not null default 0 check (extra_km_charge >= 0),
  additional_charges numeric(12, 2) not null default 0 check (additional_charges >= 0),
  final_charges_approved boolean not null default false,
  approved_by uuid references public.admin_profiles(id) on delete set null,
  approved_at timestamptz,
  inspected_at timestamptz not null default timezone('utc', now()),
  recorded_by uuid not null references public.admin_profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  unique (booking_id, stage)
);

create index if not exists idx_booking_inspections_booking_id
  on public.booking_inspections (booking_id);
create index if not exists idx_booking_inspections_approved_by
  on public.booking_inspections (approved_by);
create index if not exists idx_booking_inspections_recorded_by
  on public.booking_inspections (recorded_by);

alter table public.booking_inspections enable row level security;

create policy "Admins manage booking inspections"
  on public.booking_inspections
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on table public.booking_inspections to authenticated;

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admin_profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);
create index if not exists idx_admin_audit_logs_admin_id
  on public.admin_audit_logs (admin_id);

alter table public.admin_audit_logs enable row level security;

create policy "Admins read audit logs"
  on public.admin_audit_logs for select to authenticated
  using (public.is_admin());
create policy "Admins insert audit logs"
  on public.admin_audit_logs for insert to authenticated
  with check (public.is_admin() and admin_id = (select auth.uid()));

grant select, insert on table public.admin_audit_logs to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-documents',
  'business-documents',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Admins read business documents"
  on storage.objects for select to authenticated
  using (bucket_id = 'business-documents' and public.is_admin());
create policy "Admins upload business documents"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'business-documents' and public.is_admin());
create policy "Admins delete business documents"
  on storage.objects for delete to authenticated
  using (bucket_id = 'business-documents' and public.is_admin());
