-- ============================================================================
-- OGPANOOR RENTALS — Migration 0008: KM Pricing & Site Settings (Additive Only)
-- ============================================================================

alter table public.cars
  add column if not exists included_km_per_day numeric(10, 2)
    check (included_km_per_day is null or included_km_per_day >= 0),
  add column if not exists extra_km_charge numeric(10, 2)
    check (extra_km_charge is null or extra_km_charge >= 0);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  pending_blocks_dates boolean not null default false,
  default_included_km_per_day numeric(10, 2)
    check (default_included_km_per_day is null or default_included_km_per_day >= 0),
  default_extra_km_charge numeric(10, 2)
    check (default_extra_km_charge is null or default_extra_km_charge >= 0),
  rental_conditions text not null default E'Original valid Indian driving license required at pickup.\nAll rental charges and refundable security deposits are settled in cash only.\nFuel level to be returned at the same level as pickup.\nLate returns or extra kilometres are billed as agreed with the pickup desk.',
  business_phone text not null default '+91 98XXX XXXXX',
  business_location text not null default 'Panoor Town, Kannur District, Kerala, India',
  business_hours text not null default 'Mon – Sun · 7:00 AM – 9:00 PM IST',
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

insert into public.site_settings (id) values (1)
on conflict (id) do nothing;

alter table public.site_settings enable row level security;

create policy "Public can read site settings"
  on public.site_settings for select to anon, authenticated
  using (true);
create policy "Admins can update site settings"
  on public.site_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins can insert site settings"
  on public.site_settings for insert to authenticated
  with check (public.is_admin());

grant select on table public.site_settings to anon;
grant select, insert, update on table public.site_settings to authenticated;

create or replace function public.get_car_availability_calendar(p_car_id uuid)
returns table (
  pickup_date date,
  return_date date,
  range_status text
)
language sql
stable
security definer
set search_path = ''
as $$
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
      or (b.booking_status = 'pending' and coalesce(s.pending_blocks_dates, false) = true)
    )
  order by b.pickup_date asc;
$$;

revoke all on function public.get_car_availability_calendar(uuid) from public;
grant execute on function public.get_car_availability_calendar(uuid) to anon, authenticated;
