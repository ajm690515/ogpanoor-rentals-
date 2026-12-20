-- ============================================================================
-- OGPANOOR RENTALS — Migration 0004: Homepage Showcase Visibility Flag
-- Controls which published cars appear in the homepage auto-scrolling showcase.
-- ============================================================================

alter table public.cars
  add column if not exists show_on_homepage boolean not null default true;

create index if not exists idx_cars_homepage
  on public.cars (is_published, show_on_homepage, status);
