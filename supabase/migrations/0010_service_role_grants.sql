-- Grant explicit least-privilege table access to service_role for trusted server actions
-- (guest booking requests, SMS notification logging, etc.).
-- Note: anon and authenticated grants remain unchanged; RLS remains enforced for both.

grant usage on schema public to service_role;

grant select on table public.cars to service_role;
grant select on table public.car_images to service_role;
grant select on table public.site_settings to service_role;
grant select on table public.admin_profiles to service_role;
grant select on table public.cash_payments to service_role;
grant select on table public.expenses to service_role;
grant select on table public.maintenance_records to service_role;
grant select on table public.booking_inspections to service_role;

grant select, insert, update on table public.customers to service_role;
grant select, insert, update on table public.bookings to service_role;
grant select, insert, update on table public.notification_logs to service_role;
grant select, insert on table public.admin_audit_logs to service_role;

grant usage, select on all sequences in schema public to service_role;
