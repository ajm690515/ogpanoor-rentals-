-- ============================================================================
-- OGPANOOR RENTALS — Migration 0005: Advisor Hardening
-- 1. Add missing covering indexes on admin audit foreign keys.
-- 2. Eliminate multiple permissive SELECT policies on admin_profiles, cars, car_images.
-- ============================================================================

create index if not exists idx_bookings_confirmed_by on public.bookings (confirmed_by);
create index if not exists idx_cash_payments_recorded_by on public.cash_payments (recorded_by);
create index if not exists idx_expenses_recorded_by on public.expenses (recorded_by);

-- admin_profiles
drop policy if exists "Admins can read own profile" on public.admin_profiles;
drop policy if exists "Owners can manage admin profiles" on public.admin_profiles;

create policy "Admins read own profile or owners read all"
  on public.admin_profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_owner());
create policy "Owners insert admin profiles"
  on public.admin_profiles for insert to authenticated
  with check (public.is_owner());
create policy "Owners update admin profiles"
  on public.admin_profiles for update to authenticated
  using (public.is_owner()) with check (public.is_owner());
create policy "Owners delete admin profiles"
  on public.admin_profiles for delete to authenticated
  using (public.is_owner());

-- cars
drop policy if exists "Public can read published non-retired cars" on public.cars;
drop policy if exists "Admins have full access to cars" on public.cars;

create policy "Anon reads published non-retired cars"
  on public.cars for select to anon
  using (is_published = true and status <> 'retired');
create policy "Authenticated reads published cars or admin reads all"
  on public.cars for select to authenticated
  using ((is_published = true and status <> 'retired') or public.is_admin());
create policy "Admins insert cars"
  on public.cars for insert to authenticated
  with check (public.is_admin());
create policy "Admins update cars"
  on public.cars for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete cars"
  on public.cars for delete to authenticated
  using (public.is_admin());

-- car_images
drop policy if exists "Public can read images of published cars" on public.car_images;
drop policy if exists "Admins have full access to car images" on public.car_images;

create policy "Anon reads images of published cars"
  on public.car_images for select to anon
  using (exists (
    select 1 from public.cars c
    where c.id = car_images.car_id and c.is_published = true and c.status <> 'retired'
  ));
create policy "Authenticated reads published car images or admin reads all"
  on public.car_images for select to authenticated
  using (
    public.is_admin() or exists (
      select 1 from public.cars c
      where c.id = car_images.car_id and c.is_published = true and c.status <> 'retired'
    )
  );
create policy "Admins insert car images"
  on public.car_images for insert to authenticated
  with check (public.is_admin());
create policy "Admins update car images"
  on public.car_images for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete car images"
  on public.car_images for delete to authenticated
  using (public.is_admin());
