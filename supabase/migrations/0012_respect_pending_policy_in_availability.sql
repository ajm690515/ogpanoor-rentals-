-- Ensure get_available_car_ids respects site_settings.pending_blocks_dates consistently
-- with get_car_availability_calendar (zero PII exposed, zero destructive changes).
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
          or (b.booking_status = 'pending' and coalesce(s.pending_blocks_dates, false) = true)
        )
        and daterange(b.pickup_date, b.return_date, '[)')
            && daterange(p_pickup, p_return, '[)')
    );
$function$;
