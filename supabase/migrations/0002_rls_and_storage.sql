-- ============================================================================
-- OGPANOOR RENTALS — Migration 0002: RLS, Safe RPCs & Storage Policies
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Admin check helper (SECURITY DEFINER avoids recursive RLS on admin_profiles)
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles
    where id = (select auth.uid())
      and is_active = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_profiles
    where id = (select auth.uid())
      and role = 'owner'
      and is_active = true
  );
$$;

revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;

-- ----------------------------------------------------------------------------
-- Safe public availability RPCs (leak ZERO customer PII)
-- ----------------------------------------------------------------------------
create or replace function public.get_car_booked_ranges(p_car_id uuid)
returns table (pickup_date date, return_date date)
language sql
stable
security definer
set search_path = ''
as $$
  select b.pickup_date, b.return_date
  from public.bookings b
  join public.cars c on c.id = b.car_id
  where b.car_id = p_car_id
    and c.is_published = true
    and b.booking_status in ('confirmed', 'active')
    and b.return_date >= timezone('Asia/Kolkata', now())::date
  order by b.pickup_date asc;
$$;

revoke all on function public.get_car_booked_ranges(uuid) from public;
grant execute on function public.get_car_booked_ranges(uuid) to anon, authenticated;

create or replace function public.get_available_car_ids(
  p_pickup date,
  p_return date
)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(c.id), '{}'::uuid[])
  from public.cars c
  where c.is_published = true
    and c.status = 'available'
    and p_return > p_pickup
    and not exists (
      select 1
      from public.bookings b
      where b.car_id = c.id
        and b.booking_status in ('confirmed', 'active')
        and daterange(b.pickup_date, b.return_date, '[)')
            && daterange(p_pickup, p_return, '[)')
    );
$$;

revoke all on function public.get_available_car_ids(date, date) from public;
grant execute on function public.get_available_car_ids(date, date) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Enable RLS on ALL tables
-- ----------------------------------------------------------------------------
alter table public.admin_profiles enable row level security;
alter table public.cars enable row level security;
alter table public.car_images enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.cash_payments enable row level security;
alter table public.expenses enable row level security;

-- ----------------------------------------------------------------------------
-- admin_profiles policies
-- ----------------------------------------------------------------------------
create policy "Admins can read own profile"
  on public.admin_profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

-- Only owner role can manage staff profiles (uses SECURITY DEFINER helper to avoid RLS recursion)
create policy "Owners can manage admin profiles"
  on public.admin_profiles
  for all
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

-- ----------------------------------------------------------------------------
-- cars policies
-- ----------------------------------------------------------------------------
create policy "Public can read published non-retired cars"
  on public.cars
  for select
  to anon, authenticated
  using (is_published = true and status <> 'retired');

create policy "Admins have full access to cars"
  on public.cars
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- car_images policies
-- ----------------------------------------------------------------------------
create policy "Public can read images of published cars"
  on public.car_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.cars c
      where c.id = car_images.car_id
        and c.is_published = true
        and c.status <> 'retired'
    )
  );

create policy "Admins have full access to car images"
  on public.car_images
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- customers policies (NO direct public access — guest creation uses server action)
-- ----------------------------------------------------------------------------
create policy "Admins have full access to customers"
  on public.customers
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- bookings policies (NO direct public access — use safe RPCs & server action)
-- ----------------------------------------------------------------------------
create policy "Admins have full access to bookings"
  on public.bookings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- cash_payments policies (audit-safe: no hard delete policy)
-- ----------------------------------------------------------------------------
create policy "Admins can read cash payments"
  on public.cash_payments
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert cash payments"
  on public.cash_payments
  for insert
  to authenticated
  with check (public.is_admin() and recorded_by = (select auth.uid()));

create policy "Admins can update/void cash payments"
  on public.cash_payments
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- expenses policies
-- ----------------------------------------------------------------------------
create policy "Admins have full access to expenses"
  on public.expenses
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- Supabase Storage buckets & policies
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'car-images',
    'car-images',
    true,
    5242880, -- 5 MB
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'customer-documents',
    'customer-documents',
    false, -- PRIVATE: never publicly accessible
    5242880, -- 5 MB
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- car-images: public read, admin write/update/delete
create policy "Public can view car images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'car-images');

create policy "Admins can upload car images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'car-images' and public.is_admin());

create policy "Admins can update car images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'car-images' and public.is_admin())
  with check (bucket_id = 'car-images' and public.is_admin());

create policy "Admins can delete car images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'car-images' and public.is_admin());

-- customer-documents: PRIVATE — admin read/delete only.
-- Guest uploads happen exclusively via validated Server Action (Phase 4).
create policy "Admins can read customer documents"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'customer-documents' and public.is_admin());

create policy "Admins can upload customer documents"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'customer-documents' and public.is_admin());

create policy "Admins can delete customer documents"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'customer-documents' and public.is_admin());
