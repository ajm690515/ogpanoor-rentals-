-- ============================================================================
-- OGPANOOR RENTALS — Migration 0006: Explicit Least-Privilege Data API Grants
-- Required on Supabase projects where new tables are not auto-exposed to
-- anon/authenticated roles. RLS policies remain strictly enabled on all tables.
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- Public catalog reads (RLS restricts to published & non-retired cars)
grant select on table public.cars to anon;
grant select on table public.car_images to anon;

-- Authenticated role (RLS strictly restricts writes & sensitive reads to active admins/owners)
grant select, insert, update, delete on table public.admin_profiles to authenticated;
grant select, insert, update, delete on table public.cars to authenticated;
grant select, insert, update, delete on table public.car_images to authenticated;
grant select, insert, update, delete on table public.customers to authenticated;
grant select, insert, update, delete on table public.bookings to authenticated;
grant select, insert, update on table public.cash_payments to authenticated; -- audit-safe: no DELETE
grant select, insert, update, delete on table public.expenses to authenticated;
